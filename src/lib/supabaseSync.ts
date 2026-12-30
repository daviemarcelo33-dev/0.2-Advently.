import type {
  AppearanceSettings,
  ContentCategory,
  CopyrightClaim,
  SupportCase,
  UserProfile,
  VerificationRequest,
} from '../types/advently';
import {filterVisibleFollowingIds, isOfficialAccountRef} from './officialAccount';
import {getSupabaseClient} from './supabase';

export async function syncProfileToSupabase(profile: UserProfile): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb || !profile.isAuthenticated) return;

  await sb.from('profiles').upsert({
    id: profile.id,
    handle: profile.handle,
    display_name: profile.displayName,
    bio: profile.bio,
    region: profile.region,
    home_church: profile.homeChurch,
    ...(profile.phoneNumber ? {phone_number: profile.phoneNumber} : {}),
    ...(profile.phoneChannel ? {phone_channel: profile.phoneChannel} : {}),
    streak_days: profile.streakDays,
    last_devotional_date: profile.lastDevotionalDate,
    updated_at: new Date().toISOString(),
  });
}

export interface RemoteOwnProfile {
  handle?: string;
  displayName?: string;
  bio?: string;
  region?: string;
  homeChurch?: string;
  role?: 'member' | 'creator' | 'community_admin' | 'moderator' | 'admin';
  isOfficial?: boolean;
  verificationStatus?: 'unverified' | 'pending' | 'verified' | 'expired' | 'rejected';
  verificationExpiresAt?: string | null;
  followerCount?: number;
  phoneNumber?: string;
  phoneChannel?: 'sms' | 'whatsapp';
  phoneVerified?: boolean;
  phoneVerifiedAt?: string | null;
}

