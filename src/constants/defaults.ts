import type {
  AppState,
  CategoryConfig,
  DeviceProfile,
  GoalItem,
  MonthPeriodData,
} from '../types/finance';

export const APP_VERSION = '1.0.3';
export const GITHUB_OWNER = 'BizleeRav';
export const GITHUB_REPO = 'Project-Financial-Tracker';

export const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

export const DEFAULT_CATEGORIES: CategoryConfig = {
  pemasukan: [
    'Jualan',
    'Gaji',
    'Saham',
    'Bonus',
    'Gaji Sampingan',
    'Project Freelance',
  ],
  tabungan: ['Saham', 'Crypto', 'Reksa Dana', 'Obligasi', 'Emas', 'Bisnis'],
  pengeluaran: [
    'Makan',
    'Belanja',
    'Hiburan',
    'Hutang',
    'Jajan',
    'Top Up',
    'Transport',
    'Traveling',
    'Fashion',
    'Transfer Orang Tua',
    'Biaya Pendidikan Anak',
  ],
};

export function getPeriodKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

export function createEmptyPeriod(year: number, month: number): MonthPeriodData {
  return {
    key: getPeriodKey(year, month),
    month,
    year,
    plans: {
      pemasukan: {},
      tabungan: {},
      pengeluaran: {},
      tagihanOverride: null,
    },
    pemasukan: [],
    tabungan: [],
    pengeluaran: [],
    tagihan: [],
  };
}

