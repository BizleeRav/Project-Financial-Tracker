import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  LayoutDashboard,
  ListChecks,
  Settings,
  Target,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
  importStateFromJson,
  loadAppState,
  saveAppState,
} from './utils/storage';
import {
  type UpdateCheckResult,
  checkForGitHubUpdate,
} from './utils/updater';

type MainTab = 'dashboard' | 'transaksi' | 'goals' | 'settings';

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');
  const [ledgerTab, setLedgerTab] = useState<LedgerTab>('pengeluaran');
  const [pendingUpdate, setPendingUpdate] = useState<UpdateCheckResult | null>(
    null
  );

  // Configure Android status bar cleanly
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Light }).catch(() => undefined);
      StatusBar.setBackgroundColor({ color: '#FAF5F0' }).catch(() => undefined);
    }
  }, []);

  // Load device-isolated state on startup
  useEffect(() => {
    let active = true;
    loadAppState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      if (loaded.profile.autoCheckUpdate) {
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

  // Persist every state change automatically to local device IndexedDB
  useEffect(() => {
    if (!state) return;
    saveAppState(state);
  }, [state]);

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
      <div className="min-h-screen bg-[#FAF5F0] flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="font-script text-4xl font-bold text-[#1F1A17]">
            Gio Planner
          </div>
          <p className="text-xs text-[#6B5B52]">Memuat catatan perangkat...</p>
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
    <div className="min-h-screen bg-[#FAF5F0] text-[#1F1A17] pb-20 lg:pb-8 safe-top">
      {!state.profile.hasCompletedOnboarding && (
        <OnboardingModal
          deviceId={state.profile.deviceId}
          onChoose={handleOnboardingChoice}
        />
      )}

      {/* Top Desktop Nav + Device Identity */}
      <header className="sticky top-0 z-30 bg-[#FAF5F0]/95 backdrop-blur-xs border-b border-[#E5D8CE]">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#D7BBA8] border border-[#6E5D53] flex items-center justify-center font-script text-lg font-bold text-[#1F1A17]">
              G
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-[#1F1A17]">
                Gio Planner
              </div>
              <div className="text-[10px] text-[#6B5B52] leading-tight">
                {state.profile.ownerName
                  ? `${state.profile.ownerName} • ${state.profile.deviceId}`
                  : `Perangkat ${state.profile.deviceId}`}
              </div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1.5 bg-[#F3E6DD] border border-[#CBB8AC] p-1 rounded-xl">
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
                      ? 'bg-[#316B4E] text-white shadow-2xs'
                      : 'text-[#4A3F39] hover:bg-white/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-5 pt-4 space-y-4">
        {pendingUpdate && (
          <UpdateBanner
            update={pendingUpdate}
            onDismiss={() => setPendingUpdate(null)}
          />
        )}

        {/* Persistent Month + 4 KPI Header on Dashboard & Transaksi */}
        {(activeTab === 'dashboard' || activeTab === 'transaksi') && (
          <HeaderBanner
            month={currentPeriod.month}
            year={currentPeriod.year}
            summary={summary}
            onShiftMonth={handleShiftMonth}
          />
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            period={currentPeriod}
            categories={state.categories}
            summary={summary}
            onSelectPeriod={handleSelectPeriod}
            onUpdatePlan={handleUpdatePlan}
            onUpsertTransaction={handleUpsertTransaction}
            onDeleteTransaction={handleDeleteTransaction}
            onUpsertBill={handleUpsertBill}
            onToggleBill={handleToggleBill}
            onDeleteBill={handleDeleteBill}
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
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF5F0]/95 backdrop-blur-xs border-t border-[#CBB8AC] safe-bottom">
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
                  active ? 'text-[#316B4E]' : 'text-[#6B5B52]'
                }`}
              >
                <div
                  className={`px-3 py-1 rounded-full transition ${
                    active ? 'bg-[#316B4E]/15' : ''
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

