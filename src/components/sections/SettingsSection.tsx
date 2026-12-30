import {CheckCircle2, Lock, LogOut, MessageCircle, MessageSquare, Phone, Settings, Shield, Trash2} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {REGIONS} from '../../data/seedData';
import {
  channelLabel,
  COUNTRY_DIAL_CODES,
  maskPhoneNumber,
  normalizePhoneToE164,
  type PhoneDeliveryChannel,
} from '../../lib/phone';

export const SettingsSection: React.FC = () => {
  const {
    state,
    updateProfile,
    updateNotificationPrefs,
    updatePrivacyPrefs,
    openAuthModal,
    requestPasswordReset,
    sendPhoneOtp,
    verifyPhoneOtp,
    signOut,
    resetWorkspace,
    revokeSession,
    unblockUser,
    openSection,
    showToast,
    supabaseConnected,
  } = useAdvently();

  const [displayName, setDisplayName] = useState(state.profile.displayName);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Phone activation state
  const [dialCode, setDialCode] = useState('+254');
  const [phoneInput, setPhoneInput] = useState(state.profile.phoneNumber || '');
  const [phoneChannel, setPhoneChannel] = useState<PhoneDeliveryChannel>(state.profile.phoneChannel || 'sms');
  const [otpSentTo, setOtpSentTo] = useState('');
  const [otpProvider, setOtpProvider] = useState<'supabase' | 'twilio-verify' | undefined>(undefined);
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMessage, setOtpMessage] = useState<{tone: 'info' | 'error'; text: string} | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    setDisplayName(state.profile.displayName);
  }, [state.profile.displayName]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((p) => (p <= 1 ? 0 : p - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const handleSendPhoneCode = async (targetChannel: PhoneDeliveryChannel = phoneChannel) => {
    setOtpMessage(null);
    const normalized = normalizePhoneToE164(dialCode, phoneInput);
    if (!normalized) {
      setOtpMessage({tone: 'error', text: 'Enter a valid phone number including country code.'});
      return;
    }
    setOtpBusy(true);
    const res = await sendPhoneOtp({phoneNumber: normalized, channel: targetChannel, purpose: 'activate'});
    setOtpBusy(false);
    if (res.cooldownSec) setCooldown(res.cooldownSec);
    if (res.ok) {
      setPhoneChannel(targetChannel);
      setOtpSentTo(normalized);
      setOtpProvider(res.provider);
      setOtpMessage({tone: 'info', text: res.message});
    } else {
      setOtpMessage({tone: 'error', text: res.message});
    }
  };

  const handleConfirmPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpMessage(null);
    if (!otpSentTo) return;
    setOtpBusy(true);
    const res = await verifyPhoneOtp({
      phoneNumber: otpSentTo,
      code: otpCode,
      channel: phoneChannel,
      purpose: 'activate',
      provider: otpProvider,
    });
    setOtpBusy(false);
    if (res.ok) {
      setOtpSentTo('');
      setOtpCode('');
      setOtpMessage({tone: 'info', text: `Phone number verified via ${channelLabel(phoneChannel)}.`});
    } else {
      setOtpMessage({tone: 'error', text: res.message});
    }
  };

  const handlePasswordReset = async () => {
    const email = state.profile.email;
    if (!email) {
      openAuthModal('forgot');
      return;
    }
    const res = await requestPasswordReset(email);
    showToast(res.message, res.ok ? 'success' : 'warning');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6 adv-primary-text" /> Settings & Security
        </h1>
        <p className="text-sm adv-muted">Account, privacy, notifications, sessions, moderation, and deletion</p>
      </header>

      {/* Account */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-base">Account & Region</h2>
          <span className="text-xs adv-muted">
            {supabaseConnected ? 'Supabase Auth active' : 'Local server preview auth'}
          </span>
        </div>

        {!state.profile.isAuthenticated ? (
          <div className="rounded-xl adv-surface-subtle p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <div className="font-semibold">You are browsing as a guest</div>
              <p className="text-xs adv-muted mt-0.5">Sign in or create an account to save your identity across sessions.</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openAuthModal('signin')}
                className="min-h-[40px] px-4 rounded-xl adv-primary-bg text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="min-h-[40px] px-4 rounded-xl border adv-border text-xs font-semibold cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl adv-surface-subtle p-4 text-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold">{state.profile.displayName}</div>
              <div className="text-xs adv-muted">{state.profile.email} · {state.profile.handle}</div>
            </div>
            <button type="button" onClick={signOut} className="min-h-[40px] px-4 rounded-xl border adv-border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile({displayName: displayName.trim() || state.profile.displayName});
            showToast('Profile details updated.', 'success');
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs adv-muted space-y-1">
              <span>Display Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Display name"
                className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm text-[var(--adv-text)]"
              />
            </label>
            <label className="text-xs adv-muted space-y-1">
              <span>Selected Region</span>
              <select
                value={state.profile.region}
                onChange={(e) => updateProfile({region: e.target.value})}
                className="w-full min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm text-[var(--adv-text)]"
              >
                {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className="min-h-[42px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
              Save details
            </button>
            <button type="button" onClick={handlePasswordReset} className="min-h-[42px] px-4 rounded-xl border adv-border text-sm font-medium cursor-pointer">
              Password recovery
            </button>
          </div>
        </form>
      </section>

      {/* Phone Number Verification (SMS or WhatsApp) */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Phone className="h-4 w-4 adv-primary-text" /> Phone Verification (SMS / WhatsApp)
          </h2>
          {state.profile.phoneVerified ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" /> Verified via {channelLabel(state.profile.phoneChannel)}
            </span>
          ) : (
            <span className="text-xs adv-muted">Not verified</span>
          )}
        </div>

        {state.profile.phoneVerified && state.profile.phoneNumber && (
          <div className="rounded-xl adv-surface-subtle border adv-border px-3.5 py-2.5 text-xs">
            Active phone: <strong className="text-[var(--adv-text)]">{maskPhoneNumber(state.profile.phoneNumber)}</strong>
          </div>
        )}

        {!state.profile.isAuthenticated ? (
          <p className="text-xs adv-muted">
            Sign in or create an account first to verify your phone number via automated SMS or WhatsApp code.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <select
                aria-label="Country calling code"
                value={dialCode}
                onChange={(e) => setDialCode(e.target.value)}
                className="w-28 shrink-0 min-h-[44px] px-2 rounded-xl adv-surface-subtle border adv-border text-xs font-medium"
              >
                {COUNTRY_DIAL_CODES.map((c) => (
                  <option key={c.code} value={c.dial}>
                    {c.code} {c.dial}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="712 345 678 or +254712345678"
                className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm text-[var(--adv-text)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={otpBusy || cooldown > 0}
                onClick={() => handleSendPhoneCode('sms')}
                className="min-h-[42px] px-4 rounded-xl adv-primary-bg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                {cooldown > 0 ? `Wait ${cooldown}s` : 'Send SMS code'}
              </button>
              <button
                type="button"
                disabled={otpBusy || cooldown > 0}
                onClick={() => handleSendPhoneCode('whatsapp')}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {cooldown > 0 ? `Wait ${cooldown}s` : 'Send WhatsApp code'}
              </button>
            </div>

            {otpMessage && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                  otpMessage.tone === 'error'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    : 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {otpMessage.text}
              </div>
            )}

            {otpSentTo && (
              <form onSubmit={handleConfirmPhoneCode} className="flex flex-wrap gap-2 pt-1">
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="Enter 6-digit code"
                  className="flex-1 min-w-[160px] min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm font-semibold tracking-widest"
                />
                <button
                  type="submit"
                  disabled={otpBusy || otpCode.length < 4}
                  className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  Confirm code
                </button>
              </form>
            )}
          </div>
        )}
      </section>

      {/* Privacy & Data Saver */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3 text-sm">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Lock className="h-4 w-4 adv-primary-text" /> Privacy & Slow-Network Preferences
        </h2>
        <label className="flex items-center justify-between cursor-pointer py-1">
          <span>Private profile</span>
          <input type="checkbox" checked={state.privacyPrefs.privateProfile} onChange={(e) => updatePrivacyPrefs({privateProfile: e.target.checked})} />
        </label>
        <label className="flex items-center justify-between cursor-pointer py-1">
          <span>Show devotional streak on profile</span>
          <input type="checkbox" checked={state.privacyPrefs.showStreak} onChange={(e) => updatePrivacyPrefs({showStreak: e.target.checked})} />
        </label>
        <label className="flex items-center justify-between cursor-pointer py-1">
          <span>Low-Data Mode (optimise for slow connections)</span>
          <input type="checkbox" checked={state.privacyPrefs.lowDataMode} onChange={(e) => updatePrivacyPrefs({lowDataMode: e.target.checked})} />
        </label>
        <div className="flex items-center justify-between py-1 gap-4">
          <span>Allow messages from</span>
          <select
            value={state.privacyPrefs.allowMessagesFrom}
            onChange={(e) => updatePrivacyPrefs({allowMessagesFrom: e.target.value as 'everyone' | 'following' | 'none'})}
            className="min-h-[38px] px-3 rounded-lg adv-surface-subtle border adv-border text-xs"
          >
            <option value="everyone">Everyone</option>
            <option value="following">People I follow</option>
            <option value="none">No one</option>
          </select>
        </div>
      </section>

      {/* Notifications */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3 text-sm">
        <h2 className="font-semibold text-base">Notification Preferences</h2>
        {(
          [
            ['devotionals', 'Daily devotional reminders'],
            ['messages', 'Direct & group messages'],
            ['communityUpdates', 'Community discussions'],
            ['events', 'Event reminders'],
            ['regionalAlerts', 'Regional alerts'],
            ['globalAlerts', 'Global announcements'],
            ['missionUpdates', 'Mission updates'],
            ['prayerRequests', 'Prayer requests'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between cursor-pointer py-0.5">
            <span>{label}</span>
            <input
              type="checkbox"
              checked={state.notificationPrefs[key]}
              onChange={(e) => updateNotificationPrefs({[key]: e.target.checked})}
            />
          </label>
        ))}
      </section>

      {/* Security, Sessions, Blocked & Moderation */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-4">
        <h2 className="font-semibold text-base flex items-center gap-2">
          <Shield className="h-4 w-4 adv-primary-text" /> Sessions, Blocking & Moderation
        </h2>

        <div className="space-y-2">
          <div className="text-xs font-semibold adv-muted">Active Sessions</div>
          {state.sessions.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-2 text-xs py-2 border-b adv-border last:border-0">
              <div>
                <div className="font-medium">{s.device}</div>
                <div className="adv-muted">{s.location} · {s.lastActive}</div>
              </div>
              {!s.current && (
                <button type="button" onClick={() => revokeSession(s.id)} className="text-rose-600 font-medium cursor-pointer">
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="space-y-2 pt-2 border-t adv-border">
          <div className="text-xs font-semibold adv-muted">Blocked Accounts ({state.profile.blockedUserIds.length})</div>
          {state.profile.blockedUserIds.length === 0 ? (
            <p className="text-xs adv-muted">No blocked accounts.</p>
          ) : (
            state.profile.blockedUserIds.map((uid) => (
              <div key={uid} className="flex items-center justify-between text-xs py-1">
                <span>{uid}</span>
                <button type="button" onClick={() => unblockUser(uid)} className="adv-primary-text font-medium cursor-pointer">Unblock</button>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t adv-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="adv-muted">Submitted moderation reports: {state.reports.length}</span>
          <button type="button" onClick={() => openSection('accessibility-check')} className="adv-primary-text font-medium cursor-pointer">
            Open Accessibility Diagnostics
          </button>
        </div>
      </section>

      {/* Account Deletion / Reset */}
      <section className="rounded-2xl border border-rose-500/40 adv-surface p-5 space-y-3">
        <h2 className="font-semibold text-base text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <Trash2 className="h-4 w-4" /> Delete Local Data / Reset Account
        </h2>
        <p className="text-xs adv-muted">
          Clears all local posts, notes, bookmarks, sessions, and settings stored on this browser. To delete a Supabase cloud account, complete deletion via authenticated admin endpoint once connected.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[42px] px-4 rounded-xl border border-rose-500/50 text-rose-600 dark:text-rose-400 text-sm font-medium cursor-pointer"
          >
            Request account reset
          </button>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                resetWorkspace();
                setConfirmDelete(false);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-rose-600 text-white text-sm font-medium cursor-pointer"
            >
              Confirm reset all local data
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[42px] px-4 rounded-xl border adv-border text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
