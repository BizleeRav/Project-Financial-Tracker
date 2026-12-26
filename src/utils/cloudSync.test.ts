import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../constants/defaults';
import {
  extractSyncPayload,
  getSyncSignature,
  isValidSyncedPayload,
  mergeCloudPayloadIntoState,
} from './cloudSync';

describe('Cloud Sync payload helpers', () => {
  it('extracts financial data without leaking per-device profile fields', () => {
    const localState = createDefaultState(
      {
        deviceId: 'MN-PHONE01',
        ownerName: 'HP Axel',
        createdAt: '2026-12-01T00:00:00.000Z',
        autoCheckUpdate: true,
        hasCompletedOnboarding: true,
        theme: 'dark',
      },
      true
    );

    const payload = extractSyncPayload(localState, '2026-12-26T03:00:00.000Z');
    expect(isValidSyncedPayload(payload)).toBe(true);
    expect(payload.selectedMonth).toBe(7);
    expect(payload.selectedYear).toBe(2026);
    expect(payload.goals.length).toBe(1);
    expect('profile' in (payload as unknown as Record<string, unknown>)).toBe(
      false
    );
  });

  it('merges cloud payload while preserving local deviceId, ownerName, and theme', () => {
    const laptopState = createDefaultState(
      {
        deviceId: 'MN-LAPTOP1',
        ownerName: 'Laptop Kerja',
        createdAt: '2026-12-02T00:00:00.000Z',
        autoCheckUpdate: false,
        hasCompletedOnboarding: false,
        theme: 'light',
      },
      false
    );

    const phoneState = createDefaultState(
      {
        deviceId: 'MN-PHONE01',
        ownerName: 'HP Pribadi',
        createdAt: '2026-12-01T00:00:00.000Z',
        autoCheckUpdate: true,
        hasCompletedOnboarding: true,
        theme: 'dark',
      },
      true
    );

    const cloudPayload = extractSyncPayload(
      phoneState,
      '2026-12-26T03:05:00.000Z'
    );
    const merged = mergeCloudPayloadIntoState(laptopState, cloudPayload);

    // Local device identity preserved
    expect(merged.profile.deviceId).toBe('MN-LAPTOP1');
    expect(merged.profile.ownerName).toBe('Laptop Kerja');
    expect(merged.profile.theme).toBe('light');
    expect(merged.profile.autoCheckUpdate).toBe(false);
    expect(merged.profile.hasCompletedOnboarding).toBe(true);

    // Financial state synced from phone
    expect(merged.selectedMonth).toBe(7);
    expect(merged.selectedYear).toBe(2026);
    expect(merged.goals.length).toBe(1);
    expect(merged.periods['2026-07'].pemasukan.length).toBe(
      phoneState.periods['2026-07'].pemasukan.length
    );
    expect(getSyncSignature(merged)).toBe(getSyncSignature(phoneState));
  });
});
