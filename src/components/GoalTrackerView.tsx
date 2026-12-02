import {
  ImagePlus,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { GoalItem } from '../types/finance';
import { calculateGoalProgress } from '../utils/calculations';
import {
  createId,
  formatDateDDMMYYYY,
  formatInputThousands,
  formatPercent,
  formatRupiah,
  getTodayIso,
  parseCurrencyString,
} from '../utils/format';
import { compressImageFile } from '../utils/storage';

interface GoalTrackerViewProps {
  goals: GoalItem[];
  onAddGoal: (goal: GoalItem) => void;
  onUpdateGoal: (goal: GoalItem) => void;
  onDeleteGoal: (goalId: string) => void;
}

export function GoalTrackerView({
  goals,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
}: GoalTrackerViewProps) {
  const [newGoalOpen, setNewGoalOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTargetRaw, setGoalTargetRaw] = useState('');
  const [goalImg, setGoalImg] = useState<string | undefined>(undefined);

  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depDate, setDepDate] = useState(getTodayIso());
  const [depAmountRaw, setDepAmountRaw] = useState('');

  const handleUploadNewImage = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 720);
      setGoalImg(dataUrl);
    } catch {
      // Ignore invalid image
    }
  };

  const handleReplaceGoalImage = async (
    goal: GoalItem,
    file: File | undefined
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 720);
      onUpdateGoal({ ...goal, imageDataUrl: dataUrl });
    } catch {
      // Ignore invalid image
    }
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseCurrencyString(goalTargetRaw);
    if (!goalName.trim() || target <= 0) return;

    onAddGoal({
      id: createId('goal'),
      nama: goalName.trim(),
      target,
      imageDataUrl: goalImg,
      deposits: [],
    });

    setGoalName('');
    setGoalTargetRaw('');
    setGoalImg(undefined);
    setNewGoalOpen(false);
  };

  const handleAddDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositGoalId) return;
    const goal = goals.find((g) => g.id === depositGoalId);
    if (!goal) return;
    const amount = parseCurrencyString(depAmountRaw);
    if (amount <= 0) return;

    onUpdateGoal({
      ...goal,
      deposits: [
        ...goal.deposits,
        {
          id: createId('dep'),
          tanggal: depDate,
          jumlah: amount,
        },
      ],
    });

    setDepAmountRaw('');
    setDepositGoalId(null);
  };

  const handleDeleteDeposit = (goal: GoalItem, depId: string) => {
    onUpdateGoal({
      ...goal,
      deposits: goal.deposits.filter((d) => d.id !== depId),
    });
  };

  return (
    <div className="space-y-4">
      <div className="moneta-card px-5 py-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            Target Tabungan
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            Goal Tracker
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Pantau progres tabungan impian lengkap dengan foto target & meteran
            vertikal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewGoalOpen(true)}
          className="inline-flex items-center gap-1.5 moneta-btn-primary text-xs px-4 py-2.5 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tambah Target
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="moneta-card p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-emerald-soft)] text-[var(--accent-emerald)] flex items-center justify-center mx-auto mb-3">
            <Target className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-[var(--text-primary)]">
            Belum ada Target Impian
          </p>
          <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm mx-auto">
            Tambahkan target seperti Laptop, Dana Darurat, atau Liburan untuk
            melihat progres tabunganmu secara visual.
          </p>
          <button
            type="button"
            onClick={() => setNewGoalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 moneta-btn-primary text-xs px-4 py-2.5"
          >
            <Plus className="w-4 h-4" />
            Buat Target Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {goals.map((goal) => {
            const progress = calculateGoalProgress(goal);
            const clampedPct = Math.min(100, Math.max(0, progress.percent));

            return (
              <div key={goal.id} className="moneta-card flex flex-col">
                {/* Deep Emerald & Champagne Gold Goal Header */}
                <div className="bg-gradient-to-r from-[#134E3A] to-[#0D3829] border-b border-[#D4AF6A]/30 px-4 py-3.5 text-white flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-[#D4AF6A]/45 text-center shrink-0">
                      <span className="text-sm sm:text-base font-bold tabular-nums text-[#F5EFE4]">
                        {formatPercent(progress.percent)}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-bold truncate">
                        {goal.nama}
                      </h3>
                      <div className="text-xs font-semibold text-[#D4AF6A] tabular-nums">
                        Target: {formatRupiah(goal.target)}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteGoal(goal.id)}
                    aria-label={`Hapus target ${goal.nama}`}
                    className="p-2 rounded-xl hover:bg-white/10 text-white/80 shrink-0 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Middle Framed Image Box */}
                <div className="relative bg-[var(--bg-subtle)]/45 border-b border-[var(--border-subtle)] h-44 flex items-center justify-center p-4">
                  {goal.imageDataUrl ? (
                    <img
                      src={goal.imageDataUrl}
                      alt={goal.nama}
                      className="max-h-full max-w-full object-contain rounded-xl shadow-xs"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[var(--text-muted)] text-xs gap-2">
                      <Target className="w-9 h-9 text-[var(--accent-gold)]" />
                      <span>Pasang foto barang/target impian</span>
                    </div>
                  )}

                  <label className="absolute right-3 bottom-3 cursor-pointer bg-[var(--bg-surface)]/95 hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[11px] font-semibold px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 shadow-sm transition">
                    <ImagePlus className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                    {goal.imageDataUrl ? 'Ganti Foto' : 'Upload Foto'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleReplaceGoalImage(goal, e.target.files?.[0])
                      }
                    />
                  </label>
                </div>

                {/* Bottom Split: Deposit Log Table + Vertical Progress Pillar */}
                <div className="grid grid-cols-12 min-h-[250px]">
                  <div className="col-span-9 border-r border-[var(--border-subtle)] flex flex-col justify-between">
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] sm:text-xs border-collapse">
                        <thead>
                          <tr className="bg-[var(--bg-subtle)]/70 border-b border-[var(--border-subtle)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                            <th className="py-2 px-2.5 text-left font-semibold">
                              Tanggal
                            </th>
                            <th className="py-2 px-2.5 text-right font-semibold">
                              Jumlah
                            </th>
                            <th className="py-2 px-2.5 text-right font-semibold">
                              Total
                            </th>
                            <th className="py-2 px-2.5 text-right font-semibold">
                              Kurang
                            </th>
                            <th className="py-2 px-1 w-6" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]/60">
                          {progress.rows.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="py-7 text-center text-[var(--text-muted)]"
                              >
                                Belum ada setoran.
                              </td>
                            </tr>
                          ) : (
                            progress.rows.map((row) => (
                              <tr
                                key={row.id}
                                className="hover:bg-[var(--bg-hover)] transition-colors"
                              >
                                <td className="py-2 px-2.5 tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                                  {formatDateDDMMYYYY(row.tanggal)}
                                </td>
                                <td className="py-2 px-2.5 text-right tabular-nums whitespace-nowrap text-[var(--text-primary)]">
                                  {formatRupiah(row.jumlah)}
                                </td>
                                <td className="py-2 px-2.5 text-right font-bold tabular-nums whitespace-nowrap text-[var(--positive)]">
                                  {formatRupiah(row.runningTotal)}
                                </td>
                                <td className="py-2 px-2.5 text-right font-semibold tabular-nums whitespace-nowrap text-[var(--text-secondary)]">
                                  {formatRupiah(row.kekurangan)}
                                </td>
                                <td className="py-2 px-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteDeposit(goal, row.id)
                                    }
                                    aria-label="Hapus setoran"
                                    className="text-[var(--negative)] hover:bg-red-500/10 rounded p-1"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                        Terkumpul:{' '}
                        <strong className="text-[var(--text-primary)]">
                          {formatRupiah(progress.totalSaved)}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDepDate(getTodayIso());
                          setDepAmountRaw('');
                          setDepositGoalId(goal.id);
                        }}
                        className="inline-flex items-center gap-1 moneta-btn-primary text-xs px-3 py-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Setoran
                      </button>
                    </div>
                  </div>

                  {/* Tall Vertical Emerald-to-Gold Progress Pillar */}
                  <div className="col-span-3 bg-[var(--bg-subtle)]/40 p-3 flex flex-col justify-end">
                    <div className="w-full h-full min-h-[210px] bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl overflow-hidden flex flex-col justify-end relative">
                      <div
                        className="w-full bg-gradient-to-t from-[#134E3A] via-[#1D6A50] to-[#C59B5F] transition-all duration-500 rounded-t-lg"
                        style={{ height: `${clampedPct}%` }}
                      />
                      <span
                        className={`absolute inset-x-0 bottom-2.5 text-center text-[11px] font-bold tabular-nums ${
                          clampedPct > 18
                            ? 'text-white'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {Math.round(clampedPct)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Tambah Target */}
      {newGoalOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="moneta-card rounded-b-none sm:rounded-2xl w-full sm:max-w-md shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Tambah Target Tabungan
              </h3>
              <button
                type="button"
                onClick={() => setNewGoalOpen(false)}
                className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGoal} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Nama Target
                </label>
                <input
                  type="text"
                  required
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="Contoh: Laptop ROG / Dana Darurat"
                  className="w-full moneta-input px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Nominal Target (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[var(--text-muted)]">
                    Rp
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={goalTargetRaw}
                    onChange={(e) => {
                      const num = parseCurrencyString(e.target.value);
                      setGoalTargetRaw(
                        num > 0 ? formatInputThousands(num) : ''
                      );
                    }}
                    placeholder="16.000.000"
                    className="w-full moneta-input pl-10 pr-3.5 py-2.5 text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Foto Barang/Target (Opsional)
                </label>
                <label className="w-full border border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)] rounded-xl p-3.5 flex items-center justify-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer hover:bg-[var(--bg-hover)]">
                  <ImagePlus className="w-4 h-4 text-[var(--accent-emerald)]" />
                  {goalImg
                    ? 'Foto dipilih (ketuk untuk ganti)'
                    : 'Pilih gambar dari perangkat'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleUploadNewImage(e.target.files?.[0])
                    }
                  />
                </label>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setNewGoalOpen(false)}
                  className="flex-1 moneta-btn-secondary text-xs py-2.5"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 moneta-btn-primary text-xs py-2.5"
                >
                  Simpan Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Setoran */}
      {depositGoalId && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="moneta-card rounded-b-none sm:rounded-2xl w-full sm:max-w-sm shadow-2xl">
            <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Tambah Setoran Goal
              </h3>
              <button
                type="button"
                onClick={() => setDepositGoalId(null)}
                className="p-1.5 rounded-full hover:bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddDeposit} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                  Tanggal Setor
                </label>
                <input
                  type="date"
                  required
                  value={depDate}
                  onChange={(e) => setDepDate(e.target.value)}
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
                    value={depAmountRaw}
                    onChange={(e) => {
                      const num = parseCurrencyString(e.target.value);
                      setDepAmountRaw(num > 0 ? formatInputThousands(num) : '');
                    }}
                    placeholder="1.000.000"
                    className="w-full moneta-input pl-10 pr-3.5 py-2.5 text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositGoalId(null)}
                  className="flex-1 moneta-btn-secondary text-xs py-2.5"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 moneta-btn-primary text-xs py-2.5"
                >
                  Simpan Setoran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
