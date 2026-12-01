import { ChevronLeft, ChevronRight } from 'lucide-react';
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
    { label: 'Pemasukan', value: summary.pemasukanActual },
    { label: 'Pengeluaran', value: summary.pengeluaranActual },
    { label: 'Tagihan', value: summary.tagihanActual },
    { label: 'Tabungan', value: summary.tabunganActual },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      {/* Left Month + Year Banner */}
      <div className="lg:col-span-4 bg-[#D7BBA8] border border-[#6E5D53] rounded-xl px-4 py-3 flex items-center justify-between shadow-xs">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          aria-label="Bulan sebelumnya"
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 active:scale-95 transition"
        >
          <ChevronLeft className="w-4 h-4 text-[#1F1A17]" />
        </button>

        <div className="flex items-baseline gap-4 select-none">
          <span className="font-script text-3xl sm:text-4xl font-bold text-[#1F1A17] leading-none">
            {monthLabel}
          </span>
          <span className="text-xl sm:text-2xl font-bold italic text-[#1F1A17] tracking-wide">
            {year}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          aria-label="Bulan berikutnya"
          className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 active:scale-95 transition"
        >
          <ChevronRight className="w-4 h-4 text-[#1F1A17]" />
        </button>
      </div>

      {/* Right 4 KPI Strip */}
      <div className="lg:col-span-8 bg-[#F3E6DD] border border-[#6E5D53] rounded-xl px-3 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 shadow-xs">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="flex flex-col items-center justify-center text-center py-1 px-2 rounded-lg bg-white/45 sm:bg-transparent"
          >
            <span className="text-[11px] sm:text-xs font-medium text-[#4A3F39]">
              {item.label}
            </span>
            <span className="text-sm sm:text-base font-bold text-[#1F1A17] tabular-nums mt-0.5 truncate max-w-full">
              {formatRupiah(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

