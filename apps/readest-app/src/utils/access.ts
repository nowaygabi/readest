import { jwtDecode } from 'jwt-decode';
import { supabase } from '@/utils/supabase';
import { UserPlan } from '@/types/quota';
import {
  DEFAULT_DAILY_TRANSLATION_QUOTA,
  DEFAULT_DAILY_TTS_QUOTA,
  DEFAULT_STORAGE_QUOTA,
} from '@/services/constants';
import { isWebAppPlatform } from '@/services/environment';
import { getDailyUsage } from '@/services/translators/dailyUsage';
import { getRuntimeConfig } from '@/services/runtimeConfig';

interface Token {
  plan: UserPlan;
  storage_usage_bytes: number;
  storage_purchased_bytes: number;
  customization_purchased: boolean;
  [key: string]: string | number | boolean;
}

export const getSubscriptionPlan = (token: string): UserPlan => {
  const data = jwtDecode<Token>(token) || {};
  return data['plan'] || 'free';
};

export const getUserProfilePlan = (token: string): UserPlan => {
  const data = jwtDecode<Token>(token) || {};
  let plan = data['plan'] || 'free';
  if (plan === 'free') {
    const purchasedQuota = data['storage_purchased_bytes'] || 0;
    if (purchasedQuota > 0) {
      plan = 'purchase';
    }
  }
  return plan;
};

/**
 * Legacy plan list retained for structured API compatibility.
 * The Ultimate fork does not enforce this plan gate: email-in is available
 * to every authenticated account, while sender allowlists and inbox limits
 * remain active anti-abuse controls.
 */
export const EMAIL_IN_PLANS: readonly UserPlan[] = ['plus', 'pro', 'purchase'];

export const isEmailInPlan = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  isCustomizationAllowed(plan, customizationPurchased);

/**
 * Legacy plan list for third-party cloud sync. The Ultimate fork exposes
 * WebDAV, Google Drive, S3, OneDrive and iCloud configuration to every account.
 */
export const CLOUD_SYNC_PLANS: readonly UserPlan[] = ['plus', 'pro', 'purchase'];

export const isCloudSyncInPlan = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  isCustomizationAllowed(plan, customizationPurchased);

/**
 * Master switch for the third-party cloud-sync paywall. It stays off in
 * the Ultimate fork; personal cloud providers are available to every account.
 * Backend authentication and provider-specific permissions still apply.
 */
export const CLOUD_SYNC_REQUIRES_PREMIUM = false;

/**
 * Whether third-party cloud sync is available for a plan. Falls back to the
 * {@link isCloudSyncInPlan} paywall while {@link CLOUD_SYNC_REQUIRES_PREMIUM}
 * is on; flipping the switch off ungates every plan.
 */
export const isCloudSyncAllowed = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  !CLOUD_SYNC_REQUIRES_PREMIUM || isCloudSyncInPlan(plan, customizationPurchased);

/**
 * Legacy plan list for offline TTS caching. The explicit local download
 * controls are available to every account in the Ultimate fork.
 */
export const TTS_CACHE_PLANS: readonly UserPlan[] = ['plus', 'pro', 'purchase'];

export const isTTSCacheInPlan = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  isCustomizationAllowed(plan, customizationPurchased);

/**
 * Master switch for the offline-audio paywall. It stays off in the Ultimate
 * fork; local cache controls are available to every account.
 */
export const TTS_CACHE_REQUIRES_PREMIUM = false;

export const isTTSCacheAllowed = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  !TTS_CACHE_REQUIRES_PREMIUM || isTTSCacheInPlan(plan, customizationPurchased);

/**
 * Offline Audiobookshelf downloads store media locally and are available
 * to every account in the Ultimate fork. The ABS server's own authorization
 * and media availability still apply.
 */
export const isAbsOfflineInPlan = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  isCustomizationAllowed(plan, customizationPurchased);

/**
 * Master switch for the offline-download paywall, mirroring
 * {@link TTS_CACHE_REQUIRES_PREMIUM}. Flipping it off ungates every plan.
 */
export const ABS_OFFLINE_REQUIRES_PREMIUM = false;

export const isAbsOfflineAllowed = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  !ABS_OFFLINE_REQUIRES_PREMIUM || isAbsOfflineInPlan(plan, customizationPurchased);

