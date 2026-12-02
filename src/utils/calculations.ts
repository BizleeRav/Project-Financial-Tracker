import type {
  BillRow,
  CategoryConfig,
  GoalDeposit,
  GoalItem,
  MonthPeriodData,
  TransactionRow,
} from '../types/finance';

export interface CategorySummaryItem {
  kategori: string;
  rencana: number;
  aktual: number;
}

export interface ExpenseRankItem {
  rank: number;
  kategori: string;
  total: number;
}

export interface BillRankItem {
  rank: number;
  nama: string;
  total: number;
  checked: boolean;
}

export interface UsageSlice {
  label: 'Tabungan' | 'Pengeluaran' | 'Tagihan';
  amount: number;
  percent: number;
  color: string;
}

export interface PeriodSummary {
  pemasukanRencana: number;
  pemasukanActual: number;
  tabunganRencana: number;
  tabunganActual: number;
  pengeluaranRencana: number;
  pengeluaranActual: number;
  tagihanRencana: number;
  tagihanActual: number;
  totalOutflowRencana: number;
  totalOutflowActual: number;
  sisaAnggaran: number;
  sisaAnggaranPct: number;
  completionPct: {
    pemasukan: number;
    tabungan: number;
    pengeluaran: number;
    tagihan: number;
  };
  pemasukanByCategory: CategorySummaryItem[];
  tabunganByCategory: CategorySummaryItem[];
  pengeluaranByCategory: CategorySummaryItem[];
  peringkatPengeluaran: ExpenseRankItem[];
  peringkatTagihan: BillRankItem[];
  penggunaanUang: UsageSlice[];
}

export interface GoalDepositRowComputed extends GoalDeposit {
  runningTotal: number;
  kekurangan: number;
}

export interface GoalProgress {
  totalSaved: number;
  remaining: number;
  percent: number;
  rows: GoalDepositRowComputed[];
}

function normalizeKey(value: string): string {
  return value.trim().toLowerCase();
}

function buildCategoryBreakdown(
  configuredCategories: string[],
  plans: Record<string, number>,
  rows: TransactionRow[]
): { items: CategorySummaryItem[]; totalRencana: number; totalActual: number } {
  // Canonical map: normalized -> display label
  const displayNames = new Map<string, string>();
  const orderedKeys: string[] = [];

  for (const cat of configuredCategories) {
    const key = normalizeKey(cat);
    if (!key) continue;
    if (!displayNames.has(key)) {
      displayNames.set(key, cat.trim());
      orderedKeys.push(key);
    }
  }

  for (const planCat of Object.keys(plans)) {
    const key = normalizeKey(planCat);
    if (!key) continue;
    if (!displayNames.has(key)) {
      displayNames.set(key, planCat.trim());
      orderedKeys.push(key);
    }
  }

  const actualMap = new Map<string, number>();
  for (const row of rows) {
    const key = normalizeKey(row.kategori || 'Lainnya');
    if (!displayNames.has(key)) {
      displayNames.set(key, (row.kategori || 'Lainnya').trim());
      orderedKeys.push(key);
    }
    actualMap.set(key, (actualMap.get(key) ?? 0) + (row.jumlah || 0));
  }

  const planMap = new Map<string, number>();
  for (const [planCat, amount] of Object.entries(plans)) {
    const key = normalizeKey(planCat);
    if (!key) continue;
    planMap.set(key, (planMap.get(key) ?? 0) + (amount || 0));
  }

  let totalRencana = 0;
  let totalActual = 0;

  const items: CategorySummaryItem[] = orderedKeys.map((key) => {
    const rencana = planMap.get(key) ?? 0;
    const aktual = actualMap.get(key) ?? 0;
    totalRencana += rencana;
    totalActual += aktual;
    return {
      kategori: displayNames.get(key) ?? key,
      rencana,
      aktual,
    };
  });

  return { items, totalRencana, totalActual };
}

function sumBills(rows: BillRow[], checkedOnly: boolean): number {
  return rows.reduce((sum, row) => {
    if (checkedOnly && !row.checked) return sum;
    return sum + (row.jumlah || 0);
  }, 0);
}

