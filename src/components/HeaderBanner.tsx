import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  ReceiptText,
} from 'lucide-react';
import { MONTH_NAMES } from '../constants/defaults';
import type { PeriodSummary } from '../utils/calculations';
import { formatRupiah } from '../utils/format';

interface HeaderBannerProps {
  month: number;
  year: number;
  summary: PeriodSummary;
  onShiftMonth: (delta: number) => void;
}

export function HeaderBanner({
  month,
  year,
  summary,
  onShiftMonth,
}: HeaderBannerProps) {
  const monthLabel = MONTH_NAMES[month - 1] ?? 'Juli';

  const kpis = [
    {
      label: 'Pemasukan',
      value: summary.pemasukanActual,
      icon: ArrowDownLeft,
      iconBg: 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]',
    },
    {
      label: 'Pengeluaran',
      value: summary.pengeluaranActual,
      icon: ArrowUpRight,
      iconBg: 'bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]',
    },
    {
      label: 'Tagihan',
      value: summary.tagihanActual,
      icon: ReceiptText,
      iconBg: 'bg-[var(--bg-subtle)] text-[var(--accent-slate)]',
    },
    {
      label: 'Tabungan',
      value: summary.tabunganActual,
      icon: PiggyBank,
      iconBg: 'bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]',
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
      {/* Left Month + Year Selector Card */}
      <div className="lg:col-span-4 moneta-card px-4 py-3.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          aria-label="Bulan sebelumnya"
          className="w-9 h-9 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-center active:scale-95 transition"
        >
          <ChevronLeft className="w-4 h-4 text-[var(--text-primary)]" />
        </button>

        <div className="text-center select-none">
          <div className="text-[10px] uppercase tracking-[0.18em] font-semibold text-[var(--text-muted)]">
            Periode Aktif
          </div>
          <div className="flex items-baseline justify-center gap-2 mt-0.5">
            <span className="font-display text-2xl sm:text-[28px] font-bold text-[var(--text-primary)] leading-none">
              {monthLabel}
            </span>
            <span className="text-base sm:text-lg font-semibold text-[var(--accent-gold)] tabular-nums">
              {year}
            </span>
          </div>
          <div className="w-10 h-0.5 bg-[var(--accent-gold)]/70 rounded-full mx-auto mt-1.5" />
        </div>

        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          aria-label="Bulan berikutnya"
          className="w-9 h-9 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-center active:scale-95 transition"
        >
          <ChevronRight className="w-4 h-4 text-[var(--text-primary)]" />
        </button>
      </div>

      {/* Right 4 Distinct Elevated KPI Cards */}
      <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="moneta-card px-3.5 py-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {item.label}
                </span>
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums truncate">
                {formatRupiah(item.value)}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
