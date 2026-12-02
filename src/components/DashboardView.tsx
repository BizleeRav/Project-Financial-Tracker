import { ArrowRight, Plus } from 'lucide-react';
import { useState } from 'react';
import type { MonthPeriodData, TransactionType } from '../types/finance';
import type { CategorySummaryItem, PeriodSummary } from '../utils/calculations';
import {
  formatInputThousands,
  formatPercent,
  formatRupiah,
  parseCurrencyString,
} from '../utils/format';
import { MoneyUsageChart, PlanningActualChart } from './Charts';
import type { LedgerTab } from './TransactionsView';

interface DashboardViewProps {
  period: MonthPeriodData;
  summary: PeriodSummary;
  onUpdatePlan: (
    type: TransactionType,
    category: string,
    amount: number
  ) => void;
  onNavigateToTransactions: (tab?: LedgerTab) => void;
}

type BudgetTab = 'cashflow' | 'pengeluaran' | 'tabungan' | 'pemasukan';
type RankingTab = 'pengeluaran' | 'tagihan';

interface InlinePlanInputProps {
  value: number;
  onCommit: (val: number) => void;
}

function InlinePlanInput({ value, onCommit }: InlinePlanInputProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  if (editing) {
    return (
      <input
        type="text"
        inputMode="numeric"
        autoFocus
        value={draft}
        onChange={(e) => {
          const parsed = parseCurrencyString(e.target.value);
          setDraft(parsed > 0 ? formatInputThousands(parsed) : '');
        }}
        onBlur={() => {
          onCommit(parseCurrencyString(draft));
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            onCommit(parseCurrencyString(draft));
            setEditing(false);
          } else if (e.key === 'Escape') {
            setEditing(false);
          }
        }}
        className="w-24 text-right moneta-input px-2 py-0.5 text-xs tabular-nums"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(value > 0 ? formatInputThousands(value) : '');
        setEditing(true);
      }}
      title="Ketuk untuk ubah Rencana"
      className="text-right tabular-nums text-xs text-[var(--text-secondary)] hover:text-[var(--accent-emerald)] border-b border-dashed border-[var(--border-strong)] cursor-pointer transition-colors"
    >
      {value > 0 ? formatRupiah(value) : 'Rp0'}
    </button>
  );
}

