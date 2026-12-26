import { Capacitor, registerPlugin } from '@capacitor/core';
import { APP_VERSION, GITHUB_OWNER, GITHUB_REPO } from '../constants/defaults';

export type RuntimePlatform = 'android' | 'desktop' | 'web';

export interface DownloadProgressEvent {
  progress: number;
  bytesDownloaded: number;
  totalBytes: number;
}

interface AppUpdaterPlugin {
  getAppVersion(): Promise<{ versionName: string; versionCode: number }>;
  downloadAndInstall(options: {
    url: string;
    fileName: string;
  }): Promise<{
    started?: boolean;
    needsPermission?: boolean;
    message?: string;
  }>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: DownloadProgressEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const NativeAppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater');

export interface UpdateCheckResult {
  status: 'up_to_date' | 'update_available' | 'no_release' | 'error';
  platform: RuntimePlatform;
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  assetUrl: string | null;
  assetName: string | null;
  apkUrl: string | null;
  exeUrl: string | null;
  htmlUrl: string | null;
  errorMessage?: string;
}

export function getRuntimePlatform(): RuntimePlatform {
  if (typeof window !== 'undefined' && window.monetaDesktop?.isElectron) {
    return 'desktop';
  }
  if (Capacitor.isNativePlatform()) {
    return 'android';
  }
  return 'web';
}

export function isRunningLiveVercel(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('vercel.app')
  );
}

export async function refreshLiveApp(): Promise<void> {
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update()));
    } catch {
      // Abaikan error update SW, tetap reload untuk mengambil versi terbaru
    }
  }
  if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function getPlatformLabel(platform: RuntimePlatform): string {
  if (platform === 'desktop') return 'Desktop (Windows)';
  if (platform === 'android') return 'Android APK';
  return 'Web / PWA';
}

