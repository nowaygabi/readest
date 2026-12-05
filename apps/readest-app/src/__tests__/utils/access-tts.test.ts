// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTTSQuota, isTTSInPlan, isVoiceTierInPlan, TTS_PLANS } from '@/utils/access';

describe('TTS plan gating', () => {
  it('unlocks TTS and all voice tiers for every plan', () => {
    expect(TTS_PLANS).toEqual(['plus', 'pro']);
    expect(isTTSInPlan('plus')).toBe(true);
    expect(isTTSInPlan('pro')).toBe(true);
    expect(isTTSInPlan('free')).toBe(true);
    expect(isTTSInPlan('purchase')).toBe(true);
  });
});

describe('isVoiceTierInPlan', () => {
  it('unlocks both voice tiers for every plan', () => {
    expect(
      ['free', 'purchase', 'plus', 'pro'].map((p) => isVoiceTierInPlan('plus', p as never)),
    ).toEqual([true, true, true, true]);
    expect(
      ['free', 'purchase', 'plus', 'pro'].map((p) => isVoiceTierInPlan('pro', p as never)),
    ).toEqual([true, true, true, true]);
  });
});

describe('getTTSQuota', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('returns per-plan daily character quotas', () => {
    expect(getTTSQuota('plus')).toBe(500_000);
    expect(getTTSQuota('pro')).toBe(1_000_000);
    expect(getTTSQuota('free')).toBe(0);
    expect(getTTSQuota('purchase')).toBe(0);
  });

  it('honors the TTS_FIXED_QUOTA env override', () => {
    vi.stubEnv('TTS_FIXED_QUOTA', '12345');
    expect(getTTSQuota('plus')).toBe(12345);
    expect(getTTSQuota('free')).toBe(12345);
  });
});
