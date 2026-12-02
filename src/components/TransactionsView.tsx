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
      kind === 'tagihan' ? '' : categories[kind][0] ?? 'Lainnya';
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

  const dotColorFor = (type: LedgerTab) => {
    if (type === 'tabungan' || type === 'pemasukan') {
      return 'bg-[var(--accent-emerald)]';
    }
    if (type === 'pengeluaran') return 'bg-[var(--accent-gold)]';
    return 'bg-[var(--accent-slate)]';
  };

  const renderTransactionCard = (
    type: TransactionType,
    title: string,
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
      <div className="moneta-card flex flex-col">
        {/* Clean Editorial Card Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColorFor(type)}`}
            />
            <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
              {title}
            </h3>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              ({filtered.length})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {completionPct !== null && (
              <span className="text-[11px] font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
                {formatPercent(completionPct)}
              </span>
            )}
            <button
              type="button"
              onClick={() => openAddModal(type)}
              className="inline-flex items-center gap-1 moneta-btn-primary text-xs px-3 py-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat
            </button>
          </div>
        </div>

        {/* Breathable Editorial Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[460px]">
            <thead>
              <tr className="bg-[var(--bg-subtle)]/70 border-b border-[var(--border-subtle)] text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] text-left">
                {type === 'pemasukan' ? (
                  <>
                    <th className="py-2.5 px-3">{categoryColLabel}</th>
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 px-3">Nama</th>
                    <th className="py-2.5 px-3 text-right">Jumlah</th>
                    <th className="py-2.5 px-3">Keterangan</th>
                    <th className="py-2.5 px-2 text-center w-16">Aksi</th>
                  </>
                ) : (
                  <>
                    <th className="py-2.5 px-3">Tanggal</th>
                    <th className="py-2.5 px-3">Nama</th>
                    <th className="py-2.5 px-3">{categoryColLabel}</th>
                    <th className="py-2.5 px-3 text-right">Jumlah</th>
                    <th className="py-2.5 px-3">Keterangan</th>
                    <th className="py-2.5 px-2 text-center w-16">Aksi</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-7 text-center text-[var(--text-muted)]"
                  >
                    Belum ada catatan {title.toLowerCase()}. Ketuk{' '}
                    <strong className="text-[var(--text-primary)]">
                      + Catat
                    </strong>{' '}
                    untuk menambahkan.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    {type === 'pemasukan' ? (
                      <>
                        <td className="py-2.5 px-3">
                          <span className="moneta-pill px-2.5 py-0.5 text-[11px] font-medium inline-block">
                            {row.kategori}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                          {formatDateDDMMYYYY(row.tanggal)}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)]">
                          {row.nama}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap text-[var(--positive)]">
                          {formatRupiah(row.jumlah)}
                        </td>
                        <td className="py-2.5 px-3 text-[var(--text-muted)] max-w-[120px] truncate">
                          {row.keterangan || '-'}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="py-2.5 px-3 tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                          {formatDateDDMMYYYY(row.tanggal)}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[var(--text-primary)]">
                          {row.nama}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="moneta-pill px-2.5 py-0.5 text-[11px] font-medium inline-block">
                            {row.kategori}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                          {formatRupiah(row.jumlah)}
                        </td>
                        <td className="py-2.5 px-3 text-[var(--text-muted)] max-w-[120px] truncate">
                          {row.keterangan || '-'}
                        </td>
                      </>
                    )}
                    <td className="py-2.5 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTxModal(type, row)}
                          aria-label={`Edit ${row.nama}`}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTransaction(type, row.id)}
                          aria-label={`Hapus ${row.nama}`}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--negative)]"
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
        <div className="bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] px-4 py-2.5 flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--text-secondary)] uppercase tracking-wider text-[11px]">
            Total {title}
          </span>
          <span className="tabular-nums text-sm text-[var(--text-primary)]">
            {formatRupiah(totalAmount)}
          </span>
        </div>
      </div>
    );
  };

  const renderBillsCard = () => {
    const filteredBills = period.tagihan
      .filter((b) => matchesSearch(b.nama, b.keterangan))
      .sort((a, b) => b.tanggal.localeCompare(a.tanggal));

    return (
      <div className="moneta-card flex flex-col">
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColorFor('tagihan')}`}
            />
            <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
              Tagihan
            </h3>
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              ({filteredBills.length})
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold tabular-nums px-2.5 py-0.5 rounded-full bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)]">
              {formatPercent(summary.completionPct.tagihan)}
            </span>
            <button
              type="button"
              onClick={() => openAddModal('tagihan')}
              className="inline-flex items-center gap-1 moneta-btn-primary text-xs px-3 py-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Catat
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse min-w-[440px]">
            <thead>
              <tr className="bg-[var(--bg-subtle)]/70 border-b border-[var(--border-subtle)] text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] text-left">
                <th className="py-2.5 px-3 text-center w-14">Lunas</th>
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3">Nama</th>
                <th className="py-2.5 px-3 text-right">Jumlah</th>
                <th className="py-2.5 px-3">Keterangan</th>
                <th className="py-2.5 px-2 text-center w-16">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]/60">
              {filteredBills.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-7 text-center text-[var(--text-muted)]"
                  >
                    Belum ada tagihan bulan ini. Centang tagihan saat sudah
                    dibayar.
                  </td>
                </tr>
              ) : (
                filteredBills.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[var(--bg-hover)] transition-colors"
                  >
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleBill(row.id)}
                        aria-label={`Tandai ${row.nama}`}
                        className={`w-5 h-5 rounded-md border inline-flex items-center justify-center transition ${
                          row.checked
                            ? 'bg-[var(--accent-emerald)] border-[var(--accent-emerald)] text-white'
                            : 'bg-[var(--bg-canvas)] border-[var(--border-strong)] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" strokeWidth={3} />
                      </button>
                    </td>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                      {formatDateDDMMYYYY(row.tanggal)}
                    </td>
                    <td
                      className={`py-2.5 px-3 font-semibold ${
                        row.checked
                          ? 'text-[var(--text-primary)]'
                          : 'text-[var(--text-muted)] line-through'
                      }`}
                    >
                      {row.nama}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                      {formatRupiah(row.jumlah)}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--text-muted)] max-w-[120px] truncate">
                      {row.keterangan || '-'}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditBillModal(row)}
                          aria-label={`Edit ${row.nama}`}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBill(row.id)}
                          aria-label={`Hapus ${row.nama}`}
                          className="p-1.5 rounded-lg hover:bg-red-500/10 text-[var(--negative)]"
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

        <div className="bg-[var(--bg-subtle)] border-t border-[var(--border-subtle)] px-4 py-2.5 flex items-center justify-between text-xs font-bold">
          <span className="text-[var(--text-secondary)] uppercase tracking-wider text-[11px]">
            Total Tagihan Lunas
          </span>
          <span className="tabular-nums text-sm text-[var(--text-primary)]">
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Sub-tabs */}
          <div className="flex items-center gap-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1 rounded-xl overflow-x-auto">
            {tabMeta.map((tab) => {
              const active = activeSubTab === tab.id;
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
                      ? 'bg-[var(--accent-emerald)] text-white shadow-2xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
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
                  ? 'bg-[var(--accent-emerald)] text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)]'
              }`}
            >
              Semua (Grid 2×2)
            </button>
          </div>

          {/* Search box */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau kategori..."
              className="w-full moneta-input pl-9 pr-3 py-2 text-xs"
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
                  ? 'bg-[var(--accent-emerald)] border-[var(--accent-emerald)] text-white'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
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
                    ? 'bg-[var(--accent-emerald)] border-[var(--accent-emerald)] text-white'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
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
              'Jenis',
              summary.pemasukanActual,
              null,
              period.pemasukan
            )}
          </div>

          {!embeddedMode && (
            <div className="lg:hidden">
              {activeSubTab === 'tabungan' &&
                renderTransactionCard(
                  'tabungan',
                  'Tabungan',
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
                  'Kategori',
                  summary.pengeluaranActual,
                  summary.completionPct.pengeluaran,
                  period.pengeluaran
                )}
              {activeSubTab === 'pemasukan' &&
                renderTransactionCard(
                  'pemasukan',
                  'Pemasukan',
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
              'Kategori',
              summary.pengeluaranActual,
              summary.completionPct.pengeluaran,
              period.pengeluaran
            )}
          {activeSubTab === 'pemasukan' &&
            renderTransactionCard(
              'pemasukan',
              'Pemasukan',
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
          className="lg:hidden fixed right-4 bottom-20 z-30 w-13 h-13 rounded-full bg-[var(--accent-emerald)] hover:bg-[var(--accent-emerald-hover)] text-white shadow-xl border border-[#D4AF6A]/40 flex items-center justify-center active:scale-95 transition"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Add / Edit Transaction Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="moneta-card rounded-b-none sm:rounded-2xl w-full sm:max-w-md shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)] capitalize">
                {modal.editingId ? 'Edit' : 'Catat'} {modal.kind}
              </h3>
              <button
                type="button"
                onClick={() => setModal((p) => ({ ...p, open: false }))}
                className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="p-5 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    required
                    value={modal.tanggal}
                    onChange={(e) =>
                      setModal((p) => ({ ...p, tanggal: e.target.value }))
                    }
                    className="w-full moneta-input px-3 py-2 text-xs"
                  />
                </div>

                {modal.kind !== 'tagihan' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                      {modal.kind === 'pemasukan' ? 'Jenis' : 'Kategori'}
                    </label>
                    <select
                      value={modal.kategori}
                      onChange={(e) =>
                        setModal((p) => ({ ...p, kategori: e.target.value }))
                      }
                      className="w-full moneta-input px-3 py-2 text-xs"
                    >
                      {modalCategories.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={modal.checked}
                        onChange={(e) =>
                          setModal((p) => ({ ...p, checked: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#134E3A]"
                      />
                      Sudah Dibayar
                    </label>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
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
                  className="w-full moneta-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Jumlah (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--text-muted)]">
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
                    className="w-full moneta-input pl-10 pr-3.5 py-2.5 text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={modal.keterangan}
                  onChange={(e) =>
                    setModal((p) => ({ ...p, keterangan: e.target.value }))
                  }
                  placeholder="Catatan singkat..."
                  className="w-full moneta-input px-3.5 py-2 text-xs"
                />
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModal((p) => ({ ...p, open: false }))}
                  className="flex-1 moneta-btn-secondary text-xs py-2.5"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 moneta-btn-primary text-xs py-2.5"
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
