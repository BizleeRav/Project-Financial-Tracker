import {
  BookOpen,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  LogOut,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import type { SyncStatus } from '../App';
import {
  APP_VERSION,
  GITHUB_OWNER,
  GITHUB_REPO,
} from '../constants/defaults';
import type {
  AppState,
  CategoryConfig,
  TransactionType,
} from '../types/finance';
import { signInWithEmail, signUpWithEmail } from '../utils/cloudSync';
import { exportStateToJson } from '../utils/storage';
import { isSupabaseConfigured } from '../utils/supabase';
import {
  type UpdateCheckResult,
  checkForGitHubUpdate,
  getPlatformLabel,
  getRuntimePlatform,
  installDownloadedDesktopUpdate,
  isRunningLiveVercel,
  performAppUpdate,
  refreshLiveApp,
} from '../utils/updater';

interface SettingsViewProps {
  state: AppState;
  cloudUserEmail: string | null;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  onManualPullCloud: () => Promise<void>;
  onManualPushCloud: () => Promise<void>;
  onSignOutCloud: () => Promise<void>;
  onUpdateCategories: (next: CategoryConfig) => void;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onImportState: (jsonText: string) => void;
  onLoadSampleData: () => void;
  onResetBlank: () => void;
  onNotifyUpdate: (result: UpdateCheckResult) => void;
}

export function SettingsView({
  state,
  cloudUserEmail,
  syncStatus,
  lastSyncedAt,
  syncError,
  onManualPullCloud,
  onManualPushCloud,
  onSignOutCloud,
  onUpdateCategories,
  onUpdateProfile,
  onImportState,
  onLoadSampleData,
  onResetBlank,
  onNotifyUpdate,
}: SettingsViewProps) {
  const [activeCatTab, setActiveCatTab] =
    useState<TransactionType>('pengeluaran');
  const [newCatName, setNewCatName] = useState('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(
    null
  );
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [readyDesktopRestart, setReadyDesktopRestart] = useState(false);
  const [refreshingLive, setRefreshingLive] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Cloud Sync Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  const runtimePlatform = getRuntimePlatform();
  const isLiveVercel = isRunningLiveVercel();
  const currentTheme = state.profile.theme ?? 'light';

  const handleCloudAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setAuthBusy(true);
    setAuthMessage(null);
    try {
      if (authMode === 'login') {
        const res = await signInWithEmail(email, password);
        if (res.error) {
          setAuthMessage({ kind: 'error', text: res.error });
        } else {
          setAuthMessage({
            kind: 'ok',
            text: 'Berhasil masuk! Data Anda otomatis disinkronkan.',
          });
          setPassword('');
        }
      } else {
        const res = await signUpWithEmail(email, password);
        if (res.error) {
          setAuthMessage({ kind: 'error', text: res.error });
        } else if (res.needsEmailConfirmation) {
          setAuthMessage({
            kind: 'ok',
            text: 'Akun dibuat! Cek kotak masuk email Anda untuk konfirmasi lalu login di HP & Laptop.',
          });
          setAuthMode('login');
        } else {
          setAuthMessage({
            kind: 'ok',
            text: 'Akun berhasil dibuat & Cloud Sync aktif!',
          });
          setPassword('');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const formatLastSync = (iso: string | null) => {
    if (!iso) return 'Belum pernah';
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCatName.trim();
    if (!cleaned) return;
    const currentList = state.categories[activeCatTab];
    if (
      currentList.some((c) => c.toLowerCase() === cleaned.toLowerCase())
    ) {
      setFeedback('Kategori tersebut sudah ada.');
      return;
    }
    onUpdateCategories({
      ...state.categories,
      [activeCatTab]: [...currentList, cleaned],
    });
    setNewCatName('');
    setFeedback(null);
  };

  const handleDeleteCategory = (cat: string) => {
    const currentList = state.categories[activeCatTab];
    if (currentList.length <= 1) {
      setFeedback('Minimal sisakan 1 kategori.');
      return;
    }
    onUpdateCategories({
      ...state.categories,
      [activeCatTab]: currentList.filter((c) => c !== cat),
    });
  };

  const handleCheckUpdate = async () => {
    setCheckingUpdate(true);
    setFeedback(null);
    const result = await checkForGitHubUpdate();
    setUpdateResult(result);
    if (result.status === 'update_available') {
      onNotifyUpdate(result);
    }
    setCheckingUpdate(false);
  };

  const handleDownloadUpdate = async () => {
    if (readyDesktopRestart) {
      await installDownloadedDesktopUpdate();
      return;
    }
    if (!updateResult) return;

    setDownloadPct(0);
    try {
      const res = await performAppUpdate(updateResult, (ev) =>
        setDownloadPct(ev.progress)
      );
      if (res.readyToInstall) {
        setReadyDesktopRestart(true);
        setFeedback('Update siap dipasang. Klik "Restart & Pasang".');
      } else if (res.needsPermission) {
        setFeedback(
          'Aktifkan izin "Install aplikasi tidak dikenal" lalu tekan tombol Download & Install lagi.'
        );
      } else if (res.openedBrowser) {
        setFeedback('Link download rilis dibuka di browser.');
      } else if (res.message) {
        setFeedback(res.message);
      }
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal mengunduh update.'
      );
    } finally {
      setDownloadPct(null);
    }
  };

  const handleExportBackup = () => {
    const json = exportStateToJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `moneta-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('File backup JSON berhasil diunduh.');
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      onImportState(text);
      setFeedback('Data backup berhasil dipulihkan ke perangkat ini.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal membaca file backup.'
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left: Appearance + Category Settings + Tutorial */}
      <div className="lg:col-span-6 space-y-4">
        {/* Theme Appearance Card */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--accent-gold)]" />
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Tampilan Aplikasi
              </span>
            </div>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Tersimpan per perangkat
            </span>
          </div>
          <div className="p-4 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateProfile({ theme: 'light' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                currentTheme === 'light'
                  ? 'bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)] shadow-xs'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Sun className="w-4 h-4" />
              Alabaster Light
            </button>
            <button
              type="button"
              onClick={() => onUpdateProfile({ theme: 'dark' })}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold border transition ${
                currentTheme === 'dark'
                  ? 'bg-[var(--accent-emerald)] text-white border-[var(--accent-emerald)] shadow-xs'
                  : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              <Moon className="w-4 h-4" />
              Obsidian Dark
            </button>
          </div>
        </div>

        {/* Setting Kategori */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <span className="text-sm font-bold text-[var(--text-primary)]">
              Pengaturan Kategori
            </span>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Sinkron ke dropdown & anggaran
            </span>
          </div>

          <div className="p-4 space-y-3.5">
            <div className="grid grid-cols-3 gap-1.5 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-1 rounded-xl">
              {(
                [
                  { id: 'pengeluaran', label: 'Pengeluaran' },
                  { id: 'tabungan', label: 'Tabungan' },
                  { id: 'pemasukan', label: 'Pemasukan' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveCatTab(tab.id)}
                  className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                    activeCatTab === tab.id
                      ? 'bg-[var(--accent-emerald)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder={`Tambah kategori ${activeCatTab}...`}
                className="flex-1 moneta-input px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 moneta-btn-primary text-xs px-3.5 py-2"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </form>

            <div className="flex flex-wrap gap-2 pt-1">
              {state.categories[activeCatTab].map((cat) => (
                <div
                  key={cat}
                  className="inline-flex items-center gap-1.5 moneta-pill pl-3 pr-2 py-1 text-xs font-medium"
                >
                  <span>{cat}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    aria-label={`Hapus kategori ${cat}`}
                    className="p-0.5 rounded-full hover:bg-red-500/15 text-[var(--negative)]"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tutorial Singkat */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--accent-emerald)]" />
            <span className="text-sm font-bold text-[var(--text-primary)]">
              Panduan Singkat
            </span>
          </div>
          <ol className="p-4 space-y-2.5 text-xs text-[var(--text-secondary)] list-decimal list-inside leading-relaxed">
            <li>
              <strong className="text-[var(--text-primary)]">
                Atur Kategori:
              </strong>{' '}
              Sesuaikan kategori Pemasukan, Tabungan, dan Pengeluaran di kartu
              Pengaturan Kategori.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Pilih Periode & Isi Rencana:
              </strong>{' '}
              Pada tab <em>Dashboard</em>, pilih Bulan & Tahun lalu ketuk kolom{' '}
              <em>Rencana</em> untuk menentukan target anggaran bulanan.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Catat Transaksi Harian:
              </strong>{' '}
              Masuk ke tab <em>Transaksi</em> (atau tombol <strong>+</strong>),
              pilih kategori & nominal. Semua grafik, <em>Sisa Anggaran</em>,
              dan <em>Peringkat</em> otomatis diperbarui.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">
                Centang Tagihan & Goal Tracker:
              </strong>{' '}
              Centang tagihan saat sudah dibayar agar masuk ke hitungan aktual,
              dan pantau tabungan impian di tab <em>Goal Tracker</em>.
            </li>
          </ol>
        </div>
      </div>

      {/* Right: Cloud Sync + Auto Update GitHub + Per-Device Local Data */}
      <div className="lg:col-span-6 space-y-4">
        {/* Cloud Sync Card (HP <-> Laptop Real-Time) */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {syncStatus === 'offline' ? (
                <CloudOff className="w-4 h-4 text-[var(--accent-gold)]" />
              ) : (
                <Cloud className="w-4 h-4 text-[var(--accent-emerald)]" />
              )}
              <span className="text-sm font-bold text-[var(--text-primary)]">
                Cloud Sync (HP ↔ Laptop)
              </span>
            </div>
            <span
              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                cloudUserEmail && syncStatus === 'synced'
                  ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                  : 'moneta-pill'
              }`}
            >
              {!cloudUserEmail
                ? 'Mode Lokal'
                : syncStatus === 'syncing'
                  ? 'Menyinkron...'
                  : syncStatus === 'offline'
                    ? 'Offline'
                    : syncStatus === 'error'
                      ? 'Perlu Cek'
                      : 'Real-time Aktif'}
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            {!isSupabaseConfigured ? (
              <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-3 text-[var(--text-secondary)]">
                Cloud Sync belum dikonfigurasi pada build ini.
              </div>
            ) : cloudUserEmail ? (
              <div className="space-y-3">
                <div className="bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/30 rounded-xl p-3 space-y-1">
                  <div className="font-bold text-[var(--text-primary)]">
                    {cloudUserEmail}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    Terakhir sinkron: {formatLastSync(lastSyncedAt)}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Masuk dengan akun ini di HP & Laptop agar semua transaksi
                    selalu sama secara otomatis. Tema & nama perangkat tetap
                    mandiri.
                  </div>
                </div>

                {syncError && (
                  <div className="text-[11px] text-[var(--negative)] bg-red-500/10 border border-red-500/25 rounded-lg px-3 py-2">
                    {syncError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={authBusy || syncStatus === 'syncing'}
                    onClick={async () => {
                      setAuthBusy(true);
                      setAuthMessage(null);
                      try {
                        await onManualPullCloud();
                        setAuthMessage({
                          kind: 'ok',
                          text: 'Data terbaru berhasil ditarik dari cloud.',
                        });
                      } catch {
                        // Error already reflected in syncError
                      } finally {
                        setAuthBusy(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 moneta-btn-secondary py-2 px-3 disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tarik dari Cloud
                  </button>
                  <button
                    type="button"
                    disabled={authBusy || syncStatus === 'syncing'}
                    onClick={async () => {
                      setAuthBusy(true);
                      setAuthMessage(null);
                      try {
                        await onManualPushCloud();
                        setAuthMessage({
                          kind: 'ok',
                          text: 'Data berhasil dikirim ke cloud.',
                        });
                      } catch {
                        // Error already reflected in syncError
                      } finally {
                        setAuthBusy(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 moneta-btn-secondary py-2 px-3 disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload ke Cloud
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onSignOutCloud}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-[var(--negative)] border border-red-500/25 font-semibold py-2 px-3 rounded-xl transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Keluar (Kembali ke Mode Lokal)
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                  <strong>Opsional:</strong> login dengan akun yang sama di HP &
                  Laptop Anda agar catatan otomatis sinkron real-time. Data
                  teman dengan akun berbeda (atau tanpa login) tetap{' '}
                  <strong>100% terpisah & privat</strong>.
                </p>

                <div className="grid grid-cols-2 gap-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setAuthMessage(null);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                      authMode === 'login'
                        ? 'bg-[var(--accent-emerald)] text-white'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setAuthMessage(null);
                    }}
                    className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                      authMode === 'register'
                        ? 'bg-[var(--accent-emerald)] text-white'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Daftar Akun
                  </button>
                </div>

                <form onSubmit={handleCloudAuthSubmit} className="space-y-2.5">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (contoh: kamu@gmail.com)"
                    className="w-full moneta-input px-3 py-2 text-xs"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (minimal 6 karakter)"
                    className="w-full moneta-input px-3 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="w-full moneta-btn-primary py-2.5 px-4 disabled:opacity-60"
                  >
                    {authBusy
                      ? 'Memproses...'
                      : authMode === 'login'
                        ? 'Masuk & Aktifkan Sync'
                        : 'Daftar Akun Baru'}
                  </button>
                </form>
              </div>
            )}

            {authMessage && (
              <div
                className={`text-[11px] font-medium rounded-xl px-3 py-2 border ${
                  authMessage.kind === 'ok'
                    ? 'text-[var(--positive)] bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/30'
                    : 'text-[var(--negative)] bg-red-500/10 border-red-500/25'
                }`}
              >
                {authMessage.text}
              </div>
            )}
          </div>
        </div>

        {/* Auto Update Card */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-[var(--accent-emerald)]" />
              <span className="text-sm font-bold text-[var(--text-primary)]">
                {isLiveVercel
                  ? 'Live Web Update Aktif (Vercel)'
                  : 'Update Otomatis (GitHub)'}
              </span>
            </div>
            <span className="text-[11px] font-semibold moneta-pill px-2.5 py-0.5">
              v{APP_VERSION} • {getPlatformLabel(runtimePlatform)}
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            {isLiveVercel ? (
              <>
                <div className="bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/30 rounded-xl p-3 text-[var(--text-primary)]">
                  <div className="font-bold text-[var(--accent-emerald)]">
                    Live Web Update Aktif (Vercel)
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                    Update tampilan & fitur masuk otomatis setiap kali aplikasi
                    dibuka saat online, tanpa perlu install ulang APK atau EXE.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    setRefreshingLive(true);
                    await refreshLiveApp();
                  }}
                  disabled={refreshingLive}
                  className="w-full inline-flex items-center justify-center gap-2 moneta-btn-primary py-2.5 px-4 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${refreshingLive ? 'animate-spin' : ''}`}
                  />
                  {refreshingLive
                    ? 'Menyegarkan...'
                    : 'Segarkan Versi Terbaru'}
                </button>

                <div className="pt-1 text-center">
                  <a
                    href={`https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-emerald)] hover:underline transition"
                  >
                    Halaman Download Installer (untuk dibagikan ke perangkat baru)
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] rounded-xl p-3">
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">
                      Repository Sumber Update
                    </div>
                    <div className="text-[var(--text-secondary)]">
                      {GITHUB_OWNER}/{GITHUB_REPO}
                    </div>
                  </div>
                  <a
                    href={`https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-emerald)] font-semibold hover:underline"
                  >
                    Buka <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
                  <span className="font-medium text-[var(--text-primary)]">
                    Cek update otomatis saat aplikasi dibuka
                  </span>
                  <input
                    type="checkbox"
                    checked={state.profile.autoCheckUpdate}
                    onChange={(e) =>
                      onUpdateProfile({ autoCheckUpdate: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#134E3A]"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleCheckUpdate}
                  disabled={checkingUpdate}
                  className="w-full inline-flex items-center justify-center gap-2 moneta-btn-primary py-2.5 px-4 disabled:opacity-60"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`}
                  />
                  {checkingUpdate
                    ? 'Memeriksa Rilis GitHub...'
                    : 'Cek Update Sekarang'}
                </button>

                {updateResult && (
                  <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-3 space-y-2">
                    {updateResult.status === 'up_to_date' && (
                      <p className="font-semibold text-[var(--positive)]">
                        Aplikasi sudah versi terbaru (v
                        {updateResult.currentVersion}).
                      </p>
                    )}
                    {updateResult.status === 'no_release' && (
                      <p className="text-[var(--text-secondary)]">
                        Belum ada rilis di GitHub Releases. Buat tag rilis (mis.{' '}
                        <code>v1.0.1</code>) untuk memicu update otomatis di
                        Android & Laptop.
                      </p>
                    )}
                    {updateResult.status === 'error' && (
                      <p className="text-[var(--negative)]">
                        Gagal memeriksa update: {updateResult.errorMessage}
                      </p>
                    )}
                    {updateResult.status === 'update_available' && (
                      <div className="space-y-2">
                        <p className="font-bold text-[var(--text-primary)]">
                          Versi baru v{updateResult.latestVersion} tersedia!
                        </p>
                        <button
                          type="button"
                          onClick={handleDownloadUpdate}
                          disabled={downloadPct !== null}
                          className="inline-flex items-center gap-1.5 moneta-btn-primary px-3.5 py-2"
                        >
                          {readyDesktopRestart ? (
                            <>
                              <RotateCw className="w-3.5 h-3.5" />
                              Restart & Pasang
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              {downloadPct !== null
                                ? `Mengunduh ${downloadPct}%`
                                : 'Download & Install Update'}
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Profil Perangkat & Backup Lokal */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[var(--accent-gold)]" />
            <span className="text-sm font-bold text-[var(--text-primary)]">
              Data Perangkat & Backup Lokal
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="bg-[var(--bg-subtle)]/70 border border-[var(--border-subtle)] rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">
                  ID Perangkat Unik
                </span>
                <span className="font-bold text-[var(--accent-emerald)]">
                  {state.profile.deviceId}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                Data keuangan disimpan 100% lokal di perangkat ini sehingga
                setiap HP maupun Laptop punya catatan masing-masing.
              </p>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                  Nama Pemilik / Perangkat
                </label>
                <input
                  type="text"
                  value={state.profile.ownerName}
                  onChange={(e) =>
                    onUpdateProfile({ ownerName: e.target.value })
                  }
                  placeholder="Contoh: Laptop Kerja / HP Pribadi"
                  className="w-full moneta-input px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center justify-center gap-1.5 moneta-btn-secondary py-2.5 px-3"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>

              <label className="inline-flex items-center justify-center gap-1.5 moneta-btn-secondary py-2.5 px-3 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Import JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => handleImportFile(e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Muat contoh data Moneta (Juli 2026 & Laptop ROG)? Data saat ini akan diganti.'
                    )
                  ) {
                    onLoadSampleData();
                    setFeedback('Contoh data Moneta (Juli 2026) dimuat.');
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 moneta-btn-secondary py-2 px-3"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                Contoh Data
              </button>

              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Reset semua catatan keuangan di perangkat ini menjadi kosong?'
                    )
                  ) {
                    onResetBlank();
                    setFeedback('Data di perangkat ini berhasil direset.');
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 text-[var(--negative)] border border-red-500/25 font-semibold py-2 px-3 rounded-xl transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Kosong
              </button>
            </div>

            {feedback && (
              <div className="text-xs font-medium text-[var(--positive)] bg-[var(--accent-emerald-soft)] border border-[var(--accent-emerald)]/30 rounded-xl px-3.5 py-2.5">
                {feedback}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