/**
 * Master switch for the Anki paywall. It stays off in the Ultimate fork;
 * local Anki export/import actions are available to every account.
 */
export const ANKI_REQUIRES_PREMIUM = false;

export const isAnkiAllowed = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  !ANKI_REQUIRES_PREMIUM || isCustomizationAllowed(plan, customizationPurchased);

/**
 * Legacy plan list for Nearby BookDrop pairing. Trusted-device pairing is
 * available to every account in the Ultimate fork; transfer confirmation and
 * the existing local-device trust controls remain in place.
 */
export const NEARBY_PAIRING_PLANS: readonly UserPlan[] = ['plus', 'pro', 'purchase'];

export const isNearbyPairingInPlan = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  isCustomizationAllowed(plan, customizationPurchased);

/**
 * Master switch for the pairing paywall. It stays off in the Ultimate fork.
 * Existing pairing records and per-transfer safety controls are preserved.
 */
export const NEARBY_PAIRING_REQUIRES_PREMIUM = false;

export const isNearbyPairingAllowed = (plan: UserPlan, customizationPurchased: boolean): boolean =>
  !NEARBY_PAIRING_REQUIRES_PREMIUM || isNearbyPairingInPlan(plan, customizationPurchased);

/**
 * Whether the account has bought the Full Customization unlock, as minted into
 * the access token by `custom_access_token_hook`. Absent on tokens issued
 * before the claim existed, which reads as not purchased.
 */
export const getCustomizationPurchased = (token: string): boolean => {
  const data = jwtDecode<Token>(token) || {};
  return data['customization_purchased'] === true;
};

/**
 * Plans that carry the premium feature set without a separate purchase.
 *
 * `purchase` is deliberately absent. {@link getUserProfilePlan} reports it for
 * anyone holding ANY one-time purchase, which is how a storage add-on
 * presents, so including it would hand every premium feature to a buyer who
 * only wanted more space.
 */
export const PREMIUM_PLANS: readonly UserPlan[] = ['plus', 'pro'];

/**
 * Self-hosted deployments unlock every premium feature, signed in or not.
 * There is no store to buy from, and the operator already runs the
 * infrastructure the paywall exists to fund. Read from the runtime config in
 * the browser, and straight from the environment on the server where the
 * window-injected config does not exist.
 */
export const isSelfHosted = (): boolean =>
  getRuntimeConfig()?.selfHosted === true ||
  // `??` would stop at an empty string, so an explicitly blank SELF_HOSTED
  // would mask NEXT_PUBLIC_SELF_HOSTED. `||` falls through on empty too.
  (process.env['SELF_HOSTED'] || process.env['NEXT_PUBLIC_SELF_HOSTED']) === 'true';

/**
 * Central client-side feature gate. The Ultimate fork returns true for all
 * plans and purchase states. This does not override authentication, backend
 * authorization, storage/usage quotas, or paid third-party service limits.
 */
export const isCustomizationAllowed = (_plan: UserPlan, _customizationPurchased: boolean): boolean => true;

/**
 * Device limit for account sign-in. The Ultimate fork has no client-side
 * device-count limit; backend account-security rules remain independent.
 */
export const getDeviceLimit = (_token: string): number | null => null;

/**
 * Custom translators use the reader's own endpoint/key and are available
 * to every account in the Ultimate fork. The user remains responsible for
 * their provider's authentication, availability and usage costs.
 */
export const isCustomTranslatorAllowed = (_token: string | null | undefined): boolean => true;

/**
 * Custom TTS services (the user's own OpenAI-compatible speech endpoint) are
 * premium on the same terms as custom translators: requests go straight from
 * the device, so this is a client-side gate.
 */
export const isCustomTTSAllowed = isCustomTranslatorAllowed;

export const STORAGE_QUOTA_GRACE_BYTES = 10 * 1024 * 1024; // 10 MB grace