export function createSampleJuly2026Period(): MonthPeriodData {
  return {
    key: '2026-07',
    month: 7,
    year: 2026,
    plans: {
      pemasukan: {
        Jualan: 11500000,
        Gaji: 4000000,
        Saham: 500000,
        Bonus: 200000,
        'Gaji Sampingan': 500000,
        'Project Freelance': 0,
      },
      tabungan: {
        Saham: 5000000,
        Crypto: 200000,
        'Reksa Dana': 2000000,
        Obligasi: 1000000,
        Emas: 0,
        Bisnis: 0,
      },
      pengeluaran: {
        Makan: 500000,
        Belanja: 300000,
        Hiburan: 300000,
        Hutang: 200000,
        Jajan: 300000,
        'Top Up': 250000,
        Transport: 300000,
        Traveling: 1200000,
        Fashion: 650000,
        'Transfer Orang Tua': 0,
        'Biaya Pendidikan Anak': 0,
      },
      tagihanOverride: null,
    },
    // Total Pemasukan Actual = Rp18.600.000
    // Jualan 13.800.000, Gaji 2.000.000, Saham 1.700.000, Bonus 0, Gaji Sampingan 400.000, Project Freelance 700.000
    pemasukan: [
      {
        id: 'inc-1',
        tanggal: '2026-07-04',
        nama: 'Produk Digital',
        kategori: 'Jualan',
        jumlah: 4000000,
        keterangan: '',
      },
      {
        id: 'inc-2',
        tanggal: '2026-07-04',
        nama: 'Gaji Juli',
        kategori: 'Gaji',
        jumlah: 2000000,
        keterangan: '',
      },
      {
        id: 'inc-3',
        tanggal: '2026-07-05',
        nama: 'Produk Digital',
        kategori: 'Jualan',
        jumlah: 3000000,
        keterangan: '',
      },
      {
        id: 'inc-4',
        tanggal: '2026-07-05',
        nama: 'Produk Digital',
        kategori: 'Jualan',
        jumlah: 2000000,
        keterangan: '',
      },
      {
        id: 'inc-5',
        tanggal: '2026-07-12',
        nama: 'Dividen BRI',
        kategori: 'Saham',
        jumlah: 500000,
        keterangan: '',
      },
      {
        id: 'inc-6',
        tanggal: '2026-07-12',
        nama: 'Freelance foto',
        kategori: 'Gaji Sampingan',
        jumlah: 400000,
        keterangan: '',
      },
      {
        id: 'inc-7',
        tanggal: '2026-07-14',
        nama: 'Design Website',
        kategori: 'Project Freelance',
        jumlah: 700000,
        keterangan: '',
      },
      {
        id: 'inc-8',
        tanggal: '2026-07-15',
        nama: 'Jualan online',
        kategori: 'Jualan',
        jumlah: 2500000,
        keterangan: '',
      },
      {
        id: 'inc-9',
        tanggal: '2026-07-16',
        nama: 'Jualan online',
        kategori: 'Jualan',
        jumlah: 2300000,
        keterangan: '',
      },
      {
        id: 'inc-10',
        tanggal: '2026-07-18',
        nama: 'Dividen ARTO',
        kategori: 'Saham',
        jumlah: 1200000,
        keterangan: '',
      },
    ],
    // Total Tabungan Actual = Rp8.100.000
    tabungan: [
      {
        id: 'sav-1',
        tanggal: '2026-07-02',
        nama: 'Emas Digital',
        kategori: 'Emas',
        jumlah: 1500000,
        keterangan: '',
      },
      {
        id: 'sav-2',
        tanggal: '2026-07-03',
        nama: 'Saham BRI',
        kategori: 'Saham',
        jumlah: 2000000,
        keterangan: '',
      },
      {
        id: 'sav-3',
        tanggal: '2026-07-04',
        nama: 'Saham BCA',
        kategori: 'Saham',
        jumlah: 4000000,
        keterangan: '',
      },
      {
        id: 'sav-4',
        tanggal: '2026-07-15',
        nama: 'RDPU Bibit',
        kategori: 'Reksa Dana',
        jumlah: 600000,
        keterangan: '',
      },
    ],
    // Total Tagihan = Rp1.850.000
    tagihan: [
      {
        id: 'bill-1',
        checked: true,
        tanggal: '2026-07-02',
        nama: 'Bayar Kos',
        jumlah: 1500000,
        keterangan: '',
      },
      {
        id: 'bill-2',
        checked: true,
        tanggal: '2026-07-03',
        nama: 'Bayar sampah',
        jumlah: 50000,
        keterangan: '',
      },
      {
        id: 'bill-3',
        checked: true,
        tanggal: '2026-07-04',
        nama: 'wifi',
        jumlah: 300000,
        keterangan: '',
      },
    ],
    // Total Pengeluaran Actual = Rp2.755.000
    // Traveling 1.500.000, Fashion 500.000, Top Up 200.000, Makan 148.000, Transport 123.000, Hiburan 120.000, Jajan 120.000, Belanja 44.000
    pengeluaran: [
      {
        id: 'exp-1',
        tanggal: '2026-07-01',
        nama: 'Gojek Pulang',
        kategori: 'Transport',
        jumlah: 19000,
        keterangan: '',
      },
      {
        id: 'exp-2',
        tanggal: '2026-07-02',
        nama: 'Nasi padang',
        kategori: 'Makan',
        jumlah: 14000,
        keterangan: '',
      },
      {
        id: 'exp-3',
        tanggal: '2026-07-03',
        nama: 'Pecel Lele',
        kategori: 'Makan',
        jumlah: 22000,
        keterangan: '',
      },
      {
        id: 'exp-4',
        tanggal: '2026-07-04',
        nama: 'Cafe Malioboro',
        kategori: 'Jajan',
        jumlah: 35000,
        keterangan: '',
      },
      {
        id: 'exp-5',
        tanggal: '2026-07-05',
        nama: 'Bensin',
        kategori: 'Transport',
        jumlah: 20000,
        keterangan: '',
      },
      {
        id: 'exp-6',
        tanggal: '2026-07-06',
        nama: 'Makan Bakso',
        kategori: 'Makan',
        jumlah: 15000,
        keterangan: '',
      },
      {
        id: 'exp-7',
        tanggal: '2026-07-07',
        nama: 'Cafe',
        kategori: 'Jajan',
        jumlah: 25000,
        keterangan: '',
      },
      {
        id: 'exp-8',
        tanggal: '2026-07-08',
        nama: 'Billiard',
        kategori: 'Hiburan',
        jumlah: 60000,
        keterangan: '',
      },
      {
        id: 'exp-9',
        tanggal: '2026-07-09',
        nama: 'Makan Soto',
        kategori: 'Makan',
        jumlah: 23000,
        keterangan: '',
      },
      {
        id: 'exp-10',
        tanggal: '2026-07-10',
        nama: 'Beli Gas',
        kategori: 'Belanja',
        jumlah: 22000,
        keterangan: '',
      },
      {
        id: 'exp-11',
        tanggal: '2026-07-11',
        nama: 'Gojek Pulang',
        kategori: 'Transport',
        jumlah: 19000,
        keterangan: '',
      },
      {
        id: 'exp-12',
        tanggal: '2026-07-12',
        nama: 'Nasi padang',
        kategori: 'Makan',
        jumlah: 14000,
        keterangan: '',
      },
      {
        id: 'exp-13',
        tanggal: '2026-07-13',
        nama: 'Pecel Lele',
        kategori: 'Makan',
        jumlah: 22000,
        keterangan: '',
      },
      {
        id: 'exp-14',
        tanggal: '2026-07-14',
        nama: 'Cafe Malioboro',
        kategori: 'Jajan',
        jumlah: 35000,
        keterangan: '',
      },
      {
        id: 'exp-15',
        tanggal: '2026-07-15',
        nama: 'Bensin',
        kategori: 'Transport',
        jumlah: 20000,
        keterangan: '',
      },
      {
        id: 'exp-16',
        tanggal: '2026-07-16',
        nama: 'Makan Bakso',
        kategori: 'Makan',
        jumlah: 15000,
        keterangan: '',
      },
      {
        id: 'exp-17',
        tanggal: '2026-07-17',
        nama: 'Cafe',
        kategori: 'Jajan',
        jumlah: 25000,
        keterangan: '',
      },
      {
        id: 'exp-18',
        tanggal: '2026-07-18',
        nama: 'Makan Soto',
        kategori: 'Makan',
        jumlah: 23000,
        keterangan: '',
      },
      {
        id: 'exp-19',
        tanggal: '2026-07-19',
        nama: 'Billiard',
        kategori: 'Hiburan',
        jumlah: 60000,
        keterangan: '',
      },
      {
        id: 'exp-20',
        tanggal: '2026-07-20',
        nama: 'Belanja Bulanan',
        kategori: 'Belanja',
        jumlah: 22000,
        keterangan: '',
      },
      {
        id: 'exp-21',
        tanggal: '2026-07-20',
        nama: 'Liburan Jogja',
        kategori: 'Traveling',
        jumlah: 1500000,
        keterangan: '',
      },
      {
        id: 'exp-22',
        tanggal: '2026-07-21',
        nama: 'Baju & Sepatu',
        kategori: 'Fashion',
        jumlah: 500000,
        keterangan: '',
      },
      {
        id: 'exp-23',
        tanggal: '2026-07-21',
        nama: 'top up gopay',
        kategori: 'Top Up',
        jumlah: 200000,
        keterangan: '',
      },
      {
        id: 'exp-24',
        tanggal: '2026-07-21',
        nama: 'gocar malioboro',
        kategori: 'Transport',
        jumlah: 45000,
        keterangan: '',
      },
    ],
  };
}

