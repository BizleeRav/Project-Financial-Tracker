import { createDefaultState } from '../constants/defaults';
import type { AppState, DeviceProfile } from '../types/finance';

const DB_NAME = 'moneta_device_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'primary';
const DEVICE_ID_LS_KEY = 'moneta_device_id';
const BACKUP_LS_KEY = 'moneta_state_fallback';

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_LS_KEY);
    if (existing) return existing;
    const bytes = new Uint8Array(4);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 4; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
    const id = `MN-${hex}`;
    localStorage.setItem(DEVICE_ID_LS_KEY, id);
    return id;
  } catch {
    return `MN-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
  }
}

export function createInitialProfile(): DeviceProfile {
  return {
    deviceId: getOrCreateDeviceId(),
    ownerName: '',
    createdAt: new Date().toISOString(),
    autoCheckUpdate: true,
    hasCompletedOnboarding: false,
    theme: 'light',
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IDB'));
  });
}

function isValidAppState(raw: unknown): raw is AppState {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj.schemaVersion === 1 &&
    typeof obj.profile === 'object' &&
    obj.profile !== null &&
    typeof obj.categories === 'object' &&
    obj.categories !== null &&
    typeof obj.periods === 'object' &&
    obj.periods !== null &&
    Array.isArray(obj.goals)
  );
}

export async function loadAppState(): Promise<AppState> {
  try {
    const db = await openDb();
    const loaded = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (isValidAppState(loaded)) {
      return {
        ...loaded,
        profile: {
          ...loaded.profile,
          theme: loaded.profile.theme ?? 'light',
        },
      };
    }
  } catch {
    // Fallback to localStorage below
  }

  try {
    const raw = localStorage.getItem(BACKUP_LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidAppState(parsed)) {
        return {
          ...parsed,
          profile: {
            ...parsed.profile,
            theme: parsed.profile.theme ?? 'light',
          },
        };
      }
    }
  } catch {
    // Ignore parse error
  }

  return createDefaultState(createInitialProfile(), true);
}

export async function saveAppState(state: AppState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    db.close();
  } catch {
    // Try localStorage fallback if IndexedDB fails
  }

  try {
    localStorage.setItem(BACKUP_LS_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota exceeded on localStorage when large images are in IndexedDB
  }
}

export function exportStateToJson(state: AppState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Moneta',
      data: state,
    },
    null,
    2
  );
}

export function importStateFromJson(
  jsonText: string,
  currentDeviceId: string
): AppState {
  const parsed = JSON.parse(jsonText) as Record<string, unknown>;
  const candidate =
    parsed && typeof parsed === 'object' && 'data' in parsed
      ? parsed.data
      : parsed;

  if (!isValidAppState(candidate)) {
    throw new Error('Format file backup tidak valid untuk Moneta.');
  }

  return {
    ...candidate,
    profile: {
      ...candidate.profile,
      deviceId: currentDeviceId,
      hasCompletedOnboarding: true,
    },
  };
}

export function compressImageFile(
  file: File,
  maxWidth = 720
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

