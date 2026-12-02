import { useState } from 'react';
import { MONTH_NAMES } from '../constants/defaults';
import type {
  BillRow,
  CategoryConfig,
  MonthPeriodData,
  TransactionRow,
  TransactionType,
} from '../types/finance';
import type { CategorySummaryItem, PeriodSummary } from '../utils/calculations';
import {
  formatInputThousands,
  formatPercent,
  formatRupiah,
  parseCurrencyString,
} from '../utils/format';
import { MoneyUsageChart, PlanningActualChart } from './Charts';
import { type LedgerTab, TransactionsView } from './TransactionsView';

interface DashboardViewProps {
  period: MonthPeriodData;
  categories: CategoryConfig;
  summary: PeriodSummary;
  onSelectPeriod: (month: number, year: number) => void;
  onUpdatePlan: (
    type: TransactionType,
    category: string,
    amount: number
  ) => void;
  onUpsertTransaction: (type: TransactionType, row: TransactionRow) => void;
  onDeleteTransaction: (type: TransactionType, id: string) => void;
  onUpsertBill: (row: BillRow) => void;
  onToggleBill: (id: string) => void;
  onDeleteBill: (id: string) => void;
}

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
  period,
  categories,
  summary,
  onSelectPeriod,
  onUpdatePlan,
  onUpsertTransaction,
  onDeleteTransaction,
  onUpsertBill,
  onToggleBill,
  onDeleteBill,
}: DashboardViewProps) {
  const [mobileBudgetTab, setMobileBudgetTab] =
    useState<TransactionType>('pengeluaran');
  const [embeddedLedgerTab, setEmbeddedLedgerTab] =
    useState<LedgerTab>('pengeluaran');

  const years = Array.from({ length: 7 }, (_, i) => 2024 + i);
  if (!years.includes(period.year)) {
    years.push(period.year);
    years.sort((a, b) => a - b);
  }

  const renderCategoryBudgetCard = (
    title: string,
    type: TransactionType,
    actualHeader: string,
    items: CategorySummaryItem[],
    totalRencana: number,
    totalActual: number
  ) => (
    <div className="moneta-card">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
          {title}
        </h3>
        <span className="text-[10px] font-medium text-[var(--text-muted)]">
          Ketuk Rencana untuk edit
        </span>
      </div>
      <div className="grid grid-cols-12 bg-[var(--bg-subtle)]/60 px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
        <span className="col-span-5">Kategori</span>
        <span className="col-span-3 text-right">Rencana</span>
        <span className="col-span-4 text-right">{actualHeader}</span>
      </div>
      <div className="divide-y divide-[var(--border-subtle)]/60">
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

  const renderPeriodeAnggaran = () => (
    <div className="moneta-card p-4 space-y-3">
      <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
        Periode Anggaran
      </div>
      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Bulan
          </label>
          <select
            value={period.month}
            onChange={(e) =>
              onSelectPeriod(Number(e.target.value), period.year)
            }
            className="w-full moneta-input px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Tahun
          </label>
          <select
            value={period.year}
            onChange={(e) =>
              onSelectPeriod(period.month, Number(e.target.value))
            }
            className="w-full moneta-input px-3 py-2 text-xs font-semibold cursor-pointer"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );

  const renderSisaAnggaran = () => {
    const clampedBar = Math.min(100, Math.max(0, summary.sisaAnggaranPct));
    return (
      <div className="moneta-hero p-5 relative overflow-hidden">
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-[#D4AF6A]/10 pointer-events-none" />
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

        <div className="mt-4 space-y-1.5">
          <div className="h-1.5 w-full bg-white/15 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D4AF6A] rounded-full transition-all duration-500"
              style={{ width: `${clampedBar}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/70 tabular-nums">
            <span>Masuk: {formatRupiah(summary.pemasukanActual)}</span>
            <span>Keluar: {formatRupiah(summary.totalOutflowActual)}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderCashflow = () => (
    <div className="moneta-card">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Cashflow
        </h3>
        <span className="text-[10px] font-medium text-[var(--text-muted)]">
          Rencana vs Aktual
        </span>
      </div>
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
            className="grid grid-cols-12 items-center px-4 py-2.5"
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
  );

  const renderRankings = () => {
    const maxExpense = summary.peringkatPengeluaran[0]?.total || 1;
    const maxBill = summary.peringkatTagihan[0]?.total || 1;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3.5">
        {/* Peringkat Pengeluaran */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Peringkat Pengeluaran
            </h3>
            <span className="text-[10px] font-semibold text-[var(--text-muted)]">
              Terbesar
            </span>
          </div>
          <div className="p-3.5 space-y-2.5 text-xs">
            {summary.peringkatPengeluaran.length === 0 ? (
              <div className="py-4 text-center text-[var(--text-muted)]">
                Belum ada pengeluaran tercatat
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
            )}
          </div>
        </div>

        {/* Peringkat Tagihan */}
        <div className="moneta-card">
          <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Peringkat Tagihan
            </h3>
            <span className="text-[10px] font-semibold text-[var(--text-muted)]">
              Terbesar
            </span>
          </div>
          <div className="p-3.5 space-y-2.5 text-xs">
            {summary.peringkatTagihan.length === 0 ? (
              <div className="py-4 text-center text-[var(--text-muted)]">
                Belum ada tagihan tercatat
              </div>
            ) : (
              summary.peringkatTagihan.map((item) => {
                const pct = Math.min(100, (item.total / maxBill) * 100);
                return (
                  <div key={`${item.rank}-${item.nama}`} className="space-y-1">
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
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Summary Column */}
      <div className="lg:col-span-4 space-y-4">
        {renderSisaAnggaran()}
        {renderPeriodeAnggaran()}
        {renderCashflow()}

        <div className="hidden lg:block space-y-4">
          {renderCategoryBudgetCard(
            'Pemasukan',
            'pemasukan',
            'Aktual',
            summary.pemasukanByCategory,
            summary.pemasukanRencana,
            summary.pemasukanActual
          )}
          {renderCategoryBudgetCard(
            'Tabungan',
            'tabungan',
            'Actual',
            summary.tabunganByCategory,
            summary.tabunganRencana,
            summary.tabunganActual
          )}
          {renderCategoryBudgetCard(
            'Pengeluaran',
            'pengeluaran',
            'Aktual',
            summary.pengeluaranByCategory,
            summary.pengeluaranRencana,
            summary.pengeluaranActual
          )}
          {renderRankings()}
        </div>
      </div>

      {/* Right Main Area: Charts + Tables */}
      <div className="lg:col-span-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PlanningActualChart summary={summary} />
          <MoneyUsageChart summary={summary} />
        </div>

        {/* Mobile Budget-by-Category Switcher */}
        <div className="lg:hidden space-y-3">
          <div className="grid grid-cols-3 gap-1.5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1 rounded-xl">
            {(
              [
                { id: 'pengeluaran', label: 'Pengeluaran' },
                { id: 'tabungan', label: 'Tabungan' },
                { id: 'pemasukan', label: 'Pemasukan' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMobileBudgetTab(t.id)}
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  mobileBudgetTab === t.id
                    ? 'bg-[var(--accent-emerald)] text-white shadow-xs'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {mobileBudgetTab === 'pemasukan' &&
            renderCategoryBudgetCard(
              'Pemasukan',
              'pemasukan',
              'Aktual',
              summary.pemasukanByCategory,
              summary.pemasukanRencana,
              summary.pemasukanActual
            )}
          {mobileBudgetTab === 'tabungan' &&
            renderCategoryBudgetCard(
              'Tabungan',
              'tabungan',
              'Actual',
              summary.tabunganByCategory,
              summary.tabunganRencana,
              summary.tabunganActual
            )}
          {mobileBudgetTab === 'pengeluaran' &&
            renderCategoryBudgetCard(
              'Pengeluaran',
              'pengeluaran',
              'Aktual',
              summary.pengeluaranByCategory,
              summary.pengeluaranRencana,
              summary.pengeluaranActual
            )}
        </div>

        {/* Mobile Rankings */}
        <div className="lg:hidden">{renderRankings()}</div>

        {/* Desktop Embedded 2x2 Transaction Tables */}
        <div className="hidden lg:block">
          <TransactionsView
            period={period}
            categories={categories}
            summary={summary}
            activeSubTab={embeddedLedgerTab}
            onChangeSubTab={setEmbeddedLedgerTab}
            onUpsertTransaction={onUpsertTransaction}
            onDeleteTransaction={onDeleteTransaction}
            onUpsertBill={onUpsertBill}
            onToggleBill={onToggleBill}
            onDeleteBill={onDeleteBill}
            embeddedMode
          />
        </div>
      </div>
    </div>
  );
}