export function calculatePeriodSummary(
  period: MonthPeriodData,
  categories: CategoryConfig
): PeriodSummary {
  const pemasukan = buildCategoryBreakdown(
    categories.pemasukan,
    period.plans.pemasukan,
    period.pemasukan
  );
  const tabungan = buildCategoryBreakdown(
    categories.tabungan,
    period.plans.tabungan,
    period.tabungan
  );
  const pengeluaran = buildCategoryBreakdown(
    categories.pengeluaran,
    period.plans.pengeluaran,
    period.pengeluaran
  );

  const tagihanActual = sumBills(period.tagihan, true);
  const tagihanAllSum = sumBills(period.tagihan, false);
  const tagihanRencana =
    period.plans.tagihanOverride !== null &&
    period.plans.tagihanOverride !== undefined
      ? period.plans.tagihanOverride
      : tagihanAllSum;

  // Cashflow Total is Total Outflows = Tabungan + Pengeluaran + Tagihan
  const totalOutflowRencana =
    tabungan.totalRencana + pengeluaran.totalRencana + tagihanRencana;
  const totalOutflowActual =
    tabungan.totalActual + pengeluaran.totalActual + tagihanActual;

  const sisaAnggaran = pemasukan.totalActual - totalOutflowActual;
  const sisaAnggaranPct =
    pemasukan.totalActual > 0 ? (sisaAnggaran / pemasukan.totalActual) * 100 : 0;

  const safePct = (actual: number, rencana: number): number =>
    rencana > 0 ? (actual / rencana) * 100 : 0;

  const peringkatPengeluaran: ExpenseRankItem[] = pengeluaran.items
    .filter((item) => item.aktual > 0)
    .sort((a, b) => b.aktual - a.aktual)
    .map((item, idx) => ({
      rank: idx + 1,
      kategori: item.kategori,
      total: item.aktual,
    }));

  const peringkatTagihan: BillRankItem[] = [...period.tagihan]
    .filter((bill) => bill.jumlah > 0)
    .sort((a, b) => b.jumlah - a.jumlah)
    .map((bill, idx) => ({
      rank: idx + 1,
      nama: bill.nama,
      total: bill.jumlah,
      checked: bill.checked,
    }));

  const penggunaanUang: UsageSlice[] = [
    {
      label: 'Tabungan',
      amount: tabungan.totalActual,
      percent:
        totalOutflowActual > 0
          ? (tabungan.totalActual / totalOutflowActual) * 100
          : 0,
      color: '#134E3A',
    },
    {
      label: 'Pengeluaran',
      amount: pengeluaran.totalActual,
      percent:
        totalOutflowActual > 0
          ? (pengeluaran.totalActual / totalOutflowActual) * 100
          : 0,
      color: '#C59B5F',
    },
    {
      label: 'Tagihan',
      amount: tagihanActual,
      percent:
        totalOutflowActual > 0 ? (tagihanActual / totalOutflowActual) * 100 : 0,
      color: '#5E8B7E',
    },
  ];

  return {
    pemasukanRencana: pemasukan.totalRencana,
    pemasukanActual: pemasukan.totalActual,
    tabunganRencana: tabungan.totalRencana,
    tabunganActual: tabungan.totalActual,
    pengeluaranRencana: pengeluaran.totalRencana,
    pengeluaranActual: pengeluaran.totalActual,
    tagihanRencana,
    tagihanActual,
    totalOutflowRencana,
    totalOutflowActual,
    sisaAnggaran,
    sisaAnggaranPct,
    completionPct: {
      pemasukan: safePct(pemasukan.totalActual, pemasukan.totalRencana),
      tabungan: safePct(tabungan.totalActual, tabungan.totalRencana),
      pengeluaran: safePct(pengeluaran.totalActual, pengeluaran.totalRencana),
      tagihan: safePct(tagihanActual, tagihanRencana),
    },
    pemasukanByCategory: pemasukan.items,
    tabunganByCategory: tabungan.items,
    pengeluaranByCategory: pengeluaran.items,
    peringkatPengeluaran,
    peringkatTagihan,
    penggunaanUang,
  };
}

export function calculateGoalProgress(goal: GoalItem): GoalProgress {
  const sorted = [...goal.deposits].sort((a, b) =>
    a.tanggal.localeCompare(b.tanggal)
  );
  let running = 0;
  const rows: GoalDepositRowComputed[] = sorted.map((dep) => {
    running += dep.jumlah || 0;
    return {
      ...dep,
      runningTotal: running,
      kekurangan: Math.max(0, goal.target - running),
    };
  });

  const percent = goal.target > 0 ? (running / goal.target) * 100 : 0;

  return {
    totalSaved: running,
    remaining: Math.max(0, goal.target - running),
    percent,
    rows,
  };
}