export const getStoragePlanData = (token: string) => {
  const data = jwtDecode<Token>(token) || {};
  const plan = data['plan'] || 'free';
  const usage = data['storage_usage_bytes'] || 0;
  const purchasedQuota = data['storage_purchased_bytes'] || 0;
  const runtimeConfig = getRuntimeConfig();
  const fixedQuota =
    runtimeConfig?.storageFixedQuota ?? parseInt(process.env['STORAGE_FIXED_QUOTA'] ?? '0');
  const planQuota = fixedQuota || DEFAULT_STORAGE_QUOTA[plan] || DEFAULT_STORAGE_QUOTA['free'];
  const quota = planQuota + purchasedQuota;

  return {
    plan,
    usage,
    quota,
  };
};

export const getTranslationQuota = (plan: UserPlan): number => {
  const runtimeConfig = getRuntimeConfig();
  const fixedQuota =
    runtimeConfig?.translationFixedQuota ?? parseInt(process.env['TRANSLATION_FIXED_QUOTA'] ?? '0');
  return (
    fixedQuota || DEFAULT_DAILY_TRANSLATION_QUOTA[plan] || DEFAULT_DAILY_TRANSLATION_QUOTA['free']
  );
};

/**
 * Billing tiers for the hosted Readest Voice service. The client-side
 * entitlement gate is open in Ultimate, but synthesis remains separately
 * metered by {@link getTTSQuota}; free and lifetime accounts currently have
 * zero hosted synthesis quota unless the deployment config overrides it.
 */
export const TTS_PLANS: readonly UserPlan[] = ['plus', 'pro'];

export const isTTSInPlan = (_plan: UserPlan): boolean => true;

/** Voice-tier entitlement is open in Ultimate; service quotas remain separate. */
export const isVoiceTierInPlan = (_tier: 'plus' | 'pro', _plan: UserPlan): boolean => true;

export const getTTSQuota = (plan: UserPlan): number => {
  const fixedQuota = parseInt(process.env['TTS_FIXED_QUOTA'] ?? '0');
  return fixedQuota || DEFAULT_DAILY_TTS_QUOTA[plan] || 0;
};

export const getTranslationPlanData = (token: string) => {
  const data = jwtDecode<Token>(token) || {};
  const plan: UserPlan = data['plan'] || 'free';
  const usage = getDailyUsage() || 0;
  const quota = getTranslationQuota(plan);

  return {
    plan,
    usage,
    quota,
  };
};

export const getDailyTranslationPlanData = (token: string) => {
  const data = jwtDecode<Token>(token) || {};
  const plan = data['plan'] || 'free';
  const quota = getTranslationQuota(plan);

  return {
    plan,
    quota,
  };
};

export const getAccessToken = async (): Promise<string | null> => {
  // In browser context there might be two instances of supabase one in the app route
  // and the other in the pages route, and they might have different sessions
  // making the access token invalid for API calls. In that case we should use localStorage.
  if (isWebAppPlatform()) {
    return localStorage.getItem('token') ?? null;
  }
  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token ?? null;
};

/**
 * The token of the account the app shows as signed in, for the plan claims of
 * client-side premium gates (the same token `useAuth()` hands the translator
 * popup). AuthContext keeps it through offline spells and login-server
 * outages, while {@link getAccessToken} returns null once the session expires
 * and can't refresh (#7827). It may be expired, so never send it to a server.
 */
export const getSignedInToken = (): string | null => localStorage.getItem('token');

export const getUserID = async (): Promise<string | null> => {
  if (isWebAppPlatform()) {
    const user = localStorage.getItem('user') ?? '{}';
    return JSON.parse(user).id ?? null;
  }
  const { data } = await supabase.auth.getSession();
  return data?.session?.user?.id ?? null;
};

export const validateUserAndToken = async (authHeader: string | null | undefined) => {
  if (!authHeader) return {};

  const token = authHeader.replace('Bearer ', '');
  // getClaims verifies asymmetric (ES256) tokens locally against the cached JWKS, so API
  // routes skip a GET /auth/v1/user round trip per request. HS256 tokens (legacy secret,
  // self-hosted) still fall back to getUser inside getClaims.
  try {
    const { data, error } = await supabase.auth.getClaims(token);
    const claims = data?.claims;
    // The anon and service-role keys are JWTs too.
    if (error || claims?.role !== 'authenticated' || !claims.sub) return {};
    return { user: { id: claims.sub, email: claims.email }, token };
  } catch {
    // getClaims throws, rather than returns, an error for expired tokens.
    return {};
  }
};
