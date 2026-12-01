import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CATEGORIES,
  createSampleGoal,
  createSampleJuly2026Period,
} from '../constants/defaults';
import { calculateGoalProgress, calculatePeriodSummary } from './calculations';

describe('Gio Planner Juli 2026 exact calculations', () => {
  it('matches all dashboard totals, percentages, rankings, and pie slices', () => {
    const period = createSampleJuly2026Period();
    const summary = calculatePeriodSummary(period, DEFAULT_CATEGORIES);

    // Top KPI strip & Cashflow Actual
    expect(summary.pemasukanActual).toBe(18600000);
    expect(summary.tabunganActual).toBe(8100000);
    expect(summary.pengeluaranActual).toBe(2755000);
    expect(summary.tagihanActual).toBe(1850000);

    // Cashflow Rencana
    expect(summary.pemasukanRencana).toBe(16700000);
    expect(summary.tabunganRencana).toBe(8200000);
    expect(summary.pengeluaranRencana).toBe(4000000);
    expect(summary.tagihanRencana).toBe(1850000);

    // Total Outflows (excludes Pemasukan)
    expect(summary.totalOutflowRencana).toBe(14050000);
    expect(summary.totalOutflowActual).toBe(12705000);

    // Sisa Anggaran & percentage
    expect(summary.sisaAnggaran).toBe(5895000);
    expect(summary.sisaAnggaranPct).toBeCloseTo(31.6935, 2);

    // Completion badges
    expect(summary.completionPct.tabungan).toBeCloseTo(98.7804, 2);
    expect(summary.completionPct.tagihan).toBeCloseTo(100.0, 2);
    expect(summary.completionPct.pengeluaran).toBeCloseTo(68.875, 2);

    // Peringkat Pengeluaran descending
    expect(summary.peringkatPengeluaran[0]).toEqual({
      rank: 1,
      kategori: 'Traveling',
      total: 1500000,
    });
    expect(summary.peringkatPengeluaran[1]).toEqual({
      rank: 2,
      kategori: 'Fashion',
      total: 500000,
    });
    expect(summary.peringkatPengeluaran[2]).toEqual({
      rank: 3,
      kategori: 'Top Up',
      total: 200000,
    });

    // Peringkat Tagihan descending
    expect(summary.peringkatTagihan.map((b) => b.nama)).toEqual([
      'Bayar Kos',
      'wifi',
      'Bayar sampah',
    ]);

    // Penggunaan Uang pie percentages: 63.8%, 21.7%, 14.6%
    expect(summary.penggunaanUang[0].percent).toBeCloseTo(63.754, 1);
    expect(summary.penggunaanUang[1].percent).toBeCloseTo(21.684, 1);
    expect(summary.penggunaanUang[2].percent).toBeCloseTo(14.561, 1);
  });

  it('recalculates Tagihan actual when a bill checkbox is unchecked', () => {
    const period = createSampleJuly2026Period();
    period.tagihan[2].checked = false; // uncheck wifi 300.000
    const summary = calculatePeriodSummary(period, DEFAULT_CATEGORIES);

    expect(summary.tagihanRencana).toBe(1850000);
    expect(summary.tagihanActual).toBe(1550000);
    expect(summary.sisaAnggaran).toBe(6195000);
  });
});

describe('Goal Tracker Laptop ROG exact cumulative progress', () => {
  it('computes running totals, remaining shortfall, and 100% completion', () => {
    const goal = createSampleGoal();
    const progress = calculateGoalProgress(goal);

    expect(progress.totalSaved).toBe(16000000);
    expect(progress.remaining).toBe(0);
    expect(progress.percent).toBeCloseTo(100.0, 2);
    expect(progress.rows[0].runningTotal).toBe(2700000);
    expect(progress.rows[0].kekurangan).toBe(13300000);
    expect(progress.rows[6].runningTotal).toBe(16000000);
    expect(progress.rows[6].kekurangan).toBe(0);
  });
});

