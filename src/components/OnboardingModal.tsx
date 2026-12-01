import { Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';

interface OnboardingModalProps {
  deviceId: string;
  onChoose: (ownerName: string, withSampleData: boolean) => void;
}

export function OnboardingModal({ deviceId, onChoose }: OnboardingModalProps) {
  const [ownerName, setOwnerName] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF5F0] border border-[#6E5D53] rounded-2xl max-w-md w-full overflow-hidden shadow-xl">
        <div className="bg-[#D7BBA8] border-b border-[#6E5D53] px-5 py-4 text-center">
          <div className="font-script text-3xl font-bold text-[#1F1A17]">
            Gio Planner
          </div>
          <p className="text-xs text-[#3F342E] mt-0.5">
            Sistem Keuangan Anti Ribet • Data Lokal per Perangkat
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-[#F3E6DD] border border-[#CBB8AC] rounded-xl p-3 text-xs text-[#4A3F39]">
            Semua catatan keuangan tersimpan <strong>mandiri di HP/perangkat ini</strong>{' '}
            (ID Perangkat: <span className="font-semibold">{deviceId}</span>) dan
            tidak bercampur dengan perangkat lain.
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F1A17] mb-1.5">
              Nama Pengguna / Perangkat (Opsional)
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Contoh: HP Pribadi / Axel"
              className="w-full bg-white border border-[#CBB8AC] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#316B4E]"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => onChoose(ownerName.trim(), false)}
              className="w-full bg-[#316B4E] hover:bg-[#25523B] text-white font-semibold text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <UserCheck className="w-4 h-4" />
              Mulai Kosong (Data Bulan Ini)
            </button>

            <button
              type="button"
              onClick={() => onChoose(ownerName.trim(), true)}
              className="w-full bg-[#F3E6DD] hover:bg-[#ead7ca] text-[#1F1A17] border border-[#6E5D53] font-semibold text-sm py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-4 h-4 text-[#316B4E]" />
              Lihat Contoh Gio Planner (Juli 2026)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