export function DashboardView({
  summary,
  onUpdatePlan,
  onNavigateToTransactions,
}: DashboardViewProps) {
  const [budgetTab, setBudgetTab] = useState<BudgetTab>('cashflow');
  const [rankingTab, setRankingTab] = useState<RankingTab>('pengeluaran');

  const clampedBar = Math.min(100, Math.max(0, summary.sisaAnggaranPct));

  const renderCategoryRows = (
    type: TransactionType,
    items: CategorySummaryItem[],
    actualHeader: string,
    totalRencana: number,
    totalActual: number
  ) => (
    <div className="flex flex-col flex-1 justify-between">
      <div>
        <div className="grid grid-cols-12 bg-[var(--bg-subtle)]/60 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          <span className="col-span-5">Kategori</span>
          <span className="col-span-3 text-right">Rencana</span>
          <span className="col-span-4 text-right">{actualHeader}</span>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]/60 max-h-[250px] overflow-y-auto">
          {items.map((item) => (
            <div
              key={item.kategori}
              className="grid grid-cols-12 items-center px-4 py-2 text-xs hover:bg-[var(--bg-hover)] transition-colors"
            >
              <span className="col-span-5 truncate pr-2 font-medium text-[var(--text-primary)]">
                {item.kategori}
              </span>
              <div className="col-span-3 text-right">
                <InlinePlanInput
                  value={item.rencana}
                  onCommit={(val) => onUpdatePlan(type, item.kategori, val)}
                />
              </div>
              <span className="col-span-4 text-right tabular-nums font-semibold text-[var(--text-primary)]">
                {formatRupiah(item.aktual)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-12 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)]">
        <span className="col-span-5">Total</span>
        <span className="col-span-3 text-right tabular-nums text-[var(--text-secondary)]">
          {formatRupiah(totalRencana)}
        </span>
        <span className="col-span-4 text-right tabular-nums text-[var(--accent-emerald)]">
          {formatRupiah(totalActual)}
        </span>
      </div>
    </div>
  );

  const maxExpense = summary.peringkatPengeluaran[0]?.total || 1;
  const maxBill = summary.peringkatTagihan[0]?.total || 1;

  return (
    <div className="space-y-4">
      {/* Row 1: 3 Equal-Height Bento Cards (Hero + 2 Charts) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Card 1: Sisa Anggaran Hero */}
        <div className="lg:col-span-4 moneta-hero p-4 sm:p-5 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#D4AF6A]/10 pointer-events-none" />

          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.16em] font-semibold text-white/75">
                Sisa Anggaran
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums bg-[#D4AF6A]/20 text-[#F2D9A2] border border-[#D4AF6A]/40">
                {formatPercent(summary.sisaAnggaranPct)}
              </span>
            </div>

            <div
              className={`font-display text-3xl sm:text-[34px] font-bold tabular-nums mt-2 tracking-tight ${
                summary.sisaAnggaran < 0 ? 'text-[#FCA5A5]' : 'text-white'
              }`}
            >
              {formatRupiah(summary.sisaAnggaran)}
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <div className="space-y-1.5">
              <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4AF6A] rounded-full transition-all duration-500"
                  style={{ width: `${clampedBar}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-white/75 tabular-nums">
                <span>Masuk: {formatRupiah(summary.pemasukanActual)}</span>
                <span>Keluar: {formatRupiah(summary.totalOutflowActual)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateToTransactions('pengeluaran')}
              className="w-full inline-flex items-center justify-center gap-1.5 bg-[#D4AF6A] hover:bg-[#c59b5f] text-[#111A16] font-bold text-xs py-2 px-3 rounded-xl transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat Transaksi
            </button>
          </div>
        </div>

        {/* Card 2: Rencana & Aktual */}
        <div className="lg:col-span-4">
          <PlanningActualChart summary={summary} />
        </div>

        {/* Card 3: Penggunaan Uang Donut */}
        <div className="lg:col-span-4">
          <MoneyUsageChart summary={summary} />
        </div>
      </div>

      {/* Row 2: 2 Clean Tabbed Analytical Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Tabbed Cashflow & Rencana vs Aktual */}
        <div className="lg:col-span-7 moneta-card flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Ringkasan & Anggaran
              </h3>
              <p className="text-[10px] text-[var(--text-muted)]">
                {budgetTab === 'cashflow'
                  ? 'Perbandingan rencana dan aktual per pos utama'
                  : 'Ketuk kolom Rencana untuk ubah target kategori'}
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-1 rounded-xl overflow-x-auto">
              {(
                [
                  { id: 'cashflow', label: 'Cashflow' },
                  { id: 'pengeluaran', label: 'Pengeluaran' },
                  { id: 'tabungan', label: 'Tabungan' },
                  { id: 'pemasukan', label: 'Pemasukan' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setBudgetTab(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition ${
                    budgetTab === t.id
                      ? 'bg-[var(--accent-emerald)] text-white shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {budgetTab === 'cashflow' && (
            <div className="flex flex-col flex-1 justify-between">
              <div>
                <div className="grid grid-cols-12 bg-[var(--bg-subtle)]/60 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <span className="col-span-4">Pos</span>
                  <span className="col-span-4 text-right">Rencana</span>
                  <span className="col-span-4 text-right">Actual</span>
                </div>
                <div className="divide-y divide-[var(--border-subtle)]/60 text-xs">
                  {[
                    {
                      label: 'Pemasukan',
                      r: summary.pemasukanRencana,
                      a: summary.pemasukanActual,
                      dot: 'bg-[var(--accent-emerald)]',
                    },
                    {
                      label: 'Tabungan',
                      r: summary.tabunganRencana,
                      a: summary.tabunganActual,
                      dot: 'bg-[var(--accent-emerald)]',
                    },
                    {
                      label: 'Pengeluaran',
                      r: summary.pengeluaranRencana,
                      a: summary.pengeluaranActual,
                      dot: 'bg-[var(--accent-gold)]',
                    },
                    {
                      label: 'Tagihan',
                      r: summary.tagihanRencana,
                      a: summary.tagihanActual,
                      dot: 'bg-[var(--accent-slate)]',
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-12 items-center px-4 py-3 hover:bg-[var(--bg-hover)] transition-colors"
                    >
                      <span className="col-span-4 font-semibold flex items-center gap-2 text-[var(--text-primary)]">
                        <span className={`w-2 h-2 rounded-full ${row.dot}`} />
                        {row.label}
                      </span>
                      <span className="col-span-4 text-right tabular-nums text-[var(--text-secondary)]">
                        {formatRupiah(row.r)}
                      </span>
                      <span className="col-span-4 text-right tabular-nums font-bold text-[var(--text-primary)]">
                        {formatRupiah(row.a)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-12 bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] px-4 py-2.5 text-xs font-bold">
                <span className="col-span-4 text-[var(--text-primary)]">
                  Total Keluar
                </span>
                <span className="col-span-4 text-right tabular-nums text-[var(--text-secondary)]">
                  {formatRupiah(summary.totalOutflowRencana)}
                </span>
                <span className="col-span-4 text-right tabular-nums text-[var(--accent-emerald)]">
                  {formatRupiah(summary.totalOutflowActual)}
                </span>
              </div>
            </div>
          )}

          {budgetTab === 'pengeluaran' &&
            renderCategoryRows(
              'pengeluaran',
              summary.pengeluaranByCategory,
              'Aktual',
              summary.pengeluaranRencana,
              summary.pengeluaranActual
            )}

          {budgetTab === 'tabungan' &&
            renderCategoryRows(
              'tabungan',
              summary.tabunganByCategory,
              'Actual',
              summary.tabunganRencana,
              summary.tabunganActual
            )}

          {budgetTab === 'pemasukan' &&
            renderCategoryRows(
              'pemasukan',
              summary.pemasukanByCategory,
              'Aktual',
              summary.pemasukanRencana,
              summary.pemasukanActual
            )}
        </div>

        {/* Right: Tabbed Peringkat Terbesar */}
        <div className="lg:col-span-5 moneta-card flex flex-col justify-between">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Peringkat Terbesar
            </h3>

            <div className="flex items-center gap-1 bg-[var(--bg-subtle)] border border-[var(--border-subtle)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setRankingTab('pengeluaran')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  rankingTab === 'pengeluaran'
                    ? 'bg-[var(--accent-emerald)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setRankingTab('tagihan')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  rankingTab === 'tagihan'
                    ? 'bg-[var(--accent-emerald)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                Tagihan
              </button>
            </div>
          </div>

          <div className="p-4 space-y-2.5 text-xs flex-1 max-h-[260px] overflow-y-auto">
            {rankingTab === 'pengeluaran' ? (
              summary.peringkatPengeluaran.length === 0 ? (
                <div className="py-8 text-center text-[var(--text-muted)]">
                  Belum ada pengeluaran tercatat bulan ini.
                </div>
              ) : (
                summary.peringkatPengeluaran.map((item) => {
                  const pct = Math.min(100, (item.total / maxExpense) * 100);
                  return (
                    <div key={item.kategori} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                              item.rank === 1
                                ? 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]'
                                : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                            }`}
                          >
                            {item.rank}
                          </span>
                          <span className="font-medium text-[var(--text-primary)] truncate">
                            {item.kategori}
                          </span>
                        </div>
                        <span className="font-bold tabular-nums text-[var(--text-primary)]">
                          {formatRupiah(item.total)}
                        </span>
                      </div>
                      <div className="h-1 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent-gold)] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )
            ) : summary.peringkatTagihan.length === 0 ? (
              <div className="py-8 text-center text-[var(--text-muted)]">
                Belum ada tagihan tercatat bulan ini.
              </div>
            ) : (
              summary.peringkatTagihan.map((item) => {
                const pct = Math.min(100, (item.total / maxBill) * 100);
                return (
                  <div
                    key={`${item.rank}-${item.nama}`}
                    className="space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                            item.rank === 1
                              ? 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]'
                              : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          {item.rank}
                        </span>
                        <span className="font-medium text-[var(--text-primary)] truncate">
                          {item.nama}
                        </span>
                      </div>
                      <span className="font-bold tabular-nums text-[var(--text-primary)]">
                        {formatRupiah(item.total)}
                      </span>
                    </div>
                    <div className="h-1 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[var(--accent-slate)] rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="bg-[var(--bg-subtle)]/70 border-t border-[var(--border-subtle)] px-4 py-2.5 flex items-center justify-end">
            <button
              type="button"
              onClick={() => onNavigateToTransactions(rankingTab)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-emerald)] hover:underline"
            >
              Buka Daftar Transaksi
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