export function createSampleGoal(): GoalItem {
  return {
    id: 'goal-sample-rog',
    nama: 'Laptop ROG (contoh)',
    target: 16000000,
    deposits: [
      { id: 'dep-1', tanggal: '2026-05-05', jumlah: 2700000 },
      { id: 'dep-2', tanggal: '2026-05-22', jumlah: 2800000 },
      { id: 'dep-3', tanggal: '2026-06-02', jumlah: 3550000 },
      { id: 'dep-4', tanggal: '2026-06-18', jumlah: 3000000 },
      { id: 'dep-5', tanggal: '2026-06-30', jumlah: 1800000 },
      { id: 'dep-6', tanggal: '2026-07-08', jumlah: 1050000 },
      { id: 'dep-7', tanggal: '2026-07-17', jumlah: 1100000 },
    ],
  };
}

export function createDefaultState(
  profile: DeviceProfile,
  withSampleData: boolean
): AppState {
  if (withSampleData) {
    const july = createSampleJuly2026Period();
    return {
      schemaVersion: 1,
      profile,
      categories: {
        pemasukan: [...DEFAULT_CATEGORIES.pemasukan],
        tabungan: [...DEFAULT_CATEGORIES.tabungan],
        pengeluaran: [...DEFAULT_CATEGORIES.pengeluaran],
      },
      selectedMonth: 7,
      selectedYear: 2026,
      periods: {
        [july.key]: july,
      },
      goals: [createSampleGoal()],
    };
  }

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const current = createEmptyPeriod(year, month);

  return {
    schemaVersion: 1,
    profile,
    categories: {
      pemasukan: [...DEFAULT_CATEGORIES.pemasukan],
      tabungan: [...DEFAULT_CATEGORIES.tabungan],
      pengeluaran: [...DEFAULT_CATEGORIES.pengeluaran],
    },
    selectedMonth: month,
    selectedYear: year,
    periods: {
      [current.key]: current,
    },
    goals: [],
  };
}

