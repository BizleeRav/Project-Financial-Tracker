import { Capacitor, registerPlugin } from '@capacitor/core';
import { APP_VERSION, GITHUB_OWNER, GITHUB_REPO } from '../constants/defaults';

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
  currentVersion: string;
  latestVersion: string;
  releaseNotes: string;
  apkUrl: string | null;
  apkName: string | null;
  htmlUrl: string | null;
  errorMessage?: string;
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
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await NativeAppUpdater.getAppVersion();
      if (info?.versionName) return info.versionName;
    } catch {
      // Fallback to constant
    }
  }
  return APP_VERSION;
}

export async function checkForGitHubUpdate(): Promise<UpdateCheckResult> {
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
        currentVersion,
        latestVersion: currentVersion,
        releaseNotes: '',
        apkUrl: null,
        apkName: null,
        htmlUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
      };
    }

    if (!res.ok) {
      return {
        status: 'error',
        currentVersion,
        latestVersion: currentVersion,
        releaseNotes: '',
        apkUrl: null,
        apkName: null,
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

    const latestVersion = (data.tag_name || data.name || currentVersion).replace(
      /^v/i,
      ''
    );
    const apkAsset = data.assets?.find((a) =>
      a.name.toLowerCase().endsWith('.apk')
    );
    const hasNewer = compareVersions(latestVersion, currentVersion) > 0;

    return {
      status: hasNewer ? 'update_available' : 'up_to_date',
      currentVersion,
      latestVersion,
      releaseNotes: data.body || '',
      apkUrl: apkAsset?.browser_download_url ?? null,
      apkName: apkAsset?.name ?? `GioPlanner-v${latestVersion}.apk`,
      htmlUrl:
        data.html_url ??
        `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion,
      latestVersion: currentVersion,
      releaseNotes: '',
      apkUrl: null,
      apkName: null,
      htmlUrl: null,
      errorMessage:
        err instanceof Error
          ? err.message
          : 'Tidak dapat terhubung ke GitHub (cek koneksi internet).',
    };
  }
}

export async function downloadAndInstallApk(
  apkUrl: string,
  fileName: string,
  onProgress?: (event: DownloadProgressEvent) => void
): Promise<{
  started?: boolean;
  needsPermission?: boolean;
  openedBrowser?: boolean;
  message?: string;
}> {
  if (!Capacitor.isNativePlatform()) {
    window.open(apkUrl, '_blank', 'noopener,noreferrer');
    return { openedBrowser: true };
  }

  let handle: { remove: () => Promise<void> } | null = null;
  if (onProgress) {
    handle = await NativeAppUpdater.addListener(
      'downloadProgress',
      onProgress
    );
  }

  try {
    return await NativeAppUpdater.downloadAndInstall({
      url: apkUrl,
      fileName,
    });
  } finally {
    if (handle) {
      await handle.remove();
    }
  }
}