export async function fetchOwnProfileFromSupabase(userId: string): Promise<RemoteOwnProfile | null> {
  const sb = getSupabaseClient();
  if (!sb || !userId) return null;

  try {
    const {data, error} = await sb
      .from('profiles')
      .select(
        'handle,display_name,bio,region,home_church,role,is_official,verification_status,verification_expires_at,follower_count,phone_number,phone_channel,phone_verified,phone_verified_at'
      )
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return null;
    const rawHandle = typeof data.handle === 'string' ? data.handle.trim() : undefined;
    return {
      handle: rawHandle ? (rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`) : undefined,
      displayName: data.display_name || undefined,
      bio: data.bio || undefined,
      region: data.region || undefined,
      homeChurch: data.home_church || undefined,
      role: data.role || undefined,
      isOfficial: Boolean(data.is_official),
      verificationStatus: data.verification_status || undefined,
      verificationExpiresAt: data.verification_expires_at ?? null,
      followerCount: typeof data.follower_count === 'number' ? data.follower_count : undefined,
      phoneNumber: data.phone_number || undefined,
      phoneChannel: data.phone_channel === 'whatsapp' ? 'whatsapp' : data.phone_channel === 'sms' ? 'sms' : undefined,
      phoneVerified: Boolean(data.phone_verified),
      phoneVerifiedAt: data.phone_verified_at ?? null,
    };
  } catch {
    return null;
  }
}

export async function syncThemePrefsToSupabase(userId: string, prefs: AppearanceSettings): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  await sb.from('theme_preferences').upsert({
    user_id: userId,
    mode: prefs.mode,
    palette: prefs.palette,
    custom_primary: prefs.customPrimary,
    custom_accent: prefs.customAccent,
    text_scale: prefs.textScale,
    feed_density: prefs.feedDensity,
    nav_style: prefs.navStyle,
    reduced_motion: prefs.reducedMotion,
    high_contrast: prefs.highContrast,
    updated_at: new Date().toISOString(),
  });
}

export async function createPostInSupabase(
  authorId: string,
  input: {title?: string; body: string; category: Exclude<ContentCategory, 'All'>; scriptureRef?: string}
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  await sb.from('posts').insert({
    author_id: authorId,
    category: input.category,
    title: input.title || null,
    body: input.body,
    scripture_ref: input.scriptureRef || null,
    visibility: 'public',
  });
}

export async function createStudyNoteInSupabase(
  userId: string,
  scriptureRef: string,
  title: string,
  content: string
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  await sb.from('study_notes').insert({
    user_id: userId,
    scripture_ref: scriptureRef,
    title,
    content,
  });
}

export async function submitVerificationToSupabase(
  userId: string,
  req: Omit<VerificationRequest, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  await sb.from('verification_requests').insert({
    user_id: userId,
    applicant_type: req.applicantType,
    organization: req.organization,
    evidence_summary: req.evidenceSummary,
    supporting_url: req.supportingUrl || null,
  });
}

export async function submitSupportCaseToSupabase(
  userId: string | null,
  item: Omit<SupportCase, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  await sb.from('support_cases').insert({
    user_id: userId,
    category: item.category,
    subject: item.subject,
    description: item.description,
    priority: item.priority,
  });
}

export async function submitCopyrightClaimToSupabase(
  claimantId: string,
  claim: Omit<CopyrightClaim, 'id' | 'status' | 'createdAt'>
): Promise<void> {
  const sb = getSupabaseClient();
  if (!sb) return;

  await sb.from('copyright_claims').insert({
    claimant_id: claimantId,
    work_title: claim.workTitle,
    target_ref: claim.targetRef,
    claim_type: claim.claimType,
    statement: claim.statement,
  });
}

export interface OfficialFollowSyncResult {
  ok: boolean;
  officialAccountId: string | null;
  followerCount: number | null;
  isOfficial?: boolean;
  migrationRequired?: boolean;
}

/**
 * Ensures the currently authenticated Supabase user permanently follows the
 * official ADVENTLY account (idempotent, hidden via is_auto_hidden = true).
 * Attempts server-verified /api/follows/ensure-official first so any
 * server-side SUPABASE_SERVICE_ROLE_KEY path is respected, then falls back
 * to the caller-scoped SECURITY DEFINER RPC ensure_official_follow().
 */
export async function ensureOfficialFollowInSupabase(): Promise<OfficialFollowSyncResult> {
  const sb = getSupabaseClient();
  if (!sb) return {ok: false, officialAccountId: null, followerCount: null};

  try {
    const {data: sessData} = await sb.auth.getSession();
    const accessToken = sessData.session?.access_token;
    if (!accessToken) return {ok: false, officialAccountId: null, followerCount: null};

    try {
      const apiRes = await fetch('/api/follows/ensure-official', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });
      if (apiRes.ok) {
        const body = (await apiRes.json()) as {
          ok?: boolean;
          officialAccountId?: string | null;
          isOfficial?: boolean;
          followerCount?: number;
          migrationRequired?: boolean;
        };
        if (body.ok || body.migrationRequired) {
          return {
            ok: Boolean(body.ok),
            officialAccountId: body.officialAccountId || null,
            isOfficial: Boolean(body.isOfficial),
            followerCount: typeof body.followerCount === 'number' ? body.followerCount : null,
            migrationRequired: body.migrationRequired,
          };
        }
      }
    } catch {
      // Fall through to direct RPC call
    }

    const {data, error} = await sb.rpc('ensure_official_follow');
    if (error) {
      return {ok: false, officialAccountId: null, followerCount: null, migrationRequired: true};
    }
    const payload = data as {
      ok?: boolean;
      official_account_id?: string | null;
      is_official?: boolean;
      follower_count?: number;
    } | null;
    return {
      ok: Boolean(payload?.ok),
      officialAccountId: payload?.official_account_id || null,
      isOfficial: Boolean(payload?.is_official),
      followerCount: typeof payload?.follower_count === 'number' ? payload.follower_count : null,
    };
  } catch {
    return {ok: false, officialAccountId: null, followerCount: null};
  }
}

export async function fetchVisibleFollowingFromSupabase(
  userId: string,
  dynamicOfficialId?: string | null
): Promise<string[] | null> {
  const sb = getSupabaseClient();
  if (!sb || !userId) return null;

  try {
    const {data: rpcRows, error: rpcErr} = await sb.rpc('get_my_visible_following');
    if (!rpcErr && Array.isArray(rpcRows)) {
      return filterVisibleFollowingIds(
        rpcRows.map((r: {following_id: string}) => r.following_id),
        dynamicOfficialId
      );
    }

    const {data, error} = await sb
      .from('follows')
      .select('following_id')
      .eq('follower_id', userId)
      .eq('is_auto_hidden', false);
    if (error || !Array.isArray(data)) return null;
    return filterVisibleFollowingIds(
      data.map((r: {following_id: string}) => r.following_id),
      dynamicOfficialId
    );
  } catch {
    return null;
  }
}

export async function fetchOfficialAccountStatsFromSupabase(): Promise<{
  officialAccountId: string | null;
  handle: string;
  displayName: string;
  followerCount: number | null;
  configured: boolean;
}> {
  try {
    const res = await fetch('/api/official-account/status');
    if (res.ok) {
      const data = (await res.json()) as {
        configured?: boolean;
        officialAccountId?: string | null;
        handle?: string;
        displayName?: string;
        followerCount?: number;
      };
      return {
        officialAccountId: data.officialAccountId || null,
        handle: data.handle || '@_.skilloo._',
        displayName: data.displayName || 'ADVENTLY Official',
        followerCount: typeof data.followerCount === 'number' ? data.followerCount : null,
        configured: Boolean(data.configured),
      };
    }
  } catch {
    // ignore and return empty
  }
  return {
    officialAccountId: null,
    handle: '@_.skilloo._',
    displayName: 'ADVENTLY Official',
    followerCount: null,
    configured: false,
  };
}

export async function toggleFollowInSupabase(
  followerId: string,
  targetId: string,
  shouldFollow: boolean,
  dynamicOfficialId?: string | null
): Promise<boolean> {
  const sb = getSupabaseClient();
  if (!sb || !followerId || !targetId) return false;
  if (isOfficialAccountRef(targetId, dynamicOfficialId)) return false;
  // Only persist UUID-to-UUID relationships to the relational follows table
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRe.test(followerId) || !uuidRe.test(targetId)) return false;

  try {
    if (shouldFollow) {
      const {error} = await sb.from('follows').upsert(
        {
          follower_id: followerId,
          following_id: targetId,
          is_auto_hidden: false,
          source: 'user',
        },
        {onConflict: 'follower_id,following_id', ignoreDuplicates: true}
      );
      return !error;
    }
    const {error} = await sb
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', targetId)
      .eq('is_auto_hidden', false);
    return !error;
  } catch {
    return false;
  }
}
