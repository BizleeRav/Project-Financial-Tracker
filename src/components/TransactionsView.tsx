import {
  Check,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  BillRow,
  CategoryConfig,
  MonthPeriodData,
  TransactionRow,
  TransactionType,
} from '../types/finance';
import type { PeriodSummary } from '../utils/calculations';
import {
  createId,
  formatDateDDMMYYYY,
  formatInputThousands,
  formatPercent,
  formatRupiah,
  getDefaultDateForPeriod,
  parseCurrencyString,
} from '../utils/format';

export type LedgerTab = 'pengeluaran' | 'tagihan' | 'tabungan' | 'pemasukan';

interface TransactionsViewProps {
  period: MonthPeriodData;
  categories: CategoryConfig;
  summary: PeriodSummary;
  activeSubTab: LedgerTab;
  onChangeSubTab: (tab: LedgerTab) => void;
  onUpsertTransaction: (type: TransactionType, row: TransactionRow) => void;
  onDeleteTransaction: (type: TransactionType, id: string) => void;
  onUpsertBill: (row: BillRow) => void;
  onToggleBill: (id: string) => void;
  onDeleteBill: (id: string) => void;
  embeddedMode?: boolean;
}

interface ModalState {
  open: boolean;
  kind: LedgerTab;
  editingId: string | null;
  tanggal: string;
  nama: string;
  kategori: string;
  jumlahRaw: string;
  keterangan: string;
  checked: boolean;
}

