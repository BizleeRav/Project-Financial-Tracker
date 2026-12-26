import type { User } from '@supabase/supabase-js';
import type {
  AppState,
  CategoryConfig,
  GoalItem,
  MonthPeriodData,
} from '../types/finance';
import { supabase } from './supabase';

export interface SyncedFinancialPayload {
  schemaVersion: 1;
  categories: CategoryConfig;
  selectedMonth: number;
  selectedYear: number;
  periods: Record<string, MonthPeriodData>;
  goals: GoalItem[];
  updatedAt: string;
}

export interface CloudStateRecord {
  payload: SyncedFinancialPayload;
  updatedAt: string;
  updatedByDevice: string;
}

export function extractSyncPayload(
  state: AppState,
  updatedAt = new Date().toISOString()
): SyncedFinancialPayload {
  return {
    schemaVersion: 1,
    categories: state.categories,
    selectedMonth: state.selectedMonth,
    selectedYear: state.selectedYear,
    periods: state.periods,
    goals: state.goals,
    updatedAt,
  };
}

export function isValidSyncedPayload(
  raw: unknown
): raw is SyncedFinancialPayload {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj.schemaVersion === 1 &&
    typeof obj.categories === 'object' &&
    obj.categories !== null &&
    typeof obj.periods === 'object' &&
    obj.periods !== null &&
    Array.isArray(obj.goals)
  );
}

export function mergeCloudPayloadIntoState(
  local: AppState,
  cloud: SyncedFinancialPayload
): AppState {
  return {
    ...local,
    schemaVersion: 1,
    // Keep device-local identity, name, theme, and update settings untouched
    profile: {
      ...local.profile,
      hasCompletedOnboarding: true,
    },
    categories: cloud.categories,
    selectedMonth: cloud.selectedMonth,
    selectedYear: cloud.selectedYear,
    periods: cloud.periods,
    goals: cloud.goals,
  };
}

export function getSyncSignature(state: AppState): string {
  return JSON.stringify({
    categories: state.categories,
    selectedMonth: state.selectedMonth,
    selectedYear: state.selectedYear,
    periods: state.periods,
    goals: state.goals,
  });
}

export async function getCurrentCloudUser(): Promise<User | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: User | null; error: string | null }> {
  if (!supabase) {
    return { user: null, error: 'Cloud Sync belum dikonfigurasi.' };
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    return { user: null, error: translateAuthError(error.message) };
  }
  return { user: data.user, error: null };
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<{
  user: User | null;
  needsEmailConfirmation: boolean;
  error: string | null;
}> {
  if (!supabase) {
    return {
      user: null,
      needsEmailConfirmation: false,
      error: 'Cloud Sync belum dikonfigurasi.',
    };
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });
  if (error) {
    return {
      user: null,
      needsEmailConfirmation: false,
      error: translateAuthError(error.message),
    };
  }
  const needsEmailConfirmation = Boolean(data.user && !data.session);
  return {
    user: data.user,
    needsEmailConfirmation,
    error: null,
  };
}

export async function signOutCloud(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchCloudState(
  userId: string
): Promise<CloudStateRecord | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('user_financial_states')
    .select('payload, updated_at, updated_by_device')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data || !isValidSyncedPayload(data.payload)) {
    return null;
  }

  return {
    payload: data.payload,
    updatedAt: String(data.updated_at || data.payload.updatedAt),
    updatedByDevice: String(data.updated_by_device || ''),
  };
}

export async function pushCloudState(
  userId: string,
  state: AppState
): Promise<{ updatedAt: string }> {
  if (!supabase) {
    throw new Error('Cloud Sync belum dikonfigurasi.');
  }
  const updatedAt = new Date().toISOString();
  const payload = extractSyncPayload(state, updatedAt);

  const { error } = await supabase.from('user_financial_states').upsert(
    {
      user_id: userId,
      payload,
      updated_at: updatedAt,
      updated_by_device: state.profile.deviceId,
    },
    { onConflict: 'user_id' }
  );

  if (error) {
    throw new Error(error.message);
  }
  return { updatedAt };
}

export function subscribeCloudState(
  userId: string,
  currentDeviceId: string,
  onRemoteUpdate: (payload: SyncedFinancialPayload, updatedAt: string) => void
): () => void {
  if (!supabase) return () => undefined;

  const client = supabase;
  const channel = client
    .channel(`moneta-sync-${userId}-${Math.random().toString(36).slice(2, 7)}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'user_financial_states',
        filter: `user_id=eq.${userId}`,
      },
      (event) => {
        const row = event.new as
          | {
              payload?: unknown;
              updated_at?: string;
              updated_by_device?: string;
            }
          | undefined;
        if (!row || !row.payload) return;
        if (row.updated_by_device === currentDeviceId) return;
        if (!isValidSyncedPayload(row.payload)) return;

        onRemoteUpdate(
          row.payload,
          String(row.updated_at || row.payload.updatedAt)
        );
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Email atau password salah.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum dikonfirmasi. Cek kotak masuk email Anda terlebih dahulu.';
  }
  if (lower.includes('user already registered')) {
    return 'Email sudah terdaftar. Silakan gunakan tab Masuk.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password minimal 6 karakter.';
  }
  return message;
}
