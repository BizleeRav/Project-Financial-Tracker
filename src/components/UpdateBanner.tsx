import { Download, RefreshCw, RotateCw, ShieldAlert, X } from 'lucide-react';
import { useState } from 'react';
import {
  type UpdateCheckResult,
  getPlatformLabel,
  installDownloadedDesktopUpdate,
  performAppUpdate,
} from '../utils/updater';

interface UpdateBannerProps {
  update: UpdateCheckResult;
  onDismiss: () => void;
}

export function UpdateBanner({ update, onDismiss }: UpdateBannerProps) {
  const [downloading, setDownloading] = useState(false);
  const [readyToInstall, setReadyToInstall] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (update.status !== 'update_available') return null;

  const handleInstall = async () => {
    if (readyToInstall) {
      await installDownloadedDesktopUpdate();
      return;
    }

    setDownloading(true);
    setProgress(0);
    setStatusMessage(null);

    try {
      const res = await performAppUpdate(update, (ev) => {
        setProgress(ev.progress);
      });

      if (res.readyToInstall) {
        setReadyToInstall(true);
        setStatusMessage(
          'Update siap dipasang! Klik "Restart & Pasang" untuk memperbarui aplikasi.'
        );
      } else if (res.needsPermission) {
        setStatusMessage(
          'Izinkan "Install dari sumber ini" di pengaturan Android, lalu tekan Update Sekarang lagi.'
        );
      } else if (res.openedBrowser) {
        setStatusMessage('Halaman download installer dibuka di browser.');
      } else if (res.message) {
        setStatusMessage(res.message);
      } else {
        setStatusMessage(
          'Installer dibuka. Ikuti konfirmasi untuk menyelesaikan update.'
        );
      }
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal mengunduh update.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="moneta-hero px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5">
        <RefreshCw className="w-5 h-5 shrink-0 mt-0.5 text-[#D4AF6A]" />
        <div className="text-xs sm:text-sm">
          <div className="font-bold text-white">
            Update {getPlatformLabel(update.platform)} Tersedia: v
            {update.latestVersion}{' '}
            <span className="font-normal text-white/75">
              (terpasang v{update.currentVersion})
            </span>
          </div>
          {update.releaseNotes && (
            <p className="text-xs text-white/80 line-clamp-2 mt-0.5">
              {update.releaseNotes}
            </p>
          )}
          {downloading && (
            <div className="mt-2 w-full max-w-xs">
              <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#D4AF6A] transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-[11px] text-white/85">
                Mengunduh update... {progress}%
              </span>
            </div>
          )}
          {statusMessage && (
            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-[#F5EFE4]">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-[#D4AF6A]" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 bg-[#D4AF6A] hover:bg-[#c59b5f] text-[#111A16] font-semibold text-xs px-3.5 py-2 rounded-xl transition disabled:opacity-60"
        >
          {readyToInstall ? (
            <>
              <RotateCw className="w-3.5 h-3.5" />
              Restart & Pasang
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              {downloading ? `${progress}%` : 'Update Sekarang'}
            </>
          )}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi update"
          className="p-1.5 rounded-lg text-white/80 hover:bg-white/15 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
