import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { User } from '@supabase/supabase-js';
import {
  Cloud,
  CloudOff,
  LayoutDashboard,
  ListChecks,
  Loader2,
  Moon,
  Settings,
  Sun,
  Target,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { GoalTrackerView } from './components/GoalTrackerView';
import { HeaderBanner } from './components/HeaderBanner';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsView } from './components/SettingsView';
import { type LedgerTab, TransactionsView } from './components/TransactionsView';
import { UpdateBanner } from './components/UpdateBanner';
import {
  createDefaultState,
  createEmptyPeriod,
  getPeriodKey,
} from './constants/defaults';
import type {
  AppState,
  BillRow,
  CategoryConfig,
  GoalItem,
  MonthPeriodData,
  TransactionRow,
  TransactionType,
} from './types/finance';
import { calculatePeriodSummary } from './utils/calculations';
import {
  fetchCloudState,
  getSyncSignature,
  mergeCloudPayloadIntoState,
  pushCloudState,
  signOutCloud,
  subscribeCloudState,
} from './utils/cloudSync';
import {
  importStateFromJson,
  loadAppState,
  saveAppState,
} from './utils/storage';
import { isSupabaseConfigured, supabase } from './utils/supabase';
import {
  type UpdateCheckResult,
  checkForGitHubUpdate,
  isRunningLiveVercel,
} from './utils/updater';