export function compareVersions(a: string, b: string): number {
  const clean = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('-')[0]
      .split('.')
      .map((n) => Number.parseInt(n, 10) || 0);
  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export async function getInstalledVersion(): Promise<string> {
  const platform = getRuntimePlatform();
  if (platform === 'desktop' && window.monetaDesktop) {
    try {
      const ver = await window.monetaDesktop.getVersion();
      if (ver) return ver;
    } catch {
      // Fallback
    }
  }
  if (platform === 'android') {
    try {
      const info = await NativeAppUpdater.getAppVersion();
      if (info?.versionName) return info.versionName;
    } catch {
      // Fallback
    }
  }
  return APP_VERSION;
}

export async function checkForGitHubUpdate(): Promise<UpdateCheckResult> {
  const platform = getRuntimePlatform();
  const currentVersion = await getInstalledVersion();
  const endpoint = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;

  try {
    const res = await fetch(endpoint, {
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
    });

    if (res.status === 404) {
      return {
        status: 'no_release',
        platform,
        currentVersion,
        latestVersion: currentVersion,
        releaseNotes: '',
        assetUrl: null,
        assetName: null,
        apkUrl: null,
        exeUrl: null,
        htmlUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
      };
    }

    if (!res.ok) {
      return {
        status: 'error',
        platform,
        currentVersion,
        latestVersion: currentVersion,
        releaseNotes: '',
        assetUrl: null,
        assetName: null,
        apkUrl: null,
        exeUrl: null,
        htmlUrl: null,
        errorMessage: `GitHub API merespons HTTP ${res.status}`,
      };
    }

    const data = (await res.json()) as {
      tag_name?: string;
      name?: string;
      body?: string;
      html_url?: string;
      assets?: Array<{
        name: string;
        browser_download_url: string;
      }>;
    };

    const latestVersion = (
      data.tag_name ||
      data.name ||
      currentVersion
    ).replace(/^v/i, '');

    const assets = data.assets ?? [];
    const apkAsset = assets.find((a) => a.name.toLowerCase().endsWith('.apk'));
    const exeAsset =
      assets.find(
        (a) =>
          a.name.toLowerCase().endsWith('.exe') &&
          a.name.toLowerCase().includes('setup')
      ) ?? assets.find((a) => a.name.toLowerCase().endsWith('.exe'));

    const matchedAsset =
      platform === 'desktop'
        ? exeAsset
        : platform === 'android'
          ? apkAsset
          : exeAsset ?? apkAsset;

    const hasNewer = compareVersions(latestVersion, currentVersion) > 0;

    return {
      status: hasNewer ? 'update_available' : 'up_to_date',
      platform,
      currentVersion,
      latestVersion,
      releaseNotes: data.body || '',
      assetUrl: matchedAsset?.browser_download_url ?? null,
      assetName:
        matchedAsset?.name ??
        (platform === 'desktop'
          ? `Moneta-Setup-${latestVersion}.exe`
          : `Moneta-v${latestVersion}.apk`),
      apkUrl: apkAsset?.browser_download_url ?? null,
      exeUrl: exeAsset?.browser_download_url ?? null,
      htmlUrl:
        data.html_url ??
        `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
    };
  } catch (err) {
    return {
      status: 'error',
      platform,
      currentVersion,
      latestVersion: currentVersion,
      releaseNotes: '',
      assetUrl: null,
      assetName: null,
      apkUrl: null,
      exeUrl: null,
      htmlUrl: null,
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke GitHub (cek koneksi internet).',
    };
  }
}

export interface PerformUpdateOutcome {
  started?: boolean;
  needsPermission?: boolean;
  readyToInstall?: boolean;
  openedBrowser?: boolean;
  message?: string;
}

export async function performAppUpdate(
  update: UpdateCheckResult,
  onProgress?: (event: DownloadProgressEvent) => void
): Promise<PerformUpdateOutcome> {
  const platform = getRuntimePlatform();

  if (platform === 'desktop' && window.monetaDesktop) {
    const bridge = window.monetaDesktop;
    let unsub: (() => void) | undefined = undefined;

    try {
      const outcome = await new Promise<PerformUpdateOutcome>((resolve) => {
        let settled = false;
        const finish = (val: PerformUpdateOutcome) => {
          if (settled) return;
          settled = true;
          resolve(val);
        };

        const unsubscribe = bridge.onUpdateEvent((ev) => {
          if (ev.type === 'progress') {
            onProgress?.({
              progress: ev.percent ?? 0,
              bytesDownloaded: ev.transferred ?? 0,
              totalBytes: ev.total ?? 0,
            });
          } else if (ev.type === 'downloaded') {
            finish({ readyToInstall: true });
          } else if (ev.type === 'error') {
            finish({ message: ev.message || 'Auto-updater error' });
          }
        });
        unsub = unsubscribe;

        bridge.checkForUpdates().then((checkRes) => {
          if (!checkRes.supported || checkRes.error) {
            finish({ message: checkRes.error || checkRes.reason });
            return;
          }
          bridge.downloadUpdate().then((dlRes) => {
            if (!dlRes.started) {
              finish({ message: dlRes.error || 'Gagal mengunduh update' });
            }
          });
        });
      });

      if (outcome.readyToInstall) {
        return outcome;
      }

      // Fallback: open .exe or GitHub Release page in default browser
      const fallbackUrl = update.exeUrl || update.assetUrl || update.htmlUrl;
      if (fallbackUrl) {
        window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
        return { openedBrowser: true };
      }
      return outcome;
    } finally {
      if (typeof unsub === 'function') {
        (unsub as () => void)();
      }
    }
  }

  const targetUrl = update.assetUrl || update.htmlUrl;
  if (!targetUrl) {
    return { message: 'Link unduhan rilis tidak tersedia.' };
  }

  if (platform === 'android' && update.assetUrl) {
    let handle: { remove: () => Promise<void> } | null = null;
    if (onProgress) {
      handle = await NativeAppUpdater.addListener(
        'downloadProgress',
        onProgress
      );
    }
    try {
      return await NativeAppUpdater.downloadAndInstall({
        url: update.assetUrl,
        fileName:
          update.assetName || `Moneta-v${update.latestVersion}.apk`,
      });
    } finally {
      if (handle) {
        await handle.remove();
      }
    }
  }

  window.open(targetUrl, '_blank', 'noopener,noreferrer');
  return { openedBrowser: true };
}

export async function installDownloadedDesktopUpdate(): Promise<void> {
  if (window.monetaDesktop?.isElectron) {
    await window.monetaDesktop.installUpdate();
  }
}
