import { Sparkles, UserCheck } from 'lucide-react';
import { useState } from 'react';

interface OnboardingModalProps {
  deviceId: string;
  onChoose: (ownerName: string, withSampleData: boolean) => void;
}

export function OnboardingModal({ deviceId, onChoose }: OnboardingModalProps) {
  const [ownerName, setOwnerName] = useState('');

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="moneta-card max-w-md w-full shadow-2xl">
        <div className="bg-gradient-to-br from-[#134E3A] to-[#0B2E22] border-b border-[#D4AF6A]/30 px-6 py-5 text-center text-white">
          <div className="w-11 h-11 rounded-xl bg-white/10 border border-[#D4AF6A]/50 flex items-center justify-center font-display text-2xl font-bold text-[#F5EFE4] mx-auto mb-2">
            M
          </div>
          <div className="font-display text-3xl font-bold tracking-tight">
            Moneta
          </div>
          <p className="text-xs text-white/80 mt-1">
            Pelacak Keuangan Pribadi • Data Lokal per Perangkat
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-[var(--bg-subtle)] border border-[var(--border-subtle)] rounded-xl p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
            Semua catatan keuangan tersimpan{' '}
            <strong className="text-[var(--text-primary)]">
              mandiri di perangkat ini
            </strong>{' '}
            (ID Perangkat:{' '}
            <span className="font-semibold text-[var(--accent-emerald)]">
              {deviceId}
            </span>
            ) dan tidak bercampur dengan HP atau laptop lain.
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5">
              Nama Pengguna / Perangkat (Opsional)
            </label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="Contoh: Laptop Kerja / HP Pribadi"
              className="w-full moneta-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => onChoose(ownerName.trim(), false)}
              className="w-full moneta-btn-primary text-sm py-3 px-4 flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              Mulai Kosong (Data Bulan Ini)
            </button>

            <button
              type="button"
              onClick={() => onChoose(ownerName.trim(), true)}
              className="w-full moneta-btn-secondary text-sm py-3 px-4 flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4 text-[var(--accent-gold)]" />
              Lihat Contoh Data (Juli 2026)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
