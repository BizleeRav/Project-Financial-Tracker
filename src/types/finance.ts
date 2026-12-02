export type TransactionType = 'pemasukan' | 'tabungan' | 'pengeluaran';

export interface TransactionRow {
  id: string;
  tanggal: string; // YYYY-MM-DD
  nama: string;
  kategori: string;
  jumlah: number;
  keterangan: string;
}

export interface BillRow {
  id: string;
  checked: boolean;
  tanggal: string; // YYYY-MM-DD
  nama: string;
  jumlah: number;
  keterangan: string;
}

export interface CategoryConfig {
  pemasukan: string[];
  tabungan: string[];
  pengeluaran: string[];
}

export interface PeriodPlans {
  pemasukan: Record<string, number>;
  tabungan: Record<string, number>;
  pengeluaran: Record<string, number>;
  tagihanOverride?: number | null;
}

export interface MonthPeriodData {
  key: string; // YYYY-MM
  month: number; // 1-12
  year: number;
  plans: PeriodPlans;
  pemasukan: TransactionRow[];
  tabungan: TransactionRow[];
  pengeluaran: TransactionRow[];
  tagihan: BillRow[];
}

export interface GoalDeposit {
  id: string;
  tanggal: string; // YYYY-MM-DD
  jumlah: number;
}

export interface GoalItem {
  id: string;
  nama: string;
  target: number;
  imageDataUrl?: string;
  deposits: GoalDeposit[];
}

export interface DeviceProfile {
  deviceId: string;
  ownerName: string;
  createdAt: string;
  autoCheckUpdate: boolean;
  hasCompletedOnboarding: boolean;
  theme?: 'light' | 'dark';
}

export interface AppState {
  schemaVersion: 1;
  profile: DeviceProfile;
  categories: CategoryConfig;
  selectedMonth: number;
  selectedYear: number;
  periods: Record<string, MonthPeriodData>;
  goals: GoalItem[];
}

