import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const serverStartedAt = new Date().toISOString();

// Lightweight in-memory auth store (used ONLY when Supabase is not configured).
// Passwords are stored exclusively as salted scrypt hashes; session tokens are opaque random strings.
interface LocalUserRecord {
  id: string;
  email: string;
  displayName: string;
  handle: string;
  region: string;
  role: 'member' | 'admin';
  verificationStatus: 'unverified' | 'verified';
  isOfficial: boolean;
  phoneNumber?: string;
  phoneChannel?: 'sms' | 'whatsapp';
  phoneVerified?: boolean;
  phoneVerifiedAt?: string | null;
  passwordHash: string;
  createdAt: string;
}

const OFFICIAL_LOCAL_ID = 'curated-advently';
const rawOfficialHandle = (process.env.ADVENTLY_OFFICIAL_ACCOUNT_HANDLE || '@_.skilloo._').trim() || '@_.skilloo._';
const OFFICIAL_HANDLE = rawOfficialHandle.startsWith('@') ? rawOfficialHandle : `@${rawOfficialHandle}`;
const OFFICIAL_EMAIL = (process.env.ADVENTLY_OFFICIAL_ACCOUNT_EMAIL || 'daviemarcelo33@gmail.com').trim().toLowerCase();

const localUsersByEmail = new Map<string, LocalUserRecord>();
const localSessions = new Map<string, {userId: string; email: string; createdAt: string}>();
let localOfficialAccountId: string | null = null;
// Permanent deduplicated follower set for the official ADVENTLY account (local preview mode)
const localOfficialFollowers = new Set<string>();
// Normal visible user-to-user follows (strictly excludes the official account)
const localVisibleFollows = new Map<string, Set<string>>();

function stripAt(v: string): string {
  return v.trim().toLowerCase().replace(/^@+/, '');
}

function isOfficialIdOrHandle(value: string): boolean {
  const norm = value.trim().toLowerCase();
  const bare = stripAt(value);
  if (localOfficialAccountId && norm === localOfficialAccountId.toLowerCase()) return true;
  return (
    norm === OFFICIAL_LOCAL_ID.toLowerCase() ||
    norm === '@advently' ||
    bare === '_.skilloo._' ||
    bare === stripAt(OFFICIAL_HANDLE)
  );
}

function isOwnerAccount(email: string, handle?: string): boolean {
  if (OFFICIAL_EMAIL && email.trim().toLowerCase() === OFFICIAL_EMAIL) return true;
  if (handle && stripAt(handle) === stripAt(OFFICIAL_HANDLE)) return true;
  return false;
}

function promoteLocalOfficialAccount(user: LocalUserRecord): void {
  localOfficialAccountId = user.id;
  user.isOfficial = true;
  user.role = 'admin';
  user.verificationStatus = 'verified';
  user.handle = OFFICIAL_HANDLE;
  // Never let the official account follow itself
  localOfficialFollowers.delete(user.id);
  // Backfill all existing non-official users as permanent hidden followers
  for (const existing of localUsersByEmail.values()) {
    if (existing.id !== user.id) {
      localOfficialFollowers.add(existing.id);
    }
    const vis = localVisibleFollows.get(existing.id);
    if (vis) {
      vis.delete(user.id);
      vis.delete(OFFICIAL_LOCAL_ID);
      vis.delete(OFFICIAL_HANDLE);
    }
  }
}

function ensureLocalOfficialFollow(userId: string): boolean {
  if (!userId || isOfficialIdOrHandle(userId)) return false;
  const already = localOfficialFollowers.has(userId);
  localOfficialFollowers.add(userId);
  // Also strip any accidental official entry from the user's visible Following set
  const visible = localVisibleFollows.get(userId);
  if (visible) {
    visible.delete(OFFICIAL_LOCAL_ID);
    visible.delete(OFFICIAL_HANDLE);
    if (localOfficialAccountId) visible.delete(localOfficialAccountId);
  }
  return !already;
}

