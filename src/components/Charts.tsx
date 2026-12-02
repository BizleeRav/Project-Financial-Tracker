import { useState } from 'react';
import type { PeriodSummary } from '../utils/calculations';
import { formatPercent, formatRupiah } from '../utils/format';

interface ChartsProps {
  summary: PeriodSummary;
}

export function PlanningActualChart({ summary }: ChartsProps) {
  const [hovered, setHovered] = useState<string | null>(null);

  const rows = [
    {
      label: 'Pemasukan',
      rencana: summary.pemasukanRencana,
      actual: summary.pemasukanActual,
      barColor: 'bg-[var(--accent-emerald)]',
    },
    {
      label: 'Tabungan',
      rencana: summary.tabunganRencana,
      actual: summary.tabunganActual,
      barColor: 'bg-[var(--accent-emerald)]',
    },
    {
      label: 'Pengeluaran',
      rencana: summary.pengeluaranRencana,
      actual: summary.pengeluaranActual,
      barColor: 'bg-[var(--accent-gold)]',
    },
    {
      label: 'Tagihan',
      rencana: summary.tagihanRencana,
      actual: summary.tagihanActual,
      barColor: 'bg-[var(--accent-slate)]',
    },
  ];

  const rawMax = Math.max(
    1,
    ...rows.flatMap((r) => [r.rencana, r.actual])
  );
  const step =
    rawMax <= 5000000
      ? 1000000
      : rawMax <= 15000000
        ? 5000000
        : 10000000;
  const maxAxis = Math.ceil(rawMax / step) * step;
  const ticks = [0, maxAxis * 0.333, maxAxis * 0.666, maxAxis].map(
    (v) => Math.round(v / 100000) * 100000
  );

  const formatShortRp = (v: number) => {
    if (v === 0) return 'Rp0';
    if (v >= 1000000) {
      const jt = v / 1000000;
      return `Rp${Number.isInteger(jt) ? jt : jt.toFixed(1).replace('.', ',')}jt`;
    }
    return `Rp${Math.round(v / 1000)}rb`;
  };

  return (
    <div className="moneta-card p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Perencanaan & Aktualisasi
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Garis emas menandai target rencana
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-gold)] inline-block" />
            Rencana
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-emerald)] inline-block" />
            Actual
          </span>
        </div>
      </div>

      <div className="space-y-3.5 my-auto">
        {rows.map((row) => {
          const rencanaPct = Math.min(100, (row.rencana / maxAxis) * 100);
          const actualPct = Math.min(100, (row.actual / maxAxis) * 100);
          const ratioPct =
            row.rencana > 0 ? (row.actual / row.rencana) * 100 : 0;
          const isActive = hovered === row.label;

          return (
            <div
              key={row.label}
              onClick={() => setHovered(isActive ? null : row.label)}
              onMouseEnter={() => setHovered(row.label)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {row.label}
                  </span>
                  {row.rencana > 0 && (
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] tabular-nums">
                      {formatPercent(ratioPct, 0)}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                  {formatRupiah(row.rencana)} /{' '}
                  <strong className="text-[var(--text-primary)]">
                    {formatRupiah(row.actual)}
                  </strong>
                </span>
              </div>

              {/* Capsule Track with Target Marker */}
              <div className="relative h-3.5 bg-[var(--bg-subtle)] rounded-full overflow-hidden">
                {row.rencana > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-[var(--accent-gold-soft)] rounded-full transition-all duration-500"
                    style={{ width: `${rencanaPct}%` }}
                  />
                )}
                <div
                  className={`relative h-full ${row.barColor} rounded-full transition-all duration-500`}
                  style={{ width: `${actualPct}%` }}
                />
                {row.rencana > 0 && (
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-[var(--accent-gold)] z-10"
                    style={{ left: `calc(${Math.min(99, rencanaPct)}%)` }}
                    title={`Target Rencana: ${formatRupiah(row.rencana)}`}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* X-Axis Scale */}
      <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] tabular-nums mt-4 pt-2.5 border-t border-[var(--border-subtle)]">
        {ticks.map((t, i) => (
          <span key={i}>{formatShortRp(t)}</span>
        ))}
      </div>
    </div>
  );
}

export function MoneyUsageChart({ summary }: ChartsProps) {
  const total = summary.totalOutflowActual;
  const slices = summary.penggunaanUang.map((slice) => ({
    ...slice,
    cssColor:
      slice.label === 'Tabungan'
        ? 'var(--accent-emerald)'
        : slice.label === 'Pengeluaran'
          ? 'var(--accent-gold)'
          : 'var(--accent-slate)',
  }));

  // Donut Ring SVG math
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 64;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  let accumulatedFraction = 0;

  return (
    <div className="moneta-card p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Penggunaan Uang
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Proporsi alokasi dana keluar
          </p>
        </div>
        <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] tabular-nums">
          {formatRupiah(total)}
        </span>
      </div>

      {total <= 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-28 h-28 rounded-full border-8 border-dashed border-[var(--border-strong)] flex items-center justify-center text-xs text-[var(--text-muted)]">
            Kosong
          </div>
          <p className="text-xs text-[var(--text-muted)] mt-3">
            Catat tabungan, pengeluaran, atau centang tagihan untuk melihat
            ringkasan.
          </p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-5 my-auto">
          <div className="relative w-40 h-40 shrink-0">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full h-full -rotate-90"
              role="img"
              aria-label="Grafik Donut Penggunaan Uang"
            >
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke="var(--bg-subtle)"
                strokeWidth={strokeWidth}
              />
              {slices.map((slice) => {
                if (slice.amount <= 0) return null;
                const fraction = slice.amount / total;
                const dash = fraction * circumference;
                const offset = -accumulatedFraction * circumference;
                accumulatedFraction += fraction;

                return (
                  <circle
                    key={slice.label}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={slice.cssColor}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${dash} ${circumference}`}
                    strokeDashoffset={offset}
                    strokeLinecap="butt"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[var(--text-muted)]">
                Total Keluar
              </span>
              <span className="text-xs font-bold text-[var(--text-primary)] tabular-nums mt-0.5 truncate max-w-full">
                {formatRupiah(total)}
              </span>
            </div>
          </div>

          <div className="w-full sm:w-auto flex-1 space-y-2">
            {slices.map((slice) => (
              <div
                key={slice.label}
                className="flex items-center justify-between gap-3 bg-[var(--bg-subtle)]/60 border border-[var(--border-subtle)] rounded-xl px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: slice.cssColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {slice.label}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                      {formatRupiah(slice.amount)}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-2 py-0.5 rounded-full tabular-nums">
                  {formatPercent(slice.percent, 1)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
