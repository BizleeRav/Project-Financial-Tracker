import {
  BookOpen,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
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
import { exportStateToJson } from '../utils/storage';
import {
  type UpdateCheckResult,
  checkForGitHubUpdate,
  getPlatformLabel,
  getRuntimePlatform,
  installDownloadedDesktopUpdate,
  performAppUpdate,
} from '../utils/updater';

interface SettingsViewProps {
  state: AppState;
  onUpdateCategories: (next: CategoryConfig) => void;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onImportState: (jsonText: string) => void;
  onLoadSampleData: () => void;
  onResetBlank: () => void;
  onNotifyUpdate: (result: UpdateCheckResult) => void;
}

export function SettingsView({
  state,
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
  const [feedback, setFeedback] = useState<string | null>(null);

  const runtimePlatform = getRuntimePlatform();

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
    a.download = `gio-planner-backup-${dateStamp}.json`;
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
      {/* Left: Setting Kategori (Sheet Setting) */}
      <div className="lg:col-span-6 space-y-4">
        <div className="gio-card shadow-xs">
          <div className="gio-latte-header px-4 py-2.5 flex items-center justify-between">
            <span className="text-sm font-bold">
              Pengaturan Kategori (Setting)
            </span>
            <span className="text-[11px] font-medium text-[#4A3F39]">
              Sinkron ke dropdown & anggaran
            </span>
          </div>

          <div className="p-4 space-y-3">
            <div className="grid grid-cols-3 gap-1.5 bg-[#F3E6DD] border border-[#CBB8AC] p-1 rounded-xl">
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
                      ? 'bg-[#316B4E] text-white'
                      : 'text-[#4A3F39]'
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
                className="flex-1 bg-white border border-[#CBB8AC] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#316B4E]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 bg-[#316B4E] hover:bg-[#25523B] text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </form>

            <div className="flex flex-wrap gap-2 pt-1">
              {state.categories[activeCatTab].map((cat) => (
                <div
                  key={cat}
                  className="inline-flex items-center gap-1.5 bg-[#F3E6DD] border border-[#CBB8AC] rounded-full pl-3 pr-2 py-1 text-xs font-medium text-[#1F1A17]"
                >
                  <span>{cat}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    aria-label={`Hapus kategori ${cat}`}
                    className="p-0.5 rounded-full hover:bg-red-100 text-red-700"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tutorial Singkat (Sheet TUTORIAL) */}
        <div className="gio-card shadow-xs">
          <div className="gio-latte-header px-4 py-2.5 flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            <span className="text-sm font-bold">Panduan Pemula (TUTORIAL)</span>
          </div>
          <ol className="p-4 space-y-2.5 text-xs text-[#4A3F39] list-decimal list-inside">
            <li>
              <strong>Atur Kategori:</strong> Sesuaikan kategori Pemasukan,
              Tabungan, dan Pengeluaran di kartu Pengaturan Kategori di atas.
            </li>
            <li>
              <strong>Pilih Periode & Isi Rencana:</strong> Pada tab{' '}
              <em>Dashboard</em>, pilih Bulan & Tahun lalu ketuk kolom{' '}
              <em>Rencana</em> untuk menentukan target anggaran bulanan.
            </li>
            <li>
              <strong>Catat Transaksi Harian:</strong> Masuk ke tab{' '}
              <em>Transaksi</em> (atau tombol <strong>+</strong>), pilih
              kategori & nominal. Semua grafik, <em>Sisa Anggaran</em>, dan{' '}
              <em>Peringkat</em> otomatis diperbarui.
            </li>
            <li>
              <strong>Centang Tagihan & Goal Tracker:</strong> Centang tagihan
              saat sudah dibayar agar masuk ke hitungan aktual, dan pantau
              tabungan impian di tab <em>Goal Tracker</em>.
            </li>
          </ol>
        </div>
      </div>

      {/* Right: Auto Update GitHub + Per-Device Local Data */}
      <div className="lg:col-span-6 space-y-4">
        {/* Auto Update Card */}
        <div className="gio-card shadow-xs">
          <div className="gio-latte-header px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              <span className="text-sm font-bold">
                Update Otomatis (GitHub)
              </span>
            </div>
            <span className="text-xs font-semibold bg-white/70 px-2 py-0.5 rounded-md border border-[#6E5D53]/40">
              v{APP_VERSION} • {getPlatformLabel(runtimePlatform)}
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 bg-[#FAF5F0] border border-[#E6D9CF] rounded-xl p-3">
              <div>
                <div className="font-semibold text-[#1F1A17]">
                  Repository Sumber Update
                </div>
                <div className="text-[#6B5B52]">
                  {GITHUB_OWNER}/{GITHUB_REPO}
                </div>
              </div>
              <a
                href={`https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#316B4E] font-semibold hover:underline"
              >
                Buka <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <label className="flex items-center justify-between gap-3 cursor-pointer py-1">
              <span className="font-medium text-[#1F1A17]">
                Cek update otomatis saat aplikasi dibuka
              </span>
              <input
                type="checkbox"
                checked={state.profile.autoCheckUpdate}
                onChange={(e) =>
                  onUpdateProfile({ autoCheckUpdate: e.target.checked })
                }
                className="w-4 h-4 accent-[#316B4E]"
              />
            </label>

            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={checkingUpdate}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#316B4E] hover:bg-[#25523B] text-white font-semibold py-2.5 px-4 rounded-xl transition disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${checkingUpdate ? 'animate-spin' : ''}`}
              />
              {checkingUpdate
                ? 'Memeriksa Rilis GitHub...'
                : 'Cek Update Sekarang'}
            </button>

            {updateResult && (
              <div className="bg-[#F3E6DD] border border-[#CBB8AC] rounded-xl p-3 space-y-2">
                {updateResult.status === 'up_to_date' && (
                  <p className="font-medium text-[#316B4E]">
                    Aplikasi sudah versi terbaru (v{updateResult.currentVersion}
                    ).
                  </p>
                )}
                {updateResult.status === 'no_release' && (
                  <p className="text-[#4A3F39]">
                    Belum ada rilis di GitHub Releases. Buat tag rilis (mis.{' '}
                    <code>v1.0.1</code>) untuk memicu update otomatis di Android
                    & Laptop.
                  </p>
                )}
                {updateResult.status === 'error' && (
                  <p className="text-red-700">
                    Gagal memeriksa update: {updateResult.errorMessage}
                  </p>
                )}
                {updateResult.status === 'update_available' && (
                  <div className="space-y-2">
                    <p className="font-bold text-[#1F1A17]">
                      Versi baru v{updateResult.latestVersion} tersedia!
                    </p>
                    <button
                      type="button"
                      onClick={handleDownloadUpdate}
                      disabled={downloadPct !== null}
                      className="inline-flex items-center gap-1.5 bg-[#316B4E] text-white font-semibold px-3 py-2 rounded-lg"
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
          </div>
        </div>

        {/* Profil Perangkat & Backup Lokal */}
        <div className="gio-card shadow-xs">
          <div className="gio-latte-header px-4 py-2.5 flex items-center gap-2">
            <Smartphone className="w-4 h-4" />
            <span className="text-sm font-bold">
              Data Perangkat & Backup Lokal
            </span>
          </div>

          <div className="p-4 space-y-3 text-xs">
            <div className="bg-[#FAF5F0] border border-[#E6D9CF] rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[#6B5B52]">ID Perangkat Unik</span>
                <span className="font-bold text-[#1F1A17]">
                  {state.profile.deviceId}
                </span>
              </div>
              <p className="text-[11px] text-[#6B5B52]">
                Data keuangan disimpan 100% lokal di perangkat ini sehingga
                setiap HP maupun Laptop punya catatan masing-masing.
              </p>
              <div>
                <label className="block text-[11px] font-semibold mb-1">
                  Nama Pemilik / Perangkat
                </label>
                <input
                  type="text"
                  value={state.profile.ownerName}
                  onChange={(e) =>
                    onUpdateProfile({ ownerName: e.target.value })
                  }
                  placeholder="Contoh: Laptop Kerja / HP Axel"
                  className="w-full bg-white border border-[#CBB8AC] rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#316B4E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center justify-center gap-1.5 bg-[#F3E6DD] hover:bg-[#ebd9cc] border border-[#6E5D53] font-semibold py-2.5 px-3 rounded-xl transition"
              >
                <Download className="w-3.5 h-3.5" />
                Export JSON
              </button>

              <label className="inline-flex items-center justify-center gap-1.5 bg-[#F3E6DD] hover:bg-[#ebd9cc] border border-[#6E5D53] font-semibold py-2.5 px-3 rounded-xl cursor-pointer transition">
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

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Muat contoh data Gio Planner (Juli 2026 & Laptop ROG)? Data saat ini akan diganti.'
                    )
                  ) {
                    onLoadSampleData();
                    setFeedback('Contoh data Gio Planner (Juli 2026) dimuat.');
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 bg-white hover:bg-[#FAF5F0] border border-[#CBB8AC] font-semibold py-2 px-3 rounded-xl transition"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#316B4E]" />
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
                className="inline-flex items-center justify-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold py-2 px-3 rounded-xl transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Kosong
              </button>
            </div>

            {feedback && (
              <div className="text-xs font-medium text-[#316B4E] bg-[#A9D6BE]/25 border border-[#A9D6BE] rounded-lg px-3 py-2">
                {feedback}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
