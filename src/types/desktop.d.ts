export interface DesktopUpdateEvent {
  type:
    | 'checking'
    | 'available'
    | 'not-available'
    | 'progress'
    | 'downloaded'
    | 'error';
  version?: string;
  percent?: number;
  transferred?: number;
  total?: number;
  message?: string;
}

export interface MonetaDesktopBridge {
  isElectron: boolean;
  platform: string;
  getVersion: () => Promise<string>;
  checkForUpdates: () => Promise<{
    supported: boolean;
    version?: string;
    error?: string;
    reason?: string;
  }>;
  downloadUpdate: () => Promise<{ started: boolean; error?: string }>;
  installUpdate: () => Promise<void>;
  onUpdateEvent: (
    callback: (event: DesktopUpdateEvent) => void
  ) => () => void;
}

declare global {
  interface Window {
    monetaDesktop?: MonetaDesktopBridge;
  }
}

export {};
