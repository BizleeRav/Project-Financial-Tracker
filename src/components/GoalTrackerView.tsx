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
      <div className="bg-[#F3E6DD] border border-[#6E5D53] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#1F1A17]">
            BONUS! Goal Tracker
          </h2>
          <p className="text-xs text-[#6B5B52]">
            Pantau progres tabungan impian lengkap dengan foto target & meteran
            vertikal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNewGoalOpen(true)}
          className="inline-flex items-center gap-1.5 bg-[#316B4E] hover:bg-[#25523B] text-white text-xs font-semibold px-3.5 py-2 rounded-xl shrink-0 transition"
        >
          <Plus className="w-4 h-4" />
          Tambah Target
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="bg-white border border-dashed border-[#CBB8AC] rounded-2xl p-8 text-center">
          <Target className="w-10 h-10 text-[#BFA08E] mx-auto mb-2" />
          <p className="text-sm font-semibold text-[#1F1A17]">
            Belum ada Target Impian
          </p>
          <p className="text-xs text-[#6B5B52] mt-1">
            Tambahkan target seperti Laptop, Dana Darurat, atau Liburan untuk
            melihat progres tabunganmu.
          </p>
          <button
            type="button"
            onClick={() => setNewGoalOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 bg-[#316B4E] text-white text-xs font-semibold px-4 py-2 rounded-xl"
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
              <div
                key={goal.id}
                className="gio-card shadow-xs flex flex-col bg-white"
              >
                {/* Header Box matching exact Gio Planner Goal Tracker */}
                <div className="grid grid-cols-12 bg-[#D7BBA8] border-b border-[#6E5D53]">
                  <div className="col-span-4 border-r border-[#6E5D53] flex items-center justify-center p-3">
                    <span className="text-lg sm:text-xl font-bold tabular-nums text-[#1F1A17]">
                      {formatPercent(progress.percent)}
                    </span>
                  </div>
                  <div className="col-span-8 flex flex-col">
                    <div className="border-b border-[#6E5D53] px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1F1A17] truncate">
                        {goal.nama}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteGoal(goal.id)}
                        aria-label={`Hapus target ${goal.nama}`}
                        className="p-1 rounded hover:bg-black/10 text-[#4A3F39]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="px-3 py-1.5 text-center text-sm font-bold tabular-nums text-[#1F1A17]">
                      {formatRupiah(goal.target)}
                    </div>
                  </div>
                </div>

                {/* Middle Image Box */}
                <div className="relative bg-white border-b border-[#6E5D53] h-44 flex items-center justify-center p-3 group">
                  {goal.imageDataUrl ? (
                    <img
                      src={goal.imageDataUrl}
                      alt={goal.nama}
                      className="max-h-full max-w-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#6B5B52] text-xs gap-1.5">
                      <Target className="w-10 h-10 text-[#BFA08E]" />
                      <span>Ketuk untuk pasang foto target</span>
                    </div>
                  )}

                  <label className="absolute right-2.5 bottom-2.5 cursor-pointer bg-[#F3E6DD]/95 hover:bg-[#D7BBA8] border border-[#6E5D53] text-[#1F1A17] text-[11px] font-semibold px-2.5 py-1 rounded-lg inline-flex items-center gap-1 shadow-xs transition">
                    <ImagePlus className="w-3.5 h-3.5" />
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

                {/* Bottom Split: Deposit Log Table + Tall Forest Green Vertical Progress Bar */}
                <div className="grid grid-cols-12 min-h-[240px]">
                  <div className="col-span-9 border-r border-[#6E5D53] flex flex-col justify-between">
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] sm:text-xs border-collapse">
                        <thead>
                          <tr className="bg-[#FAF5F0] border-b border-[#6E5D53] text-[#1F1A17]">
                            <th className="py-1.5 px-2 text-left font-medium">
                              Tanggal
                            </th>
                            <th className="py-1.5 px-2 text-right font-medium">
                              Jumlah
                            </th>
                            <th className="py-1.5 px-2 text-right font-bold">
                              Total
                            </th>
                            <th className="py-1.5 px-2 text-right font-bold">
                              Kekurangan
                            </th>
                            <th className="py-1.5 px-1 w-6" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EDE3DB]">
                          {progress.rows.length === 0 ? (
                            <tr>
                              <td
                                colSpan={5}
                                className="py-6 text-center text-[#6B5B52]"
                              >
                                Belum ada setoran.
                              </td>
                            </tr>
                          ) : (
                            progress.rows.map((row) => (
                              <tr key={row.id} className="hover:bg-[#FAF5F0]">
                                <td className="py-1.5 px-2 tabular-nums whitespace-nowrap">
                                  {formatDateDDMMYYYY(row.tanggal)}
                                </td>
                                <td className="py-1.5 px-2 text-right tabular-nums whitespace-nowrap">
                                  {formatRupiah(row.jumlah)}
                                </td>
                                <td className="py-1.5 px-2 text-right font-bold tabular-nums whitespace-nowrap">
                                  {formatRupiah(row.runningTotal)}
                                </td>
                                <td className="py-1.5 px-2 text-right font-bold tabular-nums whitespace-nowrap">
                                  {formatRupiah(row.kekurangan)}
                                </td>
                                <td className="py-1.5 px-1 text-center">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteDeposit(goal, row.id)
                                    }
                                    aria-label="Hapus setoran"
                                    className="text-red-700 hover:bg-red-50 rounded p-0.5"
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

                    <div className="p-2.5 border-t border-[#EDE3DB] bg-[#FAF5F0] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#6B5B52] tabular-nums">
                        Terkumpul:{' '}
                        <strong className="text-[#1F1A17]">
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
                        className="inline-flex items-center gap-1 bg-[#316B4E] hover:bg-[#25523B] text-white text-xs font-semibold px-2.5 py-1.5 rounded-lg transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Setoran
                      </button>
                    </div>
                  </div>

                  {/* Tall Vertical Forest Green Progress Meter */}
                  <div className="col-span-3 bg-[#FAF5F0] p-2 flex flex-col justify-end relative">
                    <div className="w-full h-full min-h-[200px] bg-white border border-[#CBB8AC] rounded-sm overflow-hidden flex flex-col justify-end relative">
                      <div
                        className="w-full bg-[#3B6B52] transition-all duration-500"
                        style={{ height: `${clampedPct}%` }}
                      />
                      <span
                        className={`absolute inset-x-0 bottom-2 text-center text-[10px] font-bold tabular-nums ${
                          clampedPct > 18 ? 'text-white' : 'text-[#1F1A17]'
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
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FAF5F0] border border-[#6E5D53] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md overflow-hidden shadow-xl">
            <div className="bg-[#D7BBA8] border-b border-[#6E5D53] px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Tambah Target Tabungan</h3>
              <button
                type="button"
                onClick={() => setNewGoalOpen(false)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGoal} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nama Target
                </label>
                <input
                  type="text"
                  required
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="Contoh: Laptop ROG / Dana Darurat"
                  className="w-full bg-white border border-[#CBB8AC] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#316B4E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Nominal Target (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#6B5B52]">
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
                    className="w-full bg-white border border-[#CBB8AC] rounded-lg pl-9 pr-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-[#316B4E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Foto Barang/Target (Opsional)
                </label>
                <label className="w-full border border-dashed border-[#6E5D53] bg-white rounded-xl p-3 flex items-center justify-center gap-2 text-xs font-medium text-[#4A3F39] cursor-pointer hover:bg-[#F3E6DD]/40">
                  <ImagePlus className="w-4 h-4 text-[#316B4E]" />
                  {goalImg ? 'Foto dipilih (ketuk untuk ganti)' : 'Pilih gambar dari perangkat'}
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
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewGoalOpen(false)}
                  className="flex-1 bg-[#F3E6DD] border border-[#CBB8AC] text-xs font-semibold py-2.5 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#316B4E] text-white text-xs font-semibold py-2.5 rounded-xl"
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
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-[#FAF5F0] border border-[#6E5D53] rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm overflow-hidden shadow-xl">
            <div className="bg-[#D7BBA8] border-b border-[#6E5D53] px-4 py-3 flex items-center justify-between">
              <h3 className="text-sm font-bold">Tambah Setoran Goal</h3>
              <button
                type="button"
                onClick={() => setDepositGoalId(null)}
                className="p-1 rounded-full hover:bg-black/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddDeposit} className="p-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Tanggal Setor
                </label>
                <input
                  type="date"
                  required
                  value={depDate}
                  onChange={(e) => setDepDate(e.target.value)}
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
                    value={depAmountRaw}
                    onChange={(e) => {
                      const num = parseCurrencyString(e.target.value);
                      setDepAmountRaw(num > 0 ? formatInputThousands(num) : '');
                    }}
                    placeholder="1.000.000"
                    className="w-full bg-white border border-[#CBB8AC] rounded-lg pl-9 pr-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-[#316B4E]"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDepositGoalId(null)}
                  className="flex-1 bg-[#F3E6DD] border border-[#CBB8AC] text-xs font-semibold py-2.5 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-[#316B4E] text-white text-xs font-semibold py-2.5 rounded-xl"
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