export function TransactionsView({
  period,
  categories,
  summary,
  activeSubTab,
  onChangeSubTab,
  onUpsertTransaction,
  onDeleteTransaction,
  onUpsertBill,
  onToggleBill,
  onDeleteBill,
  embeddedMode = false,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'single' | 'grid'>('grid');

  const [modal, setModal] = useState<ModalState>({
    open: false,
    kind: 'pengeluaran',
    editingId: null,
    tanggal: getDefaultDateForPeriod(period.year, period.month),
    nama: '',
    kategori: '',
    jumlahRaw: '',
    keterangan: '',
    checked: true,
  });

  const openAddModal = (kind: LedgerTab) => {
    const defaultCat =
      kind === 'tagihan'
        ? ''
        : categories[kind][0] ?? 'Lainnya';
    setModal({
      open: true,
      kind,
      editingId: null,
      tanggal: getDefaultDateForPeriod(period.year, period.month),
      nama: '',
      kategori: defaultCat,
      jumlahRaw: '',
      keterangan: '',
      checked: true,
    });
  };

  const openEditTxModal = (kind: TransactionType, row: TransactionRow) => {
    setModal({
      open: true,
      kind,
      editingId: row.id,
      tanggal: row.tanggal,
      nama: row.nama,
      kategori: row.kategori,
      jumlahRaw: formatInputThousands(row.jumlah),
      keterangan: row.keterangan,
      checked: true,
    });
  };

  const openEditBillModal = (row: BillRow) => {
    setModal({
      open: true,
      kind: 'tagihan',
      editingId: row.id,
      tanggal: row.tanggal,
      nama: row.nama,
      kategori: '',
      jumlahRaw: formatInputThousands(row.jumlah),
      keterangan: row.keterangan,
      checked: row.checked,
    });
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseCurrencyString(modal.jumlahRaw);
    if (!modal.nama.trim() || amount <= 0) return;

    if (modal.kind === 'tagihan') {
      onUpsertBill({
        id: modal.editingId ?? createId('bill'),
        checked: modal.checked,
        tanggal: modal.tanggal,
        nama: modal.nama.trim(),
        jumlah: amount,
        keterangan: modal.keterangan.trim(),
      });
    } else {
      onUpsertTransaction(modal.kind, {
        id: modal.editingId ?? createId(modal.kind.slice(0, 3)),
        tanggal: modal.tanggal,
        nama: modal.nama.trim(),
        kategori: modal.kategori || categories[modal.kind][0] || 'Lainnya',
        jumlah: amount,
        keterangan: modal.keterangan.trim(),
      });
    }
    setModal((prev) => ({ ...prev, open: false }));
  };

  const filterQuery = search.trim().toLowerCase();

  const matchesSearch = (
    nama: string,
    ket: string,
    kat?: string
  ): boolean => {
    if (!filterQuery) return true;
    return (
      nama.toLowerCase().includes(filterQuery) ||
      ket.toLowerCase().includes(filterQuery) ||
      (kat ? kat.toLowerCase().includes(filterQuery) : false)
    );
  };

  const renderTransactionCard = (
    type: TransactionType,
    title: string,
    tableLabel: string,
    categoryColLabel: string,
    totalAmount: number,
    completionPct: number | null,
    rows: TransactionRow[]
  ) => {
    const filtered = rows
      .filter((r) => {
        if (
          !embeddedMode &&
          activeSubTab === type &&
          categoryFilter !== 'ALL' &&
          r.kategori.toLowerCase() !== categoryFilter.toLowerCase()
        ) {
          return false;
        }
        return matchesSearch(r.nama, r.keterangan, r.kategori);
      })
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

    return (
      <div className="gio-card flex flex-col shadow-xs">
        {/* Dusty tan section title bar */}
        <div className="gio-latte-header px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#316B4E] text-white shrink-0">
              {tableLabel}
            </span>
            <h3 className="text-sm font-bold truncate">{title}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {completionPct !== null && (
              <span className="text-xs font-bold tabular-nums bg-white/60 px-2 py-0.5 rounded-md border border-[#6E5D53]/40">
                {formatPercent(completionPct)}
              </span>
            )}
            <button
              type="button"
              onClick={() => openAddModal(type)}
              className="inline-flex items-center gap-1 bg-[#316B4E] hover:bg-[#25523B] text-white text-xs font-semibold px-2.5 py-1 rounded-lg transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </div>
        </div>

        {/* Forest green column header */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[460px]">
            <thead>
              <tr className="gio-forest-header text-left">
                {type === 'pemasukan' ? (
                  <>
                    <th className="py-2 px-2.5">{categoryColLabel}</th>
                    <th className="py-2 px-2.5">Tanggal</th>
                    <th className="py-2 px-2.5">Nama</th>
                    <th className="py-2 px-2.5 text-right">Jumlah</th>
                    <th className="py-2 px-2.5">Keterangan</th>
                    <th className="py-2 px-2 text-center w-16">Aksi</th>
                  </>
                ) : (
                  <>
                    <th className="py-2 px-2.5">Tanggal</th>
                    <th className="py-2 px-2.5">Nama</th>
                    <th className="py-2 px-2.5">{categoryColLabel}</th>
                    <th className="py-2 px-2.5 text-right">Jumlah</th>
                    <th className="py-2 px-2.5">Keterangan</th>
                    <th className="py-2 px-2 text-center w-16">Aksi</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3DB]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-[#6B5B52] bg-[#FCF9F6]"
                  >
                    Belum ada catatan {title.toLowerCase()}. Ketuk{' '}
                    <strong>+ Tambah</strong> untuk mulai mencatat.
                  </td>
                </tr>
              ) : (
                filtered.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6F2]'
                    } hover:bg-[#F3E6DD]/50 transition-colors`}
                  >
                    {type === 'pemasukan' ? (
                      <>
                        <td className="py-2 px-2.5">
                          <span className="gio-pill px-2 py-0.5 text-[11px] font-medium inline-block">
                            {row.kategori}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 tabular-nums whitespace-nowrap text-[#4A3F39]">
                          {formatDateDDMMYYYY(row.tanggal)}
                        </td>
                        <td className="py-2 px-2.5 font-medium text-[#1F1A17]">
                          {row.nama}
                        </td>
                        <td className="py-2 px-2.5 text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatRupiah(row.jumlah)}
                        </td>
                        <td className="py-2 px-2.5 text-[#6B5B52] max-w-[120px] truncate">
                          {row.keterangan || '-'}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2 px-2.5 tabular-nums whitespace-nowrap text-[#4A3F39]">
                          {formatDateDDMMYYYY(row.tanggal)}
                        </td>
                        <td className="py-2 px-2.5 font-medium text-[#1F1A17]">
                          {row.nama}
                        </td>
                        <td className="py-2 px-2.5">
                          <span className="gio-pill px-2 py-0.5 text-[11px] font-medium inline-block">
                            {row.kategori}
                          </span>
                        </td>
                        <td className="py-2 px-2.5 text-right font-semibold tabular-nums whitespace-nowrap">
                          {formatRupiah(row.jumlah)}
                        </td>
                        <td className="py-2 px-2.5 text-[#6B5B52] max-w-[120px] truncate">
                          {row.keterangan || '-'}
                        </td>
                      </>
                    )}
                    <td className="py-2 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTxModal(type, row)}
                          aria-label={`Edit ${row.nama}`}
                          className="p-1 rounded hover:bg-[#E7D8CD] text-[#4A3F39]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(type, row.id)}
                          aria-label={`Hapus ${row.nama}`}
                          className="p-1 rounded hover:bg-red-100 text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Total */}
        <div className="bg-[#D7BBA8]/85 border-t border-[#6E5D53] px-3.5 py-2 flex items-center justify-between text-xs font-bold">
          <span>Total</span>
          <span className="tabular-nums text-sm">{formatRupiah(totalAmount)}</span>
        </div>
      </div>
    );
  };

  const renderBillsCard = () => {
    const filteredBills = period.tagihan
      .filter((b) => matchesSearch(b.nama, b.keterangan))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

    return (
      <div className="gio-card flex flex-col shadow-xs">
        <div className="gio-latte-header px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#316B4E] text-white shrink-0">
              Tabel tagihan
            </span>
            <h3 className="text-sm font-bold truncate">Tagihan</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-bold tabular-nums bg-white/60 px-2 py-0.5 rounded-md border border-[#6E5D53]/40">
              {formatPercent(summary.completionPct.tagihan)}
            </span>
            <button
              type="button"
              onClick={() => openAddModal('tagihan')}
              className="inline-flex items-center gap-1 bg-[#316B4E] hover:bg-[#25523B] text-white text-xs font-semibold px-2.5 py-1 rounded-lg transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[440px]">
            <thead>
              <tr className="gio-forest-header text-left">
                <th className="py-2 px-2.5 text-center w-12">Check</th>
                <th className="py-2 px-2.5">Tanggal</th>
                <th className="py-2 px-2.5">Nama</th>
                <th className="py-2 px-2.5 text-right">Jumlah</th>
                <th className="py-2 px-2.5">Keterangan</th>
                <th className="py-2 px-2 text-center w-16">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE3DB]">
              {filteredBills.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-6 text-center text-[#6B5B52] bg-[#FCF9F6]"
                  >
                    Belum ada tagihan bulan ini. Centang tagihan saat sudah
                    dibayar.
                  </td>
                </tr>
              ) : (
                filteredBills.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`${
                      idx % 2 === 0 ? 'bg-white' : 'bg-[#FAF6F2]'
                    } hover:bg-[#F3E6DD]/50 transition-colors`}
                  >
                    <td className="py-2 px-2.5 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleBill(row.id)}
                        aria-label={`Tandai ${row.nama}`}
                        className={`w-5 h-5 rounded border inline-flex items-center justify-center transition ${
                          row.checked
                            ? 'bg-[#316B4E] border-[#316B4E] text-white'
                            : 'bg-white border-[#6E5D53] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </button>
                    </td>
                    <td className="py-2 px-2.5 tabular-nums whitespace-nowrap text-[#4A3F39]">
                      {formatDateDDMMYYYY(row.tanggal)}
                    </td>
                    <td
                      className={`py-2 px-2.5 font-medium ${
                        row.checked
                          ? 'text-[#1F1A17]'
                          : 'text-[#6B5B52] line-through decoration-[#BFA08E]'
                      }`}
                    >
                      {row.nama}
                    </td>
                    <td className="py-2 px-2.5 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(row.jumlah)}
                    </td>
                    <td className="py-2 px-2.5 text-[#6B5B52] max-w-[120px] truncate">
                      {row.keterangan || '-'}
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditBillModal(row)}
                          aria-label={`Edit ${row.nama}`}
                          className="p-1 rounded hover:bg-[#E7D8CD] text-[#4A3F39]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBill(row.id)}
                          aria-label={`Hapus ${row.nama}`}
                          className="p-1 rounded hover:bg-red-100 text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-[#D7BBA8]/85 border-t border-[#6E5D53] px-3.5 py-2 flex items-center justify-between text-xs font-bold">
          <span>Total (Sudah Dibayar)</span>
          <span className="tabular-nums text-sm">
            {formatRupiah(summary.tagihanActual)}
          </span>
        </div>
      </div>
    );
  };

  const modalCategories = useMemo(() => {
    if (modal.kind === 'tagihan') return [];
    return categories[modal.kind];
  }, [categories, modal.kind]);

  const tabMeta: Array<{ id: LedgerTab; label: string }> = [
    { id: 'pengeluaran', label: 'Pengeluaran' },
    { id: 'tagihan', label: 'Tagihan' },
    { id: 'tabungan', label: 'Tabungan' },
    { id: 'pemasukan', label: 'Pemasukan' },
  ];

  const activeCategoryChips =
    activeSubTab === 'tagihan' ? [] : categories[activeSubTab];

  return (
    <div className="space-y-4">
      {!embeddedMode && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Sub-tabs */}
          <div className="flex items-center gap-1.5 bg-[#F3E6DD] border border-[#CBB8AC] p-1 rounded-xl overflow-x-auto">
            {tabMeta.map((tab) => {
              const active =
                viewMode === 'single' || window.innerWidth < 1024
                  ? activeSubTab === tab.id
                  : activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onChangeSubTab(tab.id);
                    setCategoryFilter('ALL');
                    setViewMode('single');
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    active && viewMode === 'single'
                      ? 'bg-[#316B4E] text-white shadow-2xs'
                      : 'text-[#4A3F39] hover:bg-white/60'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`hidden lg:inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                viewMode === 'grid'
                  ? 'bg-[#316B4E] text-white shadow-2xs'
                  : 'text-[#4A3F39] hover:bg-white/60'
              }`}
            >
              Semua (Grid 2×2)
            </button>
          </div>

          {/* Search box */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[#6B5B52] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama / kategori..."
              className="w-full bg-white border border-[#CBB8AC] rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#316B4E]"
            />
          </div>
        </div>
      )}

      {/* Category Filter Pills (single mode) */}
      {!embeddedMode &&
        viewMode === 'single' &&
        activeCategoryChips.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap border transition ${
                categoryFilter === 'ALL'
                  ? 'bg-[#D7BBA8] border-[#6E5D53] text-[#1F1A17]'
                  : 'bg-white border-[#CBB8AC] text-[#6B5B52]'
              }`}
            >
              Semua Kategori
            </button>
            {activeCategoryChips.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap border transition ${
                  categoryFilter === cat
                    ? 'bg-[#D7BBA8] border-[#6E5D53] text-[#1F1A17]'
                    : 'bg-white border-[#CBB8AC] text-[#6B5B52]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

      {/* Grid 2x2 on Desktop (or Embedded Mode in Dashboard) vs Single Card on Mobile */}
      {embeddedMode || viewMode === 'grid' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <div className={embeddedMode ? '' : 'hidden lg:block'}>
            {renderTransactionCard(
              'tabungan',
              'Tabungan',
              'Tabel Tabungan',
              'Kategori',
              summary.tabunganActual,
              summary.completionPct.tabungan,
              period.tabungan
            )}
          </div>
          <div className={embeddedMode ? '' : 'hidden lg:block'}>
            {renderBillsCard()}
          </div>
          <div className={embeddedMode ? '' : 'hidden lg:block'}>
            {renderTransactionCard(
              'pengeluaran',
              'Pengeluaran',
              'Tabel Pengeluaran',
              'Kategori',
              summary.pengeluaranActual,
              summary.completionPct.pengeluaran,
              period.pengeluaran
            )}
          </div>
          <div className={embeddedMode ? '' : 'hidden lg:block'}>
            {renderTransactionCard(
              'pemasukan',
              'Pemasukan',
              'Tabel Pemasukan',
              'Jenis',
              summary.pemasukanActual,
              null,
              period.pemasukan
            )}
          </div>

          {/* On mobile/tablet when viewMode defaults to grid, show only activeSubTab */}
          {!embeddedMode && (
            <div className="lg:hidden">
              {activeSubTab === 'tabungan' &&
                renderTransactionCard(
                  'tabungan',
                  'Tabungan',
                  'Tabel Tabungan',
                  'Kategori',
                  summary.tabunganActual,
                  summary.completionPct.tabungan,
                  period.tabungan
                )}
              {activeSubTab === 'tagihan' && renderBillsCard()}
              {activeSubTab === 'pengeluaran' &&
                renderTransactionCard(
                  'pengeluaran',
                  'Pengeluaran',
                  'Tabel Pengeluaran',
                  'Kategori',
                  summary.pengeluaranActual,
                  summary.completionPct.pengeluaran,
                  period.pengeluaran
                )}
              {activeSubTab === 'pemasukan' &&
                renderTransactionCard(
                  'pemasukan',
                  'Pemasukan',
                  'Tabel Pemasukan',
                  'Jenis',
                  summary.pemasukanActual,
                  null,
                  period.pemasukan
                )}
            </div>
          )}
        </div>
      ) : (
        <div>
          {activeSubTab === 'tabungan' &&
            renderTransactionCard(
              'tabungan',
              'Tabungan',
              'Tabel Tabungan',
              'Kategori',
              summary.tabunganActual,
              summary.completionPct.tabungan,
              period.tabungan
            )}
          {activeSubTab === 'tagihan' && renderBillsCard()}
          {activeSubTab === 'pengeluaran' &&
            renderTransactionCard(
              'pengeluaran',
              'Pengeluaran',
              'Tabel Pengeluaran',
              'Kategori',
              summary.pengeluaranActual,
              summary.completionPct.pengeluaran,
              period.pengeluaran
            )}
          {activeSubTab === 'pemasukan' &&
            renderTransactionCard(
              'pemasukan',
              'Pemasukan',
              'Tabel Pemasukan',
              'Jenis',
              summary.pemasukanActual,
              null,
              period.pemasukan
            )}
        </div>
      )}

      {/* Floating Quick Add Button on Mobile */}
      {!embeddedMode && (
        <button
          type="button"
          onClick={() => openAddModal(activeSubTab)}
          aria-label="Catat transaksi baru"
          className="lg:hidden fixed right-4 bottom-20 z-30 w-13 h-13 rounded-full bg-[#316B4E] hover:bg-[#25523B] text-white shadow-lg flex items-center justify-center active:scale-95 transition"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Add / Edit Transaction Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FAF5F0] border border-[#6E5D53] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md overflow-hidden shadow-xl">
            <div className="bg-[#D7BBA8] border-b border-[#6E5D53] px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#1F1A17] capitalize">
                {modal.editingId ? 'Edit' : 'Catat'} {modal.kind}
              </h3>
              <button
                type="button"
                onClick={() => setModal((p) => ({ ...p, open: false }))}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={modal.tanggal}
                    onChange={(e) =>
                      setModal((p) => ({ ...p, tanggal: e.target.value }))
                    }
                    className="w-full bg-white border border-[#CBB8AC] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-[#316B4E]"
                  />
                </div>

                {modal.kind !== 'tagihan' ? (
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      {modal.kind === 'pemasukan' ? 'Jenis' : 'Kategori'}
                    </label>
                    <select
                      value={modal.kategori}
                      onChange={(e) =>
                        setModal((p) => ({ ...p, kategori: e.target.value }))
                      }
                      className="w-full bg-white border border-[#CBB8AC] rounded-lg px-2.5 py-2 text-xs focus:outline-none focus:border-[#316B4E]"
                    >
                      {modalCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={modal.checked}
                        onChange={(e) =>
                          setModal((p) => ({ ...p, checked: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#316B4E]"
                      />
                      Sudah Dibayar
                    </label>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Transaksi
                </label>
                <input
                  type="text"
                  required
                  value={modal.nama}
                  onChange={(e) =>
                    setModal((p) => ({ ...p, nama: e.target.value }))
                  }
                  placeholder={
                    modal.kind === 'pengeluaran'
                      ? 'Contoh: gocar malioboro'
                      : modal.kind === 'tagihan'
                        ? 'Contoh: Bayar Kos'
                        : 'Nama transaksi'
                  }
                  className="w-full bg-white border border-[#CBB8AC] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#316B4E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Jumlah (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B5B52]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={modal.jumlahRaw}
                    onChange={(e) => {
                      const num = parseCurrencyString(e.target.value);
                      setModal((p) => ({
                        ...p,
                        jumlahRaw: num > 0 ? formatInputThousands(num) : '',
                      }));
                    }}
                    placeholder="30.000"
                    className="w-full bg-white border border-[#CBB8AC] rounded-lg pl-9 pr-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-[#316B4E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">
                  Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={modal.keterangan}
                  onChange={(e) =>
                    setModal((p) => ({ ...p, keterangan: e.target.value }))
                  }
                  placeholder="Catatan singkat..."
                  className="w-full bg-white border border-[#CBB8AC] rounded-lg px-3 py-2 text-xs focus:outline-none focus:border-[#316B4E]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal((p) => ({ ...p, open: false }))}
                  className="flex-1 bg-[#F3E6DD] border border-[#CBB8AC] text-[#1F1A17] text-xs font-semibold py-2.5 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#316B4E] hover:bg-[#25523B] text-white text-xs font-semibold py-2.5 rounded-xl"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