type MainTab = 'dashboard' | 'transaksi' | 'goals' | 'settings';
export type SyncStatus = 'local' | 'syncing' | 'synced' | 'offline' | 'error';

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>('pengeluaran');
  const [pendingUpdate, setPendingUpdate] = useState<UpdateCheckResult | null>(
    null
  );

  // Cloud Sync state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const hydratedUserIdRef = useRef<string | null>(null);
  const lastSyncedSigRef = useRef<string>('');
  const pushTimerRef = useRef<number | null>(null);
  const latestStateRef = useRef<AppState | null>(null);

  const activeTheme = state?.profile.theme ?? 'light';

  useEffect(() => {
    latestStateRef.current = state;
  }, [state]);

  // Apply Light/Dark theme attribute & native Android StatusBar styling
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', activeTheme);
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({
        style: activeTheme === 'dark' ? Style.Dark : Style.Light,
      }).catch(() => undefined);
      StatusBar.setBackgroundColor({
        color: activeTheme === 'dark' ? '#0E1311' : '#F6F7F4',
      }).catch(() => undefined);
    }
  }, [activeTheme]);

  // Load device-isolated state on startup
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      if (loaded.profile.autoCheckUpdate && !isRunningLiveVercel()) {
        checkForGitHubUpdate().then((res) => {
          if (active && res.status === 'update_available') {
            setPendingUpdate(res);
          }
        });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Listen to Supabase Auth session
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setCloudUser(data.session?.user ?? null);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (!active) return;
        const nextUser = session?.user ?? null;
        setCloudUser(nextUser);
        if (!nextUser) {
          hydratedUserIdRef.current = null;
          lastSyncedSigRef.current = '';
          setSyncStatus('local');
          setLastSyncedAt(null);
          setSyncError(null);
        }
      }
    );

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  // Initial pull/push + real-time subscription when signed in
  useEffect(() => {
    const currentState = latestStateRef.current;
    if (!cloudUser || !currentState) return;
    const deviceId = currentState.profile.deviceId;
    const userId = cloudUser.id;
    let cancelled = false;

    const hydrate = async () => {
      if (!navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const remote = await fetchCloudState(userId);
        if (cancelled) return;
        if (remote) {
          setState((prev) => {
            if (!prev) return prev;
            const merged = mergeCloudPayloadIntoState(prev, remote.payload);
            lastSyncedSigRef.current = getSyncSignature(merged);
            return merged;
          });
          setLastSyncedAt(remote.updatedAt);
        } else {
          const base = latestStateRef.current;
          if (base) {
            const { updatedAt } = await pushCloudState(userId, base);
            if (cancelled) return;
            lastSyncedSigRef.current = getSyncSignature(base);
            setLastSyncedAt(updatedAt);
          }
        }
        hydratedUserIdRef.current = userId;
        setSyncStatus('synced');
      } catch (err) {
        if (cancelled) return;
        setSyncStatus('error');
        setSyncError(
          err instanceof Error ? err.message : 'Gagal menyinkronkan data.'
        );
      }
    };

    hydrate();

    const unsubscribe = subscribeCloudState(
      userId,
      deviceId,
      (remotePayload, updatedAt) => {
        if (cancelled) return;
        setState((prev) => {
          if (!prev) return prev;
          const merged = mergeCloudPayloadIntoState(prev, remotePayload);
          lastSyncedSigRef.current = getSyncSignature(merged);
          return merged;
        });
        setLastSyncedAt(updatedAt);
        setSyncStatus('synced');
        setSyncError(null);
      }
    );

    const handleOnline = () => {
      const latest = latestStateRef.current;
      if (!latest || hydratedUserIdRef.current !== userId) return;
      const sig = getSyncSignature(latest);
      if (sig === lastSyncedSigRef.current) {
        setSyncStatus('synced');
        return;
      }
      setSyncStatus('syncing');
      pushCloudState(userId, latest)
        .then(({ updatedAt }) => {
          if (cancelled) return;
          lastSyncedSigRef.current = sig;
          setLastSyncedAt(updatedAt);
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          if (cancelled) return;
          setSyncStatus('error');
          setSyncError(
            err instanceof Error ? err.message : 'Gagal sinkron saat online.'
          );
        });
    };

    const handleOffline = () => {
      setSyncStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [cloudUser, state !== null]);

  // Persist every state change automatically to local device IndexedDB + debounced Cloud push
  useEffect(() => {
    if (!state) return;
    saveAppState(state);

    if (!cloudUser || hydratedUserIdRef.current !== cloudUser.id) return;
    const sig = getSyncSignature(state);
    if (sig === lastSyncedSigRef.current) return;

    if (!navigator.onLine) {
      setSyncStatus('offline');
      return;
    }

    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
    }

    setSyncStatus('syncing');
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null;
      const latest = latestStateRef.current;
      if (!latest) return;
      const latestSig = getSyncSignature(latest);
      pushCloudState(cloudUser.id, latest)
        .then(({ updatedAt }) => {
          lastSyncedSigRef.current = latestSig;
          setLastSyncedAt(updatedAt);
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          setSyncStatus('error');
          setSyncError(
            err instanceof Error ? err.message : 'Gagal mengirim ke cloud.'
          );
        });
    }, 700);

    return () => {
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
    };
  }, [state, cloudUser]);

  const handleManualPullCloud = useCallback(async () => {
    if (!cloudUser) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await fetchCloudState(cloudUser.id);
      if (remote) {
        setState((prev) => {
          if (!prev) return prev;
          const merged = mergeCloudPayloadIntoState(prev, remote.payload);
          lastSyncedSigRef.current = getSyncSignature(merged);
          return merged;
        });
        setLastSyncedAt(remote.updatedAt);
      }
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Gagal menarik data dari cloud.'
      );
      throw err;
    }
  }, [cloudUser]);

  const handleManualPushCloud = useCallback(async () => {
    if (!cloudUser || !latestStateRef.current) return;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const current = latestStateRef.current;
      const { updatedAt } = await pushCloudState(cloudUser.id, current);
      lastSyncedSigRef.current = getSyncSignature(current);
      setLastSyncedAt(updatedAt);
      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(
        err instanceof Error ? err.message : 'Gagal mengirim data ke cloud.'
      );
      throw err;
    }
  }, [cloudUser]);

  const handleSignOutCloud = useCallback(async () => {
    await signOutCloud();
    hydratedUserIdRef.current = null;
    lastSyncedSigRef.current = '';
    setCloudUser(null);
    setSyncStatus('local');
    setLastSyncedAt(null);
    setSyncError(null);
  }, []);

  const currentPeriod: MonthPeriodData | null = useMemo(() => {
    if (!state) return null;
    const key = getPeriodKey(state.selectedYear, state.selectedMonth);
    return (
      state.periods[key] ??
      createEmptyPeriod(state.selectedYear, state.selectedMonth)
    );
  }, [state]);

  const summary = useMemo(() => {
    if (!state || !currentPeriod) return null;
    return calculatePeriodSummary(currentPeriod, state.categories);
  }, [state, currentPeriod]);

  if (!state || !currentPeriod || !summary) {
    return (
      <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="font-display text-4xl font-bold text-[var(--text-primary)]">
            Moneta
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Memuat catatan perangkat...
          </p>
        </div>
      </div>
    );
  }

  const updateCurrentPeriod = (
    updater: (prev: MonthPeriodData) => MonthPeriodData
  ) => {
    setState((prev) => {
      if (!prev) return prev;
      const key = getPeriodKey(prev.selectedYear, prev.selectedMonth);
      const base =
        prev.periods[key] ??
        createEmptyPeriod(prev.selectedYear, prev.selectedMonth);
      return {
        ...prev,
        periods: {
          ...prev.periods,
          [key]: updater(base),
        },
      };
    });
  };

  const handleSelectPeriod = (month: number, year: number) => {
    setState((prev) => {
      if (!prev) return prev;
      const key = getPeriodKey(year, month);
      return {
        ...prev,
        selectedMonth: month,
        selectedYear: year,
        periods: prev.periods[key]
          ? prev.periods
          : { ...prev.periods, [key]: createEmptyPeriod(year, month) },
      };
    });
  };

  const handleShiftMonth = (delta: number) => {
    let m = state.selectedMonth + delta;
    let y = state.selectedYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    handleSelectPeriod(m, y);
  };

  const handleUpdatePlan = (
    type: TransactionType,
    category: string,
    amount: number
  ) => {
    updateCurrentPeriod((period) => ({
      ...period,
      plans: {
        ...period.plans,
        [type]: {
          ...period.plans[type],
          [category]: amount,
        },
      },
    }));
  };

  const handleUpsertTransaction = (
    type: TransactionType,
    row: TransactionRow
  ) => {
    updateCurrentPeriod((period) => {
      const list = period[type];
      const exists = list.some((item) => item.id === row.id);
      return {
        ...period,
        [type]: exists
          ? list.map((item) => (item.id === row.id ? row : item))
          : [row, ...list],
      };
    });
  };

  const handleDeleteTransaction = (type: TransactionType, id: string) => {
    updateCurrentPeriod((period) => ({
      ...period,
      [type]: period[type].filter((item) => item.id !== id),
    }));
  };

  const handleUpsertBill = (row: BillRow) => {
    updateCurrentPeriod((period) => {
      const exists = period.tagihan.some((item) => item.id === row.id);
      return {
        ...period,
        tagihan: exists
          ? period.tagihan.map((item) => (item.id === row.id ? row : item))
          : [row, ...period.tagihan],
      };
    });
  };

  const handleToggleBill = (id: string) => {
    updateCurrentPeriod((period) => ({
      ...period,
      tagihan: period.tagihan.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const handleDeleteBill = (id: string) => {
    updateCurrentPeriod((period) => ({
      ...period,
      tagihan: period.tagihan.filter((item) => item.id !== id),
    }));
  };

  const handleOnboardingChoice = (
    ownerName: string,
    withSampleData: boolean
  ) => {
    const nextProfile = {
      ...state.profile,
      ownerName,
      hasCompletedOnboarding: true,
    };
    setState(createDefaultState(nextProfile, withSampleData));
  };

  const handleUpdateCategories = (next: CategoryConfig) => {
    setState((prev) => (prev ? { ...prev, categories: next } : prev));
  };

  const handleUpdateProfile = (patch: Partial<AppState['profile']>) => {
    setState((prev) =>
      prev ? { ...prev, profile: { ...prev.profile, ...patch } } : prev
    );
  };

  const handleToggleTheme = () => {
    handleUpdateProfile({
      theme: activeTheme === 'dark' ? 'light' : 'dark',
    });
  };

  const handleImportState = (jsonText: string) => {
    const imported = importStateFromJson(jsonText, state.profile.deviceId);
    setState(imported);
  };

  const handleAddGoal = (goal: GoalItem) => {
    setState((prev) =>
      prev ? { ...prev, goals: [goal, ...prev.goals] } : prev
    );
  };

  const handleUpdateGoal = (goal: GoalItem) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            goals: prev.goals.map((g) => (g.id === goal.id ? goal : g)),
          }
        : prev
    );
  };

  const handleDeleteGoal = (goalId: string) => {
    setState((prev) =>
      prev
        ? { ...prev, goals: prev.goals.filter((g) => g.id !== goalId) }
        : prev
    );
  };

  const navItems: Array<{
    id: MainTab;
    label: string;
    icon: typeof LayoutDashboard;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transaksi', label: 'Transaksi', icon: ListChecks },
    { id: 'goals', label: 'Goal Tracker', icon: Target },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-24 lg:pb-10 safe-top">
      {!state.profile.hasCompletedOnboarding && (
        <OnboardingModal
          deviceId={state.profile.deviceId}
          onChoose={handleOnboardingChoice}
        />
      )}

      {/* Frosted Glass Top Header */}
      <header className="sticky top-0 z-30 bg-[var(--bg-surface)]/85 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-15 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#134E3A] to-[#0B2E22] border border-[#D4AF6A]/60 flex items-center justify-center font-display text-xl font-bold text-[#F5EFE4] shadow-xs">
              M
            </div>
            <div>
              <div className="font-display text-base font-bold leading-tight text-[var(--text-primary)]">
                Moneta
              </div>
              <div className="text-[10px] text-[var(--text-muted)] leading-tight">
                {state.profile.ownerName
                  ? `${state.profile.ownerName} • ${state.profile.deviceId}`
                  : `Perangkat ${state.profile.deviceId}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <nav className="hidden lg:flex items-center gap-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-1 rounded-xl">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      active
                        ? 'bg-[var(--accent-emerald)] text-white shadow-xs'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              title="Status Cloud Sync — klik untuk mengatur"
              className={`h-9 px-2.5 sm:px-3 rounded-xl border inline-flex items-center gap-1.5 text-[11px] font-semibold transition ${
                cloudUser && syncStatus === 'synced'
                  ? 'bg-[var(--accent-emerald-soft)] border-[var(--accent-emerald)]/35 text-[var(--accent-emerald)]'
                  : syncStatus === 'error'
                    ? 'bg-red-500/10 border-red-500/30 text-[var(--negative)]'
                    : 'bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {syncStatus === 'syncing' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : syncStatus === 'offline' ? (
                <CloudOff className="w-3.5 h-3.5" />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {!cloudUser
                  ? 'Login Sync'
                  : syncStatus === 'syncing'
                    ? 'Menyinkron...'
                    : syncStatus === 'offline'
                      ? 'Offline'
                      : syncStatus === 'error'
                        ? 'Gagal Sync'
                        : 'Sync Aktif'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label="Ganti mode terang/gelap"
              title={
                activeTheme === 'dark'
                  ? 'Pindah ke Alabaster Light'
                  : 'Pindah ke Obsidian Dark'
              }
              className="w-9 h-9 rounded-xl bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] transition"
            >
              {activeTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#D4AF6A]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-3.5 space-y-3.5">
        {pendingUpdate && (
          <UpdateBanner
            update={pendingUpdate}
            onDismiss={() => setPendingUpdate(null)}
          />
        )}

        {(activeTab === 'dashboard' || activeTab === 'transaksi') && (
          <HeaderBanner
            month={currentPeriod.month}
            year={currentPeriod.year}
            summary={summary}
            onShiftMonth={handleShiftMonth}
            onSelectPeriod={handleSelectPeriod}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            period={currentPeriod}
            summary={summary}
            onUpdatePlan={handleUpdatePlan}
            onNavigateToTransactions={(tab) => {
              if (tab) setLedgerTab(tab);
              setActiveTab('transaksi');
            }}
          />
        )}

        {activeTab === 'transaksi' && (
          <TransactionsView
            period={currentPeriod}
            categories={state.categories}
            summary={summary}
            activeSubTab={ledgerTab}
            onChangeSubTab={setLedgerTab}
            onUpsertTransaction={handleUpsertTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onUpsertBill={handleUpsertBill}
            onToggleBill={handleToggleBill}
            onDeleteBill={handleDeleteBill}
          />
        )}

        {activeTab === 'goals' && (
          <GoalTrackerView
            goals={state.goals}
            onAddGoal={handleAddGoal}
            onUpdateGoal={handleUpdateGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            state={state}
            cloudUserEmail={cloudUser?.email ?? null}
            syncStatus={syncStatus}
            lastSyncedAt={lastSyncedAt}
            syncError={syncError}
            onManualPullCloud={handleManualPullCloud}
            onManualPushCloud={handleManualPushCloud}
            onSignOutCloud={handleSignOutCloud}
            onUpdateCategories={handleUpdateCategories}
            onUpdateProfile={handleUpdateProfile}
            onImportState={handleImportState}
            onLoadSampleData={() =>
              setState(
                createDefaultState(
                  { ...state.profile, hasCompletedOnboarding: true },
                  true
                )
              )
            }
            onResetBlank={() =>
              setState(
                createDefaultState(
                  { ...state.profile, hasCompletedOnboarding: true },
                  false
                )
              )
            }
            onNotifyUpdate={(res) => setPendingUpdate(res)}
          />
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)]/92 backdrop-blur-md border-t border-[var(--border-subtle)] safe-bottom">
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                  active
                    ? 'text-[var(--accent-emerald)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                <div
                  className={`px-3.5 py-1 rounded-full transition ${
                    active ? 'bg-[var(--accent-emerald-soft)]' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