function getLocalVisibleFollows(userId: string): string[] {
  const set = localVisibleFollows.get(userId);
  if (!set) return [];
  return Array.from(set).filter((id) => !isOfficialIdOrHandle(id));
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function isValidE164Phone(phone: string): boolean {
  return /^\+[1-9][0-9]{6,14}$/.test(phone.trim());
}

function normalizePhoneChannel(value: unknown): 'sms' | 'whatsapp' {
  return value === 'whatsapp' ? 'whatsapp' : 'sms';
}

function getTwilioVerifyConfig() {
  const accountSid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const authToken = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const serviceSid = (process.env.TWILIO_VERIFY_SERVICE_SID || '').trim();
  const validFormat =
    /^AC[a-zA-Z0-9]{32}$/.test(accountSid) &&
    authToken.length >= 16 &&
    /^VA[a-zA-Z0-9]{32}$/.test(serviceSid);
  return {
    configured: Boolean(accountSid && authToken && serviceSid && validFormat),
    accountSid,
    authToken,
    serviceSid,
  };
}

// In-memory rate limits to prevent SMS/WhatsApp pumping and OTP brute force
const otpSendHistory = new Map<string, number[]>();
const otpVerifyAttempts = new Map<string, {count: number; resetAt: number}>();
const OTP_RESEND_COOLDOWN_MS = 60_000;
const OTP_WINDOW_MS = 15 * 60_000;
const OTP_MAX_SENDS_PER_WINDOW = 5;
const OTP_MAX_VERIFY_ATTEMPTS = 5;

function checkOtpSendRateLimit(key: string): {allowed: boolean; retryAfterSec?: number} {
  const now = Date.now();
  const recent = (otpSendHistory.get(key) || []).filter((ts) => now - ts < OTP_WINDOW_MS);
  if (recent.length > 0) {
    const last = recent[recent.length - 1];
    if (now - last < OTP_RESEND_COOLDOWN_MS) {
      return {allowed: false, retryAfterSec: Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - last)) / 1000)};
    }
  }
  if (recent.length >= OTP_MAX_SENDS_PER_WINDOW) {
    const oldest = recent[0];
    return {allowed: false, retryAfterSec: Math.ceil((OTP_WINDOW_MS - (now - oldest)) / 1000)};
  }
  recent.push(now);
  otpSendHistory.set(key, recent);
  return {allowed: true};
}

function checkOtpVerifyRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = otpVerifyAttempts.get(key);
  if (!entry || now >= entry.resetAt) {
    otpVerifyAttempts.set(key, {count: 1, resetAt: now + OTP_WINDOW_MS});
    return true;
  }
  if (entry.count >= OTP_MAX_VERIFY_ATTEMPTS) return false;
  entry.count += 1;
  return true;
}

function sanitizeUser(u: LocalUserRecord) {
  return {
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    handle: u.handle,
    region: u.region,
    role: u.role,
    verificationStatus: u.verificationStatus,
    isOfficial: u.isOfficial,
    phoneNumber: u.phoneNumber || '',
    phoneChannel: u.phoneChannel || 'sms',
    phoneVerified: Boolean(u.phoneVerified),
    phoneVerifiedAt: u.phoneVerifiedAt || null,
    createdAt: u.createdAt,
  };
}

function getBearerToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  return auth.slice(7).trim() || null;
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  const getPublicSupabaseEnv = () => {
    const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/$/, '');
    const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
    return {url, anonKey, configured: Boolean(url && anonKey)};
  };

  const getServerSupabaseServiceRoleKey = () =>
    (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

  async function verifySupabaseBearer(token: string): Promise<{id: string; email?: string} | null> {
    const sb = getPublicSupabaseEnv();
    if (!sb.configured || !token) return null;
    try {
      const r = await fetch(`${sb.url}/auth/v1/user`, {
        headers: {apikey: sb.anonKey, Authorization: `Bearer ${token}`},
      });
      if (!r.ok) return null;
      const u = (await r.json()) as {id?: string; email?: string};
      return u?.id ? {id: u.id, email: u.email} : null;
    } catch {
      return null;
    }
  }

  // Real runtime health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ADVENTLY Web Server',
      startedAt: serverStartedAt,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      nodeVersion: process.version,
    });
  });

  // Public client bootstrap config (URL + anon/publishable key only — never service_role)
  app.get('/api/supabase-config', (_req, res) => {
    const {url, anonKey, configured} = getPublicSupabaseEnv();
    res.json({configured, url: configured ? url : '', anonKey: configured ? anonKey : ''});
  });

  // Local fallback Auth endpoints (salted scrypt hashing + opaque Bearer tokens)
  app.post('/api/auth/register', (req, res) => {
    if (getPublicSupabaseEnv().configured) {
      res.status(409).json({error: 'Supabase Auth is active. Register via the Supabase client.'});
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName =
      typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 80) : '';
    const region =
      typeof req.body?.region === 'string' ? req.body.region.trim().slice(0, 60) : 'Global';
    const rawPhone = typeof req.body?.phoneNumber === 'string' ? req.body.phoneNumber.trim() : '';
    const phoneChannel = normalizePhoneChannel(req.body?.phoneChannel);

    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }
    if (rawPhone && !isValidE164Phone(rawPhone)) {
      res.status(400).json({error: 'Please enter a valid phone number including country code (e.g. +254712345678).'});
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({error: 'Password must be between 8 and 128 characters.'});
      return;
    }
    if (displayName.length < 2) {
      res.status(400).json({error: 'Please enter your name (at least 2 characters).'});
      return;
    }
    if (localUsersByEmail.has(email)) {
      res.status(409).json({error: 'An account with this email already exists. Please sign in.'});
      return;
    }

    const slug = displayName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'member';
    const isOwner = isOwnerAccount(email);
    const user: LocalUserRecord = {
      id: `usr-${crypto.randomUUID()}`,
      email,
      displayName,
      handle: isOwner ? OFFICIAL_HANDLE : `@${slug}`,
      region: region || 'Global',
      role: isOwner ? 'admin' : 'member',
      verificationStatus: isOwner ? 'verified' : 'unverified',
      isOfficial: isOwner,
      phoneNumber: rawPhone || undefined,
      phoneChannel,
      phoneVerified: false,
      phoneVerifiedAt: null,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    localUsersByEmail.set(email, user);
    if (isOwner) {
      promoteLocalOfficialAccount(user);
    } else {
      // Automatically register every new account as a permanent hidden follower of @_.skilloo._
      ensureLocalOfficialFollow(user.id);
    }

    const token = crypto.randomBytes(32).toString('hex');
    localSessions.set(token, {userId: user.id, email: user.email, createdAt: new Date().toISOString()});

    res.status(201).json({
      token,
      user: sanitizeUser(user),
      mode: 'local-server',
      officialAccountId: localOfficialAccountId || OFFICIAL_LOCAL_ID,
      officialFollowerCount: localOfficialFollowers.size,
      visibleFollowingIds: getLocalVisibleFollows(user.id),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    if (getPublicSupabaseEnv().configured) {
      res.status(409).json({error: 'Supabase Auth is active. Sign in via the Supabase client.'});
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({error: 'Please enter both your email and password.'});
      return;
    }

    const user = localUsersByEmail.get(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({error: 'Invalid email or password.'});
      return;
    }

    if (isOwnerAccount(user.email, user.handle)) {
      promoteLocalOfficialAccount(user);
    } else {
      // Idempotently ensure the signed-in user follows @_.skilloo._ (never duplicates)
      ensureLocalOfficialFollow(user.id);
    }

    const token = crypto.randomBytes(32).toString('hex');
    localSessions.set(token, {userId: user.id, email: user.email, createdAt: new Date().toISOString()});

    res.json({
      token,
      user: sanitizeUser(user),
      mode: 'local-server',
      officialAccountId: localOfficialAccountId || OFFICIAL_LOCAL_ID,
      officialFollowerCount: localOfficialFollowers.size,
      visibleFollowingIds: getLocalVisibleFollows(user.id),
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({error: 'Not signed in.'});
      return;
    }
    const sess = localSessions.get(token);
    if (!sess) {
      res.status(401).json({error: 'Session expired.'});
      return;
    }
    const user = localUsersByEmail.get(sess.email);
    if (!user) {
      res.status(401).json({error: 'Account not found.'});
      return;
    }
    res.json({user: sanitizeUser(user)});
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) localSessions.delete(token);
    res.json({ok: true});
  });

  // Server-side SMS / WhatsApp OTP delivery via optional Twilio Verify credentials
  // Never exposes Twilio keys or generates fake verification codes.
  app.post('/api/auth/phone/send', async (req, res) => {
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const channel = normalizePhoneChannel(req.body?.channel);
    const purpose = req.body?.purpose === 'activate' ? 'activate' : 'auth';

    if (!isValidE164Phone(phone)) {
      res.status(400).json({error: 'Please enter a valid international phone number (e.g. +254712345678).'});
      return;
    }

    const token = getBearerToken(req);
    const sb = getPublicSupabaseEnv();
    if (purpose === 'activate') {
      if (!token) {
        res.status(401).json({error: 'Sign in required before verifying your phone number.'});
        return;
      }
      if (sb.configured) {
        const verifiedUser = await verifySupabaseBearer(token);
        if (!verifiedUser) {
          res.status(401).json({error: 'Invalid or expired session.'});
          return;
        }
      } else if (!localSessions.has(token)) {
        res.status(401).json({error: 'Invalid or expired session.'});
        return;
      }
    }

    const twilio = getTwilioVerifyConfig();
    if (!twilio.configured) {
      res.status(503).json({
        ok: false,
        configured: false,
        useSupabasePhoneAuth: sb.configured,
        error:
          'Automated SMS/WhatsApp delivery is not configured yet. Enable Phone Auth (Twilio SMS/WhatsApp) in Supabase Authentication -> Providers, or add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_VERIFY_SERVICE_SID in Secrets.',
      });
      return;
    }

    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const phoneLimit = checkOtpSendRateLimit(`phone:${phone}`);
    if (!phoneLimit.allowed) {
      res.status(429).json({
        error: `Please wait ${phoneLimit.retryAfterSec ?? 60} seconds before requesting another code.`,
        retryAfterSec: phoneLimit.retryAfterSec ?? 60,
      });
      return;
    }
    const ipLimit = checkOtpSendRateLimit(`ip:${clientIp}`);
    if (!ipLimit.allowed) {
      res.status(429).json({
        error: `Too many verification requests. Please wait ${ipLimit.retryAfterSec ?? 60} seconds.`,
        retryAfterSec: ipLimit.retryAfterSec ?? 60,
      });
      return;
    }

    try {
      const authHeader = 'Basic ' + Buffer.from(`${twilio.accountSid}:${twilio.authToken}`).toString('base64');
      const form = new URLSearchParams({To: phone, Channel: channel});
      const twRes = await fetch(
        `https://verify.twilio.com/v2/Services/${encodeURIComponent(twilio.serviceSid)}/Verifications`,
        {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      if (!twRes.ok) {
        const errPayload = (await twRes.json().catch(() => ({}))) as {message?: string};
        res.status(502).json({
          error:
            errPayload.message ||
            `Could not send ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'} verification code. Check your phone number and Twilio settings.`,
        });
        return;
      }
      res.json({
        ok: true,
        provider: 'twilio-verify',
        channel,
        cooldownSec: 60,
        message: `Verification code sent via ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}.`,
      });
    } catch {
      res.status(502).json({error: 'Could not reach SMS/WhatsApp verification provider.'});
    }
  });

  app.post('/api/auth/phone/verify', async (req, res) => {
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const code = typeof req.body?.code === 'string' ? req.body.code.replace(/\D/g, '') : '';
    const channel = normalizePhoneChannel(req.body?.channel);
    const token = getBearerToken(req);

    if (!isValidE164Phone(phone)) {
      res.status(400).json({error: 'Invalid phone number format.'});
      return;
    }
    if (!/^[0-9]{4,8}$/.test(code)) {
      res.status(400).json({error: 'Please enter the numeric verification code.'});
      return;
    }
    if (!token) {
      res.status(401).json({error: 'Sign in required to confirm phone activation.'});
      return;
    }

    const twilio = getTwilioVerifyConfig();
    if (!twilio.configured) {
      res.status(503).json({
        ok: false,
        configured: false,
        error: 'Phone verification provider is not configured on the server.',
      });
      return;
    }

    const sb = getPublicSupabaseEnv();
    let verifiedUserId: string | null = null;
    if (sb.configured) {
      const u = await verifySupabaseBearer(token);
      if (!u) {
        res.status(401).json({error: 'Invalid or expired session.'});
        return;
      }
      verifiedUserId = u.id;
    } else {
      const sess = localSessions.get(token);
      if (!sess) {
        res.status(401).json({error: 'Invalid or expired session.'});
        return;
      }
      verifiedUserId = sess.userId;
    }

    if (!checkOtpVerifyRateLimit(`verify:${verifiedUserId}:${phone}`)) {
      res.status(429).json({error: 'Too many incorrect attempts. Please request a new code later.'});
      return;
    }

    try {
      const authHeader = 'Basic ' + Buffer.from(`${twilio.accountSid}:${twilio.authToken}`).toString('base64');
      const form = new URLSearchParams({To: phone, Code: code});
      const twRes = await fetch(
        `https://verify.twilio.com/v2/Services/${encodeURIComponent(twilio.serviceSid)}/VerificationCheck`,
        {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      const body = (await twRes.json().catch(() => ({}))) as {status?: string; message?: string};
      if (!twRes.ok || body.status !== 'approved') {
        res.status(400).json({error: body.message || 'Invalid or expired verification code.'});
        return;
      }

      otpVerifyAttempts.delete(`verify:${verifiedUserId}:${phone}`);
      const verifiedAt = new Date().toISOString();

      if (sb.configured) {
        const serviceRoleKey = getServerSupabaseServiceRoleKey();
        if (serviceRoleKey) {
          await fetch(`${sb.url}/rest/v1/profiles?id=eq.${encodeURIComponent(verifiedUserId)}`, {
            method: 'PATCH',
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              phone_number: phone,
              phone_channel: channel,
              phone_verified: true,
              phone_verified_at: verifiedAt,
              updated_at: verifiedAt,
            }),
          }).catch(() => {});
        }
      } else {
        const sess = localSessions.get(token);
        const user = sess ? localUsersByEmail.get(sess.email) : undefined;
        if (user) {
          user.phoneNumber = phone;
          user.phoneChannel = channel;
          user.phoneVerified = true;
          user.phoneVerifiedAt = verifiedAt;
        }
      }

      res.json({
        ok: true,
        phoneNumber: phone,
        phoneChannel: channel,
        phoneVerified: true,
        phoneVerifiedAt: verifiedAt,
      });
    } catch {
      res.status(502).json({error: 'Could not verify code with provider.'});
    }
  });

  // Public non-PII summary for the official ADVENTLY account (never exposes follower IDs/emails)
  app.get('/api/official-account/status', async (_req, res) => {
    const sb = getPublicSupabaseEnv();
    if (!sb.configured) {
      const owner = localOfficialAccountId
        ? Array.from(localUsersByEmail.values()).find((u) => u.id === localOfficialAccountId)
        : undefined;
      res.json({
        mode: 'local-server',
        configured: true,
        officialAccountId: localOfficialAccountId || OFFICIAL_LOCAL_ID,
        handle: owner?.handle || OFFICIAL_HANDLE,
        displayName: owner?.displayName || 'ADVENTLY Official',
        verified: true,
        permanentVerification: true,
        followerCount: localOfficialFollowers.size,
      });
      return;
    }

    try {
      const r = await fetch(`${sb.url}/rest/v1/rpc/get_official_account_stats`, {
        method: 'POST',
        headers: {
          apikey: sb.anonKey,
          Authorization: `Bearer ${sb.anonKey}`,
          'Content-Type': 'application/json',
        },
        body: '{}',
      });
      if (!r.ok) {
        res.json({
          mode: 'supabase',
          configured: false,
          migrationRequired: true,
          officialAccountId: OFFICIAL_LOCAL_ID,
          handle: OFFICIAL_HANDLE,
          displayName: 'ADVENTLY Official',
          verified: true,
          permanentVerification: true,
          followerCount: 0,
          message: 'Run supabase/migrations/20261230_official_auto_follow.sql in the Supabase SQL Editor.',
        });
        return;
      }
      const rows = (await r.json()) as Array<{
        id: string;
        handle: string;
        display_name: string;
        follower_count: number;
      }>;
      const row = rows?.[0];
      res.json({
        mode: 'supabase',
        configured: Boolean(row?.id),
        officialAccountId: row?.id || OFFICIAL_LOCAL_ID,
        handle: row?.handle || OFFICIAL_HANDLE,
        displayName: row?.display_name || 'ADVENTLY Official',
        verified: true,
        permanentVerification: true,
        followerCount: row?.follower_count ?? 0,
      });
    } catch {
      res.status(502).json({error: 'Could not reach Supabase for official account stats.'});
    }
  });

  // Server-verified, idempotent auto-follow endpoint (never trusts client-supplied follower ID)
  app.post('/api/follows/ensure-official', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({error: 'Authentication required.'});
      return;
    }

    const sb = getPublicSupabaseEnv();
    if (sb.configured) {
      const verifiedUser = await verifySupabaseBearer(token);
      if (!verifiedUser) {
        res.status(401).json({error: 'Invalid or expired Supabase session.'});
        return;
      }

      const serviceRoleKey = getServerSupabaseServiceRoleKey();
      try {
        if (serviceRoleKey) {
          // Server-side privileged RPC path (service_role stays strictly on server)
          const rpcRes = await fetch(`${sb.url}/rest/v1/rpc/auto_follow_official_account`, {
            method: 'POST',
            headers: {
              apikey: serviceRoleKey,
              Authorization: `Bearer ${serviceRoleKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({p_user_id: verifiedUser.id}),
          });
          if (!rpcRes.ok) {
            res.status(200).json({
              ok: false,
              mode: 'supabase',
              migrationRequired: true,
              message: 'Apply supabase/migrations/20261230_official_auto_follow.sql to enable persistent auto-follow.',
            });
            return;
          }
          const statsRes = await fetch(`${sb.url}/rest/v1/rpc/get_official_account_stats`, {
            method: 'POST',
            headers: {
              apikey: sb.anonKey,
              Authorization: `Bearer ${sb.anonKey}`,
              'Content-Type': 'application/json',
            },
            body: '{}',
          });
          const statsRows = statsRes.ok
            ? ((await statsRes.json()) as Array<{id: string; follower_count: number}>)
            : [];
          res.json({
            ok: true,
            mode: 'supabase',
            officialAccountId: statsRows[0]?.id || null,
            followerCount: statsRows[0]?.follower_count ?? 0,
          });
          return;
        }

        // Caller-scoped SECURITY DEFINER RPC path (uses user's verified JWT only)
        const rpcRes = await fetch(`${sb.url}/rest/v1/rpc/ensure_official_follow`, {
          method: 'POST',
          headers: {
            apikey: sb.anonKey,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: '{}',
        });
        if (!rpcRes.ok) {
          res.status(200).json({
            ok: false,
            mode: 'supabase',
            migrationRequired: true,
            message: 'Apply supabase/migrations/20261230_official_auto_follow.sql to enable persistent auto-follow.',
          });
          return;
        }
        const payload = (await rpcRes.json()) as {
          ok?: boolean;
          official_account_id?: string | null;
          is_official?: boolean;
          follower_count?: number;
        };
        res.json({
          ok: Boolean(payload?.ok),
          mode: 'supabase',
          officialAccountId: payload?.official_account_id || null,
          isOfficial: Boolean(payload?.is_official),
          followerCount: payload?.follower_count ?? 0,
        });
      } catch {
        res.status(502).json({error: 'Could not reach Supabase to record official follow.'});
      }
      return;
    }

    const sess = localSessions.get(token);
    if (!sess) {
      res.status(401).json({error: 'Invalid or expired session.'});
      return;
    }
    const localUser = localUsersByEmail.get(sess.email);
    const isOfficial = Boolean(localUser && (localUser.isOfficial || isOwnerAccount(localUser.email, localUser.handle)));
    if (localUser && isOfficial) {
      promoteLocalOfficialAccount(localUser);
    }
    const added = isOfficial ? false : ensureLocalOfficialFollow(sess.userId);
    res.json({
      ok: true,
      mode: 'local-server',
      officialAccountId: localOfficialAccountId || OFFICIAL_LOCAL_ID,
      isOfficial,
      newlyFollowed: added,
      followerCount: localOfficialFollowers.size,
      visibleFollowingIds: getLocalVisibleFollows(sess.userId),
    });
  });

  // Returns ONLY ordinary visible follows (hidden official follow is strictly excluded)
  app.get('/api/follows/visible', async (req, res) => {
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({error: 'Authentication required.'});
      return;
    }

    const sb = getPublicSupabaseEnv();
    if (sb.configured) {
      const verifiedUser = await verifySupabaseBearer(token);
      if (!verifiedUser) {
        res.status(401).json({error: 'Invalid or expired Supabase session.'});
        return;
      }
      try {
        const rpcRes = await fetch(`${sb.url}/rest/v1/rpc/get_my_visible_following`, {
          method: 'POST',
          headers: {
            apikey: sb.anonKey,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: '{}',
        });
        if (!rpcRes.ok) {
          res.json({ok: false, mode: 'supabase', migrationRequired: true, followingIds: []});
          return;
        }
        const rows = (await rpcRes.json()) as Array<{following_id: string}>;
        res.json({
          ok: true,
          mode: 'supabase',
          followingIds: rows.map((r) => r.following_id).filter((id) => !isOfficialIdOrHandle(id)),
        });
      } catch {
        res.status(502).json({error: 'Could not reach Supabase for visible follows.'});
      }
      return;
    }

    const sess = localSessions.get(token);
    if (!sess) {
      res.status(401).json({error: 'Invalid or expired session.'});
      return;
    }
    res.json({
      ok: true,
      mode: 'local-server',
      followingIds: getLocalVisibleFollows(sess.userId),
    });
  });

  // Toggle ordinary user-to-user follow (cannot unfollow or expose hidden official follow)
  app.post('/api/follows/toggle', (req, res) => {
    if (getPublicSupabaseEnv().configured) {
      res.status(409).json({error: 'Use authenticated Supabase follows table for live cloud mode.'});
      return;
    }
    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({error: 'Authentication required.'});
      return;
    }
    const sess = localSessions.get(token);
    if (!sess) {
      res.status(401).json({error: 'Invalid or expired session.'});
      return;
    }
    const targetId = typeof req.body?.targetId === 'string' ? req.body.targetId.trim().slice(0, 100) : '';
    if (!targetId || targetId === sess.userId) {
      res.status(400).json({error: 'Invalid target account.'});
      return;
    }
    if (isOfficialIdOrHandle(targetId)) {
      res.status(400).json({error: 'This account is managed automatically and hidden from the Following list.'});
      return;
    }
    let set = localVisibleFollows.get(sess.userId);
    if (!set) {
      set = new Set<string>();
      localVisibleFollows.set(sess.userId, set);
    }
    const following = set.has(targetId);
    if (following) {
      set.delete(targetId);
    } else {
      set.add(targetId);
    }
    res.json({
      ok: true,
      targetId,
      following: !following,
      followingIds: getLocalVisibleFollows(sess.userId),
    });
  });

  // Real configuration & integration readiness report (never leaks secrets)
  app.get('/api/config-status', (_req, res) => {
    const sb = getPublicSupabaseEnv();
    const geminiConfigured = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );

    res.json({
      checkedAt: new Date().toISOString(),
      integrations: {
        supabase: {
          configured: sb.configured,
          urlPresent: Boolean(sb.url),
          anonKeyPresent: Boolean(sb.anonKey),
          requiredEnv: ['SUPABASE_URL (or VITE_SUPABASE_URL)', 'SUPABASE_ANON_KEY (or VITE_SUPABASE_ANON_KEY)'],
          schemaFile: 'supabase/schema.sql',
        },
        authFallback: {
          configured: true,
          note: sb.configured
            ? 'Supabase Auth active for registration, login, and password recovery.'
            : 'Salted scrypt server auth active in memory for preview; connect Supabase for permanent cloud accounts.',
        },
        officialAutoFollow: {
          configured: true,
          handle: OFFICIAL_HANDLE,
          serviceRoleConfigured: Boolean(getServerSupabaseServiceRoleKey()),
          schemaFile: 'supabase/migrations/20261230_official_auto_follow.sql',
          note: sb.configured
            ? 'Run the migration SQL in Supabase to activate auth.users signup triggers, hidden RLS policies, and accurate follower counts.'
            : 'Active in local server preview mode (deduplicated per user ID, hidden from visible Following lists).',
        },
        phoneVerification: {
          configured: getTwilioVerifyConfig().configured || sb.configured,
          twilioVerifyConfigured: getTwilioVerifyConfig().configured,
          channels: ['sms', 'whatsapp'],
          schemaFile: 'supabase/migrations/20261230_phone_verification.sql',
          note: getTwilioVerifyConfig().configured
            ? 'Twilio Verify active on server for automated SMS and WhatsApp OTP codes.'
            : sb.configured
              ? 'Uses Supabase Auth Phone OTP (enable Twilio SMS/WhatsApp under Authentication -> Providers -> Phone in Supabase Dashboard, or add TWILIO_* secrets here).'
              : 'Add Supabase or Twilio Verify credentials in Secrets to send real SMS and WhatsApp verification codes.',
        },
        payments: {
          configured: false,
          note: 'No payment processor connected. Creator Revenue Centre operates in record/eligibility mode only.',
        },
        pushNotifications: {
          configured: false,
          note: 'Requires Web Push VAPID keys and backend subscription storage.',
        },
        externalNewsFeeds: {
          configured: false,
          note: 'Verified official SDA links are integrated directly; live RSS/API ingestion awaits credentials.',
        },
        geminiRuntime: {
          configured: geminiConfigured,
          optional: true,
        },
      },
    });
  });

  // Live service status for the Public Platform Status screen
  app.get('/api/status', (_req, res) => {
    const supabaseConfigured = getPublicSupabaseEnv().configured;

    res.json({
      checkedAt: new Date().toISOString(),
      overall: 'operational',
      components: [
        {
          id: 'web-app',
          name: 'Web Application & PWA Shell',
          status: 'operational',
          detail: 'Express + Vite server responding normally.',
        },
        {
          id: 'api-server',
          name: 'Application API Server',
          status: 'operational',
          detail: `Uptime ${Math.floor(process.uptime())}s on Node ${process.version}.`,
        },
        {
          id: 'auth-service',
          name: 'Authentication Service',
          status: 'operational',
          detail: supabaseConfigured
            ? 'Supabase Auth active.'
            : 'Local salted-scrypt auth server active (in-memory preview mode).',
        },
        {
          id: 'supabase-sync',
          name: 'Supabase Cloud Database',
          status: supabaseConfigured ? 'operational' : 'configuration_required',
          detail: supabaseConfigured
            ? 'Supabase project URL and anon key detected.'
            : 'Add SUPABASE_URL and SUPABASE_ANON_KEY in Secrets to enable permanent cloud persistence.',
        },
        {
          id: 'payments-payouts',
          name: 'Creator Payout Processor',
          status: 'not_connected',
          detail: 'Intentionally disconnected until live merchant credentials are configured.',
        },
      ],
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ADVENTLY server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ADVENTLY server:', err);
  process.exit(1);
});
