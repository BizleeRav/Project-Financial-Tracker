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
    },
    {
      label: 'Tabungan',
      rencana: summary.tabunganRencana,
      actual: summary.tabunganActual,
    },
    {
      label: 'Pengeluaran',
      rencana: summary.pengeluaranRencana,
      actual: summary.pengeluaranActual,
    },
    {
      label: 'Tagihan',
      rencana: summary.tagihanRencana,
      actual: summary.tagihanActual,
    },
  ];

  const rawMax = Math.max(
    1,
    ...rows.flatMap((r) => [r.rencana, r.actual])
  );
  // Nice rounded upper bound
  const step =
    rawMax <= 5000000
      ? 1000000
      : rawMax <= 15000000
        ? 5000000
        : 10000000;
  const maxAxis = Math.ceil(rawMax / step) * step;
  const ticks = [0, maxAxis * 0.333, maxAxis * 0.666, maxAxis].map((v) =>
    Math.round(v / 100000) * 100000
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
    <div className="bg-[#FAF5F0] border border-[#CBB8AC] rounded-xl p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-bold text-[#1F1A17]">
          Perencanaan dan Aktualisasi
        </h3>
        <div className="flex items-center gap-3 text-[11px] font-medium text-[#4A3F39]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#DBC4B4] border border-[#BFA08E] inline-block" />
            Rencana
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#BFA08E] border border-[#8E7160] inline-block" />
            Actual
          </span>
        </div>
      </div>

      <div className="space-y-3 my-auto">
        {rows.map((row) => {
          const rencanaPct = Math.min(100, (row.rencana / maxAxis) * 100);
          const actualPct = Math.min(100, (row.actual / maxAxis) * 100);
          const isActive = hovered === row.label;

          return (
            <div
              key={row.label}
              onClick={() =>
                setHovered(isActive ? null : row.label)
              }
              onMouseEnter={() => setHovered(row.label)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-[#1F1A17] w-24 shrink-0">
                  {row.label}
                </span>
                <span className="text-[11px] text-[#6B5B52] tabular-nums truncate">
                  {formatRupiah(row.rencana)} /{' '}
                  <strong className="text-[#1F1A17]">
                    {formatRupiah(row.actual)}
                  </strong>
                </span>
              </div>

              {/* Dual-layer sleek horizontal bars inspired by Gio Planner */}
              <div className="relative h-6 bg-[#EFE7E0] rounded-md overflow-hidden border border-[#DECFC4]">
                <div
                  className="absolute top-0.5 left-0 h-2.5 bg-[#DBC4B4] rounded-r-sm transition-all duration-500"
                  style={{ width: `${rencanaPct}%` }}
                  title={`Rencana: ${formatRupiah(row.rencana)}`}
                />
                <div
                  className="absolute bottom-0.5 left-0 h-2.5 bg-[#BFA08E] rounded-r-sm shadow-2xs transition-all duration-500"
                  style={{ width: `${actualPct}%` }}
                  title={`Actual: ${formatRupiah(row.actual)}`}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* X-Axis Scale */}
      <div className="flex items-center justify-between text-[10px] text-[#6B5B52] tabular-nums mt-3 pt-2 border-t border-[#E6D9CF]">
        {ticks.map((t, i) => (
          <span key={i}>{formatShortRp(t)}</span>
        ))}
      </div>
    </div>
  );
}

export function MoneyUsageChart({ summary }: ChartsProps) {
  const total = summary.totalOutflowActual;
  const slices = summary.penggunaanUang;

  // Build SVG arc segments for pie/donut
  const radius = 64;
  const cx = 90;
  const cy = 90;

  let cumulativeAngle = -90; // start top 12 o'clock

  const polarToCartesian = (angleDeg: number, r = radius) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describePieSlice = (startAngle: number, endAngle: number) => {
    const diff = endAngle - startAngle;
    if (diff >= 359.99) {
      return `M ${cx} ${cy - radius} A ${radius} ${radius} 0 1 1 ${cx - 0.01} ${cy - radius} Z`;
    }
    const start = polarToCartesian(startAngle);
    const end = polarToCartesian(endAngle);
    const largeArc = diff > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
  };

  return (
    <div className="bg-[#FAF5F0] border border-[#CBB8AC] rounded-xl p-4 shadow-xs flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-bold text-[#1F1A17]">Penggunaan Uang</h3>
        <span className="text-[11px] font-medium text-[#6B5B52] tabular-nums">
          Total: {formatRupiah(total)}
        </span>
      </div>

      {total <= 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <div className="w-28 h-28 rounded-full bg-[#EFE7E0] border border-dashed border-[#CBB8AC] flex items-center justify-center text-xs text-[#6B5B52]">
            Belum ada data
          </div>
          <p className="text-xs text-[#6B5B52] mt-3">
            Catat tabungan, pengeluaran, atau centang tagihan untuk melihat
            grafik.
          </p>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 my-auto">
          <svg
            viewBox="0 0 180 180"
            className="w-40 h-40 shrink-0 drop-shadow-xs"
            role="img"
            aria-label="Grafik Penggunaan Uang"
          >
            {/* Subtle 3D bottom base shadow matching Gio Planner 3D pie */}
            <ellipse
              cx={cx}
              cy={cy + 7}
              rx={radius}
              ry={radius - 2}
              fill="#9E8272"
              opacity="0.35"
            />
            {slices.map((slice) => {
              if (slice.amount <= 0) return null;
              const angle = (slice.amount / total) * 360;
              const startAngle = cumulativeAngle;
              const endAngle = cumulativeAngle + angle;
              cumulativeAngle = endAngle;

              return (
                <path
                  key={slice.label}
                  d={describePieSlice(startAngle, endAngle)}
                  fill={slice.color}
                  stroke="#FAF5F0"
                  strokeWidth="1.5"
                />
              );
            })}
          </svg>

          <div className="w-full sm:w-auto flex-1 space-y-2.5">
            {slices.map((slice) => (
              <div
                key={slice.label}
                className="flex items-center justify-between gap-3 bg-white/80 border border-[#E6D9CF] rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-3.5 h-3.5 rounded-xs shrink-0 border border-[#8C7B70]/40"
                    style={{ backgroundColor: slice.color }}
                  />
                  <div>
                    <div className="text-xs font-semibold text-[#1F1A17]">
                      {slice.label}
                    </div>
                    <div className="text-[11px] text-[#6B5B52] tabular-nums">
                      {formatRupiah(slice.amount)}
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#1F1A17] tabular-nums">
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

