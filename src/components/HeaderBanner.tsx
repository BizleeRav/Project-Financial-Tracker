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
  onSelectPeriod: (month: number, year: number) => void;
}

export function HeaderBanner({
  month,
  year,
  summary,
  onShiftMonth,
  onSelectPeriod,
}: HeaderBannerProps) {
  const years = Array.from({ length: 9 }, (_, i) => 2024 + i);
  if (!years.includes(year)) {
    years.push(year);
    years.sort((a, b) => a - b);
  }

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
      {/* Left Month + Year Selector Card (with inline dropdowns) */}
      <div className="lg:col-span-4 moneta-card px-3.5 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          aria-label="Bulan sebelumnya"
          className="w-8 h-8 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-center active:scale-95 transition shrink-0"
        >
          <ChevronLeft className="w-4 h-4 text-[var(--text-primary)]" />
        </button>

        <div className="text-center min-w-0">
          <div className="text-[10px] uppercase tracking-[0.16em] font-semibold text-[var(--text-muted)]">
            Periode Aktif
          </div>
          <div className="flex items-baseline justify-center gap-1.5 mt-0.5">
            <select
              aria-label="Pilih Bulan"
              value={month}
              onChange={(e) => onSelectPeriod(Number(e.target.value), year)}
              className="bg-transparent font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] focus:outline-none cursor-pointer text-center"
            >
              {MONTH_NAMES.map((name, idx) => (
                <option
                  key={name}
                  value={idx + 1}
                  className="bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm font-sans"
                >
                  {name}
                </option>
              ))}
            </select>

            <select
              aria-label="Pilih Tahun"
              value={year}
              onChange={(e) => onSelectPeriod(month, Number(e.target.value))}
              className="bg-transparent text-base font-bold text-[var(--accent-gold)] tabular-nums focus:outline-none cursor-pointer"
            >
              {years.map((y) => (
                <option
                  key={y}
                  value={y}
                  className="bg-[var(--bg-surface)] text-[var(--text-primary)] text-sm"
                >
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          aria-label="Bulan berikutnya"
          className="w-8 h-8 rounded-full bg-[var(--bg-subtle)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] flex items-center justify-center active:scale-95 transition shrink-0"
        >
          <ChevronRight className="w-4 h-4 text-[var(--text-primary)]" />
        </button>
      </div>

      {/* Right 4 Distinct Compact KPI Cards */}
      <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="moneta-card px-3.5 py-2.5 flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {item.label}
                </span>
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${item.iconBg}`}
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
