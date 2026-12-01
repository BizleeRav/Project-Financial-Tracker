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
        className="w-24 text-right bg-white border border-[#316B4E] rounded px-1.5 py-0.5 text-xs tabular-nums focus:outline-none"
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
      className="text-right tabular-nums text-xs text-[#4A3F39] hover:text-[#316B4E] hover:underline decoration-dotted cursor-pointer"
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
    <div className="gio-card shadow-xs">
      <div className="gio-latte-header px-3 py-2 text-center text-xs tracking-wide">
        {title}
      </div>
      <div className="grid grid-cols-12 bg-[#FAF5F0] border-b border-[#E5D8CE] px-3 py-1.5 text-[11px] font-semibold text-[#6B5B52]">
        <span className="col-span-5">Kategori</span>
        <span className="col-span-3 text-right">Rencana</span>
        <span className="col-span-4 text-right">{actualHeader}</span>
      </div>
      <div className="divide-y divide-[#F0E6DE]">
        {items.map((item) => (
          <div
            key={item.kategori}
            className="grid grid-cols-12 items-center px-3 py-1.5 text-xs hover:bg-[#FAF5F0]"
          >
            <span className="col-span-5 truncate pr-1 font-medium text-[#1F1A17]">
              {item.kategori}
            </span>
            <div className="col-span-3 text-right">
              <InlinePlanInput
                value={item.rencana}
                onCommit={(val) => onUpdatePlan(type, item.kategori, val)}
              />
            </div>
            <span className="col-span-4 text-right tabular-nums font-medium text-[#1F1A17]">
              {formatRupiah(item.aktual)}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-12 bg-[#F3E6DD] border-t border-[#6E5D53] px-3 py-2 text-xs font-bold">
        <span className="col-span-5">Total</span>
        <span className="col-span-3 text-right tabular-nums">
          {formatRupiah(totalRencana)}
        </span>
        <span className="col-span-4 text-right tabular-nums">
          {formatRupiah(totalActual)}
        </span>
      </div>
    </div>
  );

  const renderPeriodeAnggaran = () => (
    <div className="gio-card shadow-xs">
      <div className="gio-latte-header px-3 py-2 text-center text-xs">
        Periode Anggaran
      </div>
      <div className="p-3 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#4A3F39] font-medium">Pilih Bulan</span>
          <select
            value={period.month}
            onChange={(e) =>
              onSelectPeriod(Number(e.target.value), period.year)
            }
            className="gio-pill px-3 py-1.5 text-xs font-semibold min-w-[130px] text-center focus:outline-none cursor-pointer"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#4A3F39] font-medium">Pilih tahun</span>
          <select
            value={period.year}
            onChange={(e) =>
              onSelectPeriod(period.month, Number(e.target.value))
            }
            className="gio-pill px-3 py-1.5 text-xs font-semibold min-w-[130px] text-center focus:outline-none cursor-pointer"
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

  const renderSisaAnggaran = () => (
    <div className="gio-blush-box px-4 py-5 text-center shadow-xs">
      <div className="text-xs font-medium text-[#4A3F39]">Sisa Anggaran</div>
      <div
        className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${
          summary.sisaAnggaran < 0 ? 'text-red-700' : 'text-[#1F1A17]'
        }`}
      >
        {formatRupiah(summary.sisaAnggaran)}
      </div>
      <div className="text-sm font-bold text-[#1F1A17] tabular-nums mt-1">
        {formatPercent(summary.sisaAnggaranPct)}
      </div>
    </div>
  );

  const renderCashflow = () => (
    <div className="gio-card shadow-xs">
      <div className="gio-latte-header px-3 py-2 text-center text-xs">
        Cashflow
      </div>
      <div className="grid grid-cols-12 bg-[#FAF5F0] border-b border-[#E5D8CE] px-3 py-1.5 text-[11px] font-semibold text-[#6B5B52]">
        <span className="col-span-4" />
        <span className="col-span-4 text-right">Rencana</span>
        <span className="col-span-4 text-right">Actual</span>
      </div>
      <div className="divide-y divide-[#F0E6DE] text-xs">
        {[
          {
            label: 'Pemasukan',
            r: summary.pemasukanRencana,
            a: summary.pemasukanActual,
          },
          {
            label: 'Tabungan',
            r: summary.tabunganRencana,
            a: summary.tabunganActual,
          },
          {
            label: 'Pengeluaran',
            r: summary.pengeluaranRencana,
            a: summary.pengeluaranActual,
          },
          {
            label: 'Tagihan',
            r: summary.tagihanRencana,
            a: summary.tagihanActual,
          },
        ].map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-12 items-center px-3 py-1.5"
          >
            <span className="col-span-4 font-medium">{row.label}</span>
            <span className="col-span-4 text-right tabular-nums text-[#4A3F39]">
              {formatRupiah(row.r)}
            </span>
            <span className="col-span-4 text-right tabular-nums font-semibold">
              {formatRupiah(row.a)}
            </span>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-12 bg-[#F3E6DD] border-t border-[#6E5D53] px-3 py-2 text-xs font-bold">
        <span className="col-span-4">Total</span>
        <span className="col-span-4 text-right tabular-nums">
          {formatRupiah(summary.totalOutflowRencana)}
        </span>
        <span className="col-span-4 text-right tabular-nums">
          {formatRupiah(summary.totalOutflowActual)}
        </span>
      </div>
    </div>
  );

  const renderRankings = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3">
      {/* Peringkat Pengeluaran */}
      <div className="gio-card shadow-xs">
        <div className="gio-latte-header px-3 py-2 text-center text-xs">
          Peringkat Pengeluaran
        </div>
        <div className="grid grid-cols-12 bg-[#FAF5F0] border-b border-[#E5D8CE] px-3 py-1.5 text-[11px] font-semibold text-[#6B5B52]">
          <span className="col-span-3 text-center">Peringkat</span>
          <span className="col-span-5">Kategori</span>
          <span className="col-span-4 text-right">Total</span>
        </div>
        <div className="divide-y divide-[#F0E6DE] text-xs">
          {summary.peringkatPengeluaran.length === 0 ? (
            <div className="py-4 text-center text-[#6B5B52]">
              Belum ada pengeluaran tercatat
            </div>
          ) : (
            summary.peringkatPengeluaran.map((item) => (
              <div
                key={item.kategori}
                className="grid grid-cols-12 items-center px-3 py-1.5"
              >
                <span className="col-span-3 text-center font-semibold text-[#6B5B52]">
                  {item.rank}
                </span>
                <span className="col-span-5 font-medium truncate">
                  {item.kategori}
                </span>
                <span className="col-span-4 text-right font-semibold tabular-nums">
                  {formatRupiah(item.total)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Peringkat Tagihan */}
      <div className="gio-card shadow-xs">
        <div className="gio-latte-header px-3 py-2 text-center text-xs">
          Peringkat Tagihan
        </div>
        <div className="grid grid-cols-12 bg-[#FAF5F0] border-b border-[#E5D8CE] px-3 py-1.5 text-[11px] font-semibold text-[#6B5B52]">
          <span className="col-span-3 text-center">Peringkat</span>
          <span className="col-span-5">Nama</span>
          <span className="col-span-4 text-right">Total</span>
        </div>
        <div className="divide-y divide-[#F0E6DE] text-xs">
          {summary.peringkatTagihan.length === 0 ? (
            <div className="py-4 text-center text-[#6B5B52]">
              Belum ada tagihan tercatat
            </div>
          ) : (
            summary.peringkatTagihan.map((item) => (
              <div
                key={`${item.rank}-${item.nama}`}
                className="grid grid-cols-12 items-center px-3 py-1.5"
              >
                <span className="col-span-3 text-center font-semibold text-[#6B5B52]">
                  {item.rank}
                </span>
                <span className="col-span-5 font-medium truncate">
                  {item.nama}
                </span>
                <span className="col-span-4 text-right font-semibold tabular-nums">
                  {formatRupiah(item.total)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Left Summary Sidebar (exact Gio Planner Column B-D) */}
      <div className="lg:col-span-4 space-y-3.5">
        {renderPeriodeAnggaran()}
        {renderSisaAnggaran()}
        {renderCashflow()}

        {/* Desktop shows all 3 Rencana vs Aktual tables stacked like the sheet */}
        <div className="hidden lg:block space-y-3.5">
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <PlanningActualChart summary={summary} />
          <MoneyUsageChart summary={summary} />
        </div>

        {/* Mobile Budget-by-Category Switcher */}
        <div className="lg:hidden space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#4A3F39] uppercase tracking-wider">
              Rencana vs Aktual (Ketuk Rp untuk ubah)
            </h3>
          </div>
          <div className="grid grid-cols-3 gap-1.5 bg-[#F3E6DD] border border-[#CBB8AC] p-1 rounded-xl">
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
                className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                  mobileBudgetTab === t.id
                    ? 'bg-[#316B4E] text-white'
                    : 'text-[#4A3F39]'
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

        {/* Desktop Embedded 2x2 Transaction Tables (exact Gio Planner overview) */}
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

