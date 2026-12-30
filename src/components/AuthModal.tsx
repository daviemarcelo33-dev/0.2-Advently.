import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useAdvently} from '../context/AdventlyContext';
import {REGIONS} from '../data/seedData';
import {
  channelLabel,
  COUNTRY_DIAL_CODES,
  maskPhoneNumber,
  normalizePhoneToE164,
  type PhoneDeliveryChannel,
} from '../lib/phone';
import {BrandMark} from './BrandMark';

type AuthMode = 'signin' | 'register' | 'phone' | 'forgot';

interface AuthModalProps {
  open: boolean;
  initialMode?: AuthMode;
  onClose: () => void;
  allowGuestDismiss?: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  initialMode = 'signin',
  onClose,
  allowGuestDismiss = true,
}) => {
  const {
    registerAccount,
    signInAccount,
    requestPasswordReset,
    sendPhoneOtp,
    verifyPhoneOtp,
    supabaseConnected,
  } = useAdvently();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [region, setRegion] = useState('Global');
  const [dialCode, setDialCode] = useState('+254');
  const [phoneInput, setPhoneInput] = useState('');
  const [phoneChannel, setPhoneChannel] = useState<PhoneDeliveryChannel>('sms');

  // Automated OTP verification step (used both in Phone OTP login and after Email registration)
  const [otpStep, setOtpStep] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState<'auth' | 'activate'>('auth');
  const [otpProvider, setOtpProvider] = useState<'supabase' | 'twilio-verify' | undefined>(undefined);
  const [pendingE164, setPendingE164] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setOtpStep(false);
      setOtpCode('');
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && allowGuestDismiss) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, allowGuestDismiss, onClose]);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setOtpStep(false);
    setOtpCode('');
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSendOtp = async (
    targetE164: string,
    targetChannel: PhoneDeliveryChannel,
    purpose: 'auth' | 'activate'
  ) => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    const res = await sendPhoneOtp({
      phoneNumber: targetE164,
      channel: targetChannel,
      purpose,
      displayName: displayName.trim() || undefined,
      region,
    });
    setSubmitting(false);
    if (res.cooldownSec) setCooldown(res.cooldownSec);
    if (res.ok) {
      setPendingE164(targetE164);
      setPhoneChannel(targetChannel);
      setOtpPurpose(purpose);
      setOtpProvider(res.provider);
      setOtpStep(true);
      setInfoMsg(res.message);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    const digits = otpCode.replace(/\D/g, '');
    if (digits.length < 4) {
      setErrorMsg('Please enter the verification code sent to your phone.');
      return;
    }
    setSubmitting(true);
    const res = await verifyPhoneOtp({
      phoneNumber: pendingE164,
      code: digits,
      channel: phoneChannel,
      purpose: otpPurpose,
      provider: otpProvider,
    });
    setSubmitting(false);
    if (res.ok) {
      onClose();
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (mode === 'phone') {
      const normalized = normalizePhoneToE164(dialCode, phoneInput);
      if (!normalized) {
        setErrorMsg('Please enter a valid mobile phone number with country code.');
        return;
      }
      await handleSendOtp(normalized, phoneChannel, 'auth');
      return;
    }

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      const res = await requestPasswordReset(cleanEmail);
      setSubmitting(false);
      if (res.ok) setInfoMsg(res.message);
      else setErrorMsg(res.message);
      return;
    }

    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.');
      return;
    }

    if (mode === 'register') {
      if (displayName.trim().length < 2) {
        setErrorMsg('Please enter your full name (at least 2 characters).');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      let normalizedPhone: string | undefined;
      if (phoneInput.trim()) {
        const parsed = normalizePhoneToE164(dialCode, phoneInput);
        if (!parsed) {
          setErrorMsg('Please enter a valid phone number, or leave it blank for now.');
          return;
        }
        normalizedPhone = parsed;
      }

      setSubmitting(true);
      const res = await registerAccount({
        displayName: displayName.trim(),
        email: cleanEmail,
        password,
        region,
        phoneNumber: normalizedPhone,
        phoneChannel,
      });
      setSubmitting(false);
      if (res.ok) {
        if (res.requiresPhoneVerify && normalizedPhone) {
          setPendingE164(normalizedPhone);
          setOtpPurpose('activate');
          setOtpStep(true);
          setInfoMsg(res.message);
          // Immediately trigger the automated SMS or WhatsApp code
          void handleSendOtp(normalizedPhone, phoneChannel, 'activate');
        } else if (res.requiresEmailConfirm) {
          setInfoMsg(res.message);
        } else {
          onClose();
        }
      } else {
        setErrorMsg(res.message);
      }
      return;
    }

    setSubmitting(true);
    const res = await signInAccount(cleanEmail, password);
    setSubmitting(false);
    if (res.ok) {
      onClose();
    } else {
      setErrorMsg(res.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && allowGuestDismiss) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-3xl adv-surface border adv-border shadow-2xl overflow-hidden my-auto">
        {/* Brand Header */}
        <div className="relative bg-gradient-to-br from-[#040d24] via-[#0a214f] to-[#1e3a8a] text-white px-6 py-6">
          <div className="flex items-start justify-between gap-3">
            <BrandMark size="md" />
            {allowGuestDismiss && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close sign in dialog"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <h2 id="auth-modal-title" className="font-display text-2xl font-bold mt-4">
            {otpStep
              ? 'Verify your phone'
              : mode === 'signin'
                ? 'Welcome back'
                : mode === 'register'
                  ? 'Create your account'
                  : mode === 'phone'
                    ? 'Continue with phone'
                    : 'Reset password'}
          </h2>
          <p className="text-xs text-white/80 mt-1">
            {otpStep
              ? `Automated ${channelLabel(phoneChannel)} code for ${maskPhoneNumber(pendingE164)}`
              : supabaseConnected
                ? 'Connected to Supabase cloud authentication.'
                : 'Secure account preview — connect Supabase in Secrets for permanent cloud accounts.'}
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Switcher Tabs */}
          {mode !== 'forgot' && !otpStep && (
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl adv-surface-subtle border adv-border">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'signin' ? 'adv-primary-bg' : 'adv-muted hover:opacity-80'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'register' ? 'adv-primary-bg' : 'adv-muted hover:opacity-80'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => switchMode('phone')}
                className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'phone' ? 'adv-primary-bg' : 'adv-muted hover:opacity-80'
                }`}
              >
                Phone OTP
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 px-3.5 py-2.5 text-sm">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="rounded-xl border border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 px-3.5 py-2.5 text-sm">
              {infoMsg}
            </div>
          )}

          {/* Automated OTP Verification Step */}
          {otpStep ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-xl adv-surface-subtle border adv-border p-3.5 flex items-start gap-2.5 text-xs">
                <ShieldCheck className="h-4 w-4 adv-primary-text shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold">
                    {otpPurpose === 'activate' ? 'Phone Activation Code' : 'One-Time Sign-In Code'}
                  </div>
                  <p className="adv-muted">
                    Enter the automated code sent to <strong className="text-[var(--adv-text)]">{pendingE164}</strong> via{' '}
                    <strong className="text-[var(--adv-text)]">{channelLabel(phoneChannel)}</strong>.
                  </p>
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium adv-muted">Verification Code</span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={8}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="Enter 6-digit code"
                  className="w-full min-h-[50px] px-4 rounded-xl adv-surface-subtle border adv-border text-center text-lg font-bold tracking-[0.35em] focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting || otpCode.length < 4}
                className="w-full min-h-[48px] rounded-xl adv-primary-bg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? 'Verifying…' : 'Verify & Activate'}
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting || cooldown > 0}
                  onClick={() => handleSendOtp(pendingE164, 'sms', otpPurpose)}
                  className="min-h-[40px] rounded-xl border adv-border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `SMS (${cooldown}s)` : 'Send via SMS'}
                </button>
                <button
                  type="button"
                  disabled={submitting || cooldown > 0}
                  onClick={() => handleSendOtp(pendingE164, 'whatsapp', otpPurpose)}
                  className="min-h-[40px] rounded-xl border adv-border text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  {cooldown > 0 ? `WhatsApp (${cooldown}s)` : 'Send via WhatsApp'}
                </button>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOtpStep(false);
                    setOtpCode('');
                    setErrorMsg(null);
                  }}
                  className="adv-muted hover:underline cursor-pointer"
                >
                  Change phone number
                </button>
                {otpPurpose === 'activate' && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="adv-primary-text font-medium hover:underline cursor-pointer"
                  >
                    Verify later in Settings
                  </button>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {(mode === 'register' || mode === 'phone') && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium adv-muted">
                    Full Name {mode === 'phone' ? '(for new accounts)' : ''}
                  </span>
                  <div className="relative">
                    <User className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required={mode === 'register'}
                      autoComplete="name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                    />
                  </div>
                </label>
              )}

              {mode !== 'phone' && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium adv-muted">Email Address</span>
                  <div className="relative">
                    <Mail className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                    />
                  </div>
                </label>
              )}

              {(mode === 'register' || mode === 'phone') && (
                <div className="space-y-2">
                  <label className="block space-y-1">
                    <span className="text-xs font-medium adv-muted">
                      Phone Number {mode === 'register' ? '(for SMS/WhatsApp activation)' : ''}
                    </span>
                    <div className="flex gap-2">
                      <select
                        aria-label="Country calling code"
                        value={dialCode}
                        onChange={(e) => setDialCode(e.target.value)}
                        className="w-28 shrink-0 min-h-[46px] px-2 rounded-xl adv-surface-subtle border adv-border text-xs font-medium"
                      >
                        {COUNTRY_DIAL_CODES.map((c) => (
                          <option key={c.code} value={c.dial}>
                            {c.code} {c.dial}
                          </option>
                        ))}
                      </select>
                      <div className="relative flex-1 min-w-0">
                        <Phone className="h-4 w-4 adv-muted absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          required={mode === 'phone'}
                          autoComplete="tel-national"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          placeholder="712 345 678"
                          className="w-full min-h-[46px] pl-9 pr-3 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                        />
                      </div>
                    </div>
                  </label>

                  <div className="space-y-1">
                    <span className="text-[11px] font-medium adv-muted block">Send verification code via</span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPhoneChannel('sms')}
                        className={`min-h-[40px] rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          phoneChannel === 'sms'
                            ? 'adv-primary-bg border-transparent'
                            : 'adv-surface-subtle adv-border'
                        }`}
                      >
                        <MessageSquare className="h-3.5 w-3.5" /> SMS Message
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhoneChannel('whatsapp')}
                        className={`min-h-[40px] rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          phoneChannel === 'whatsapp'
                            ? 'bg-emerald-600 text-white border-transparent'
                            : 'adv-surface-subtle adv-border'
                        }`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {(mode === 'signin' || mode === 'register') && (
                <label className="block space-y-1">
                  <span className="text-xs font-medium adv-muted">Password</span>
                  <div className="relative">
                    <Lock className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 8 characters"
                      className="w-full min-h-[46px] pl-10 pr-11 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(!showPass)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg adv-muted hover:adv-surface cursor-pointer"
                    >
                      {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </label>
              )}

              {mode === 'register' && (
                <>
                  <label className="block space-y-1">
                    <span className="text-xs font-medium adv-muted">Confirm Password</span>
                    <div className="relative">
                      <Lock className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full min-h-[46px] pl-10 pr-4 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                      />
                    </div>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-medium adv-muted">Region</span>
                    <select
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[48px] rounded-xl adv-primary-bg text-sm font-semibold cursor-pointer disabled:opacity-60 transition-opacity"
              >
                {submitting
                  ? 'Please wait…'
                  : mode === 'signin'
                    ? 'Sign In'
                    : mode === 'register'
                      ? phoneInput.trim()
                        ? `Create Account & Send ${channelLabel(phoneChannel)} Code`
                        : 'Create Account'
                      : mode === 'phone'
                        ? `Send ${channelLabel(phoneChannel)} Code`
                        : 'Send Reset Link'}
              </button>
            </form>
          )}

          {!otpStep && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
              {mode === 'signin' ? (
                <>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="adv-primary-text font-medium hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="adv-muted hover:underline cursor-pointer"
                  >
                    First time? Register
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="adv-primary-text font-medium hover:underline cursor-pointer"
                >
                  Already have an account? Sign In
                </button>
              )}

              {allowGuestDismiss && (
                <button
                  type="button"
                  onClick={onClose}
                  className="adv-muted hover:underline cursor-pointer"
                >
                  Browse as guest
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
