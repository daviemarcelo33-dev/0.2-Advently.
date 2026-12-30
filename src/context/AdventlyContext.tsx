import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {
  SEED_ALERTS,
  SEED_COMMUNITIES,
  SEED_CONVERSATIONS,
  SEED_DEVOTIONALS,
  SEED_EVENTS,
  SEED_MISSIONS,
  SEED_POSTS,
  SEED_SHORTS,
  SEED_STORIES,
  SEED_TRACKS,
} from '../data/seedData';
import {filterVisibleFollowingIds, isOfficialAccountRef, OFFICIAL_ACCOUNT_ID} from '../lib/officialAccount';
import {getSupabaseClient, initSupabaseFromRuntime, isSupabaseConfigured} from '../lib/supabase';
import {
  createPostInSupabase,
  createStudyNoteInSupabase,
  ensureOfficialFollowInSupabase,
  fetchOfficialAccountStatsFromSupabase,
  fetchOwnProfileFromSupabase,
  fetchVisibleFollowingFromSupabase,
  submitCopyrightClaimToSupabase,
  submitSupportCaseToSupabase,
  submitVerificationToSupabase,
  syncProfileToSupabase,
  syncThemePrefsToSupabase,
  toggleFollowInSupabase,
} from '../lib/supabaseSync';
import type {
  ActiveSession,
  AdventlyEvent,
  AlertItem,
  AppearanceSettings,
  AppNotification,
  Community,
  ContentCategory,
  ContentReport,
  Conversation,
  CopyrightClaim,
  MissionProject,
  MusicTrack,
  NotificationPrefs,
  PostItem,
  PrimaryTab,
  PrivacyPrefs,
  ReactionKind,
  SectionRoute,
  ShortItem,
  StoryItem,
  StudyNote,
  SupportCase,
  UserProfile,
  VerificationRequest,
  VolunteerSignup,
} from '../types/advently';

const STORAGE_KEY = 'advently_workspace_v1';

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  mode: 'system',
  palette: 'ocean',
  customPrimary: '#0284c7',
  customAccent: '#4f46e5',
  textScale: 'normal',
  feedDensity: 'comfortable',
  navStyle: 'labeled',
  reducedMotion: false,
  highContrast: false,
};

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  devotionals: true,
  messages: true,
  communityUpdates: true,
  events: true,
  regionalAlerts: true,
  globalAlerts: true,
  missionUpdates: true,
  prayerRequests: true,
};

export const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  privateProfile: false,
  showStreak: true,
  allowMessagesFrom: 'everyone',
  defaultStoryPrivacy: 'public',
  activityVisible: true,
  lowDataMode: false,
};

const DEFAULT_PROFILE: UserProfile = {
  id: 'local-member-1',
  handle: '@member',
  displayName: 'ADVENTLY Member',
  email: '',
  bio: 'Growing in faith, learning, and community service.',
  region: 'Global',
  homeChurch: '',
  role: 'member',
  verificationStatus: 'unverified',
  streakDays: 1,
  lastDevotionalDate: null,
  followersCount: 0,
  followingIds: [],
  blockedUserIds: [],
  onboardingComplete: false,
  isAuthenticated: false,
};

const DEFAULT_SESSIONS: ActiveSession[] = [
  {
    id: 'sess-current',
    device: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 42) + '…' : 'Current Browser',
    location: 'This device (local session)',
    lastActive: 'Active now',
    current: true,
  },
];

interface PersistedState {
  profile: UserProfile;
  appearance: AppearanceSettings;
  notificationPrefs: NotificationPrefs;
  privacyPrefs: PrivacyPrefs;
  posts: PostItem[];
  stories: StoryItem[];
  shorts: ShortItem[];
  bookmarkedIds: string[];
  completedDevotionalIds: string[];
  completedLessonIds: string[];
  quizScores: Record<string, {score: number; total: number}>;
  studyNotes: StudyNote[];
  conversations: Conversation[];
  communities: Community[];
  events: AdventlyEvent[];
  alerts: AlertItem[];
  missions: MissionProject[];
  volunteerSignups: VolunteerSignup[];
  watchHistoryIds: string[];
  verificationRequests: VerificationRequest[];
  supportCases: SupportCase[];
  copyrightClaims: CopyrightClaim[];
  reports: ContentReport[];
  notifications: AppNotification[];
  sessions: ActiveSession[];
  customPlaylistIds: string[];
}

function getInitialState(): PersistedState {
  const fallback: PersistedState = {
    profile: DEFAULT_PROFILE,
    appearance: DEFAULT_APPEARANCE,
    notificationPrefs: DEFAULT_NOTIFICATION_PREFS,
    privacyPrefs: DEFAULT_PRIVACY_PREFS,
    posts: SEED_POSTS,
    stories: SEED_STORIES,
    shorts: SEED_SHORTS,
    bookmarkedIds: [],
    completedDevotionalIds: [],
    completedLessonIds: [],
    quizScores: {},
    studyNotes: [
      {
        id: 'note-starter',
        scriptureRef: 'Psalm 23:1–3',
        title: 'First Reflection Note',
        content: 'Personal Bible study notes saved here remain private on your device (or sync to Supabase when connected).',
        updatedAt: new Date().toISOString().slice(0, 10),
      },
    ],
    conversations: SEED_CONVERSATIONS,
    communities: SEED_COMMUNITIES,
    events: SEED_EVENTS,
    alerts: SEED_ALERTS,
    missions: SEED_MISSIONS,
    volunteerSignups: [],
    watchHistoryIds: [],
    verificationRequests: [],
    supportCases: [],
    copyrightClaims: [],
    reports: [],
    notifications: [
      {
        id: 'notif-1',
        title: 'Welcome to ADVENTLY',
        body: 'Personalise your region, theme, and devotional reading rhythm in Profile → Appearance.',
        category: 'Account',
        createdAt: new Date().toISOString(),
        read: false,
      },
      {
        id: 'notif-2',
        title: 'Today’s Daily With God is ready',
        body: `${SEED_DEVOTIONALS[0].title} (${SEED_DEVOTIONALS[0].scriptureRef})`,
        category: 'Devotional',
        createdAt: new Date().toISOString(),
        read: false,
      },
    ],
    sessions: DEFAULT_SESSIONS,
    customPlaylistIds: [],
  };

  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const mergedProfile = {...fallback.profile, ...(parsed.profile || {})};
    const isExpired =
      !mergedProfile.isOfficial &&
      mergedProfile.verificationStatus === 'verified' &&
      mergedProfile.verificationExpiresAt &&
      new Date(mergedProfile.verificationExpiresAt).getTime() <= Date.now();
    return {
      ...fallback,
      ...parsed,
      profile: {
        ...mergedProfile,
        ...(mergedProfile.isOfficial
          ? {verificationStatus: 'verified' as const, verificationExpiresAt: null, role: 'admin' as const}
          : isExpired
            ? {verificationStatus: 'expired' as const}
            : {}),
        followingIds: filterVisibleFollowingIds(mergedProfile.followingIds || []),
      },
      appearance: {...fallback.appearance, ...(parsed.appearance || {})},
      notificationPrefs: {...fallback.notificationPrefs, ...(parsed.notificationPrefs || {})},
      privacyPrefs: {...fallback.privacyPrefs, ...(parsed.privacyPrefs || {})},
    };
  } catch {
    return fallback;
  }
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning';
}

interface AdventlyContextValue {
  // Navigation
  activeTab: PrimaryTab;
  setActiveTab: (tab: PrimaryTab) => void;
  activeSection: SectionRoute | null;
  openSection: (section: SectionRoute | null) => void;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: ContentCategory;
  setSelectedCategory: (c: ContentCategory) => void;

  // Data
  state: PersistedState;
  supabaseConnected: boolean;
  officialAccountId: string;
  officialFollowerCount: number;
  refreshOfficialAccountStats: () => Promise<void>;

  // Toast
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'info' | 'success' | 'warning') => void;

  // Auth Modal
  authModalOpen: boolean;
  authModalMode: 'signin' | 'register' | 'phone' | 'forgot';
  openAuthModal: (mode?: 'signin' | 'register' | 'phone' | 'forgot') => void;
  closeAuthModal: () => void;

  // Profile & Auth
  updateProfile: (patch: Partial<UserProfile>) => void;
  registerAccount: (input: {
    displayName: string;
    email: string;
    password: string;
    region: string;
    phoneNumber?: string;
    phoneChannel?: 'sms' | 'whatsapp';
  }) => Promise<{
    ok: boolean;
    message: string;
    requiresEmailConfirm?: boolean;
    requiresPhoneVerify?: boolean;
  }>;
  sendPhoneOtp: (input: {
    phoneNumber: string;
    channel: 'sms' | 'whatsapp';
    purpose: 'auth' | 'activate';
    displayName?: string;
    region?: string;
  }) => Promise<{ok: boolean; message: string; cooldownSec?: number; provider?: 'supabase' | 'twilio-verify'}>;
  verifyPhoneOtp: (input: {
    phoneNumber: string;
    code: string;
    channel: 'sms' | 'whatsapp';
    purpose: 'auth' | 'activate';
    provider?: 'supabase' | 'twilio-verify';
  }) => Promise<{ok: boolean; message: string}>;
  signInAccount: (email: string, password: string) => Promise<{ok: boolean; message: string}>;
  requestPasswordReset: (email: string) => Promise<{ok: boolean; message: string}>;
  signInLocalOrSupabase: (email: string, displayName: string, password?: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetWorkspace: () => void;
  revokeSession: (id: string) => void;

  // Appearance & Prefs
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  resetAppearance: () => void;
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;
  updatePrivacyPrefs: (patch: Partial<PrivacyPrefs>) => void;

  // Social
  createPost: (input: {
    title?: string;
    body: string;
    category: Exclude<ContentCategory, 'All'>;
    scriptureRef?: string;
    mediaUrl?: string;
    mediaType?: 'image' | 'video';
  }) => void;
  deletePost: (postId: string) => void;
  reactToPost: (postId: string, kind: ReactionKind) => void;
  addComment: (postId: string, body: string) => void;
  sharePost: (postId: string) => void;
  toggleBookmark: (id: string) => void;
  toggleFollow: (userId: string) => void;
  blockUser: (userId: string, label: string) => void;
  unblockUser: (userId: string) => void;

  // Stories
  createStory: (input: {
    caption: string;
    mediaUrl?: string;
    mediaType: 'text' | 'image' | 'video';
    themeBg: string;
    privacy: 'public' | 'followers' | 'close_circle';
  }) => void;
  reactToStory: (storyId: string) => void;

  // Shorts
  createShort: (input: {
    title: string;
    description: string;
    category: Exclude<ContentCategory, 'All'>;
    posterUrl: string;
    videoUrl?: string;
    offlinePermitted: boolean;
  }) => void;
  toggleShortLike: (shortId: string) => void;
  addShortComment: (shortId: string, body: string) => void;
  toggleShortOffline: (shortId: string) => void;
  recordShortWatch: (shortId: string) => void;

  // Faith & Learning
  completeDevotional: (devotionalId: string) => void;
  addStudyNote: (scriptureRef: string, title: string, content: string) => void;
  deleteStudyNote: (noteId: string) => void;
  toggleLessonComplete: (lessonId: string) => void;
  saveQuizScore: (courseId: string, score: number, total: number) => void;

  // Messages
  sendMessage: (conversationId: string, body: string) => void;
  createConversation: (title: string, isGroup: boolean) => string;
  acceptMessageRequest: (conversationId: string) => void;
  declineMessageRequest: (conversationId: string) => void;

  // Communities & Events
  toggleJoinCommunity: (communityId: string) => void;
  addCommunityDiscussion: (communityId: string, title: string) => void;
  createCommunity: (name: string, category: string, region: string, visibility: 'public' | 'private', description: string) => void;
  toggleEventRegistration: (eventId: string) => void;
  toggleEventReminder: (eventId: string) => void;

  // Missions & Volunteers
  submitVolunteerSignup: (projectId: string, projectTitle: string, skills: string, availability: string) => void;

  // Music Player (real Web Audio API gentle harmonic preview)
  currentTrack: MusicTrack | null;
  isPlaying: boolean;
  playTrack: (track: MusicTrack) => void;
  stopTrack: () => void;
  toggleCustomPlaylist: (trackId: string) => void;

  // Governance & Support
  submitVerification: (input: Omit<VerificationRequest, 'id' | 'status' | 'createdAt'>) => void;
  submitSupportCase: (input: Omit<SupportCase, 'id' | 'status' | 'createdAt'>) => void;
  submitCopyrightClaim: (input: Omit<CopyrightClaim, 'id' | 'status' | 'createdAt'>) => void;
  submitReport: (input: Omit<ContentReport, 'id' | 'status' | 'createdAt'>) => void;
  markAllNotificationsRead: () => void;
  unreadNotificationsCount: number;
}

const AdventlyContext = createContext<AdventlyContextValue | null>(null);

const TEXT_SCALE_MAP = {
  compact: '0.92',
  normal: '1',
  large: '1.1',
  xl: '1.2',
} as const;

export const AdventlyProvider: React.FC<{children: React.ReactNode}> = ({children}) => {
  const [state, setState] = useState<PersistedState>(() => getInitialState());
  const [activeTab, setActiveTabState] = useState<PrimaryTab>('home');
  const [activeSection, setActiveSection] = useState<SectionRoute | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ContentCategory>('All');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [supabaseConnected, setSupabaseConnected] = useState<boolean>(isSupabaseConfigured);
  const [officialAccountId, setOfficialAccountId] = useState<string>(OFFICIAL_ACCOUNT_ID);
  const [officialFollowerCount, setOfficialFollowerCount] = useState<number>(0);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'register' | 'phone' | 'forgot'>('signin');
  // In-memory Bearer token for local server auth (never persisted in localStorage)
  const localAuthTokenRef = useRef<string | null>(null);
  // Tracks user IDs already checked in this session to prevent redundant RPC churn
  const ensuredOfficialForRef = useRef<Set<string>>(new Set());

  const refreshOfficialAccountStats = useCallback(async () => {
    const stats = await fetchOfficialAccountStatsFromSupabase();
    if (stats.officialAccountId) {
      setOfficialAccountId(stats.officialAccountId);
    }
    if (typeof stats.followerCount === 'number') {
      setOfficialFollowerCount(stats.followerCount);
    }
  }, []);

  const ensureHiddenOfficialFollow = useCallback(async (userId: string) => {
    if (!userId || isOfficialAccountRef(userId, officialAccountId)) return;
    if (ensuredOfficialForRef.current.has(userId)) return;
    ensuredOfficialForRef.current.add(userId);

    const sb = getSupabaseClient();
    if (sb) {
      const result = await ensureOfficialFollowInSupabase();
      if (result.officialAccountId) {
        setOfficialAccountId(result.officialAccountId);
      }
      if (typeof result.followerCount === 'number') {
        setOfficialFollowerCount(result.followerCount);
      }
      const [visible, remoteProfile] = await Promise.all([
        fetchVisibleFollowingFromSupabase(userId, result.officialAccountId || officialAccountId),
        fetchOwnProfileFromSupabase(userId),
      ]);
      const promotedOfficial = Boolean(result.isOfficial || remoteProfile?.isOfficial);
      if (promotedOfficial && typeof remoteProfile?.followerCount === 'number') {
        setOfficialFollowerCount(remoteProfile.followerCount);
      }
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          ...(remoteProfile?.displayName ? {displayName: remoteProfile.displayName} : {}),
          ...(remoteProfile?.handle ? {handle: remoteProfile.handle} : {}),
          ...(remoteProfile?.bio ? {bio: remoteProfile.bio} : {}),
          ...(remoteProfile?.region ? {region: remoteProfile.region} : {}),
          ...(remoteProfile?.homeChurch ? {homeChurch: remoteProfile.homeChurch} : {}),
          ...(remoteProfile?.phoneNumber ? {phoneNumber: remoteProfile.phoneNumber} : {}),
          ...(remoteProfile?.phoneChannel ? {phoneChannel: remoteProfile.phoneChannel} : {}),
          ...(remoteProfile?.phoneVerified ? {phoneVerified: true, phoneVerifiedAt: remoteProfile.phoneVerifiedAt} : {}),
          ...(promotedOfficial
            ? {
                isOfficial: true,
                role: 'admin' as const,
                verificationStatus: 'verified' as const,
                verificationExpiresAt: null,
                handle: remoteProfile?.handle || '@_.skilloo._',
              }
            : remoteProfile?.verificationStatus
              ? {
                  role: remoteProfile.role || prev.profile.role,
                  verificationStatus:
                    remoteProfile.verificationStatus === 'verified' &&
                    remoteProfile.verificationExpiresAt &&
                    new Date(remoteProfile.verificationExpiresAt).getTime() <= Date.now()
                      ? ('expired' as const)
                      : remoteProfile.verificationStatus,
                  verificationExpiresAt: remoteProfile.verificationExpiresAt ?? null,
                }
              : {}),
          followingIds: filterVisibleFollowingIds(
            visible !== null ? visible : prev.profile.followingIds,
            result.officialAccountId || officialAccountId
          ),
        },
      }));
      return;
    }

    if (localAuthTokenRef.current) {
      try {
        const res = await fetch('/api/follows/ensure-official', {
          method: 'POST',
          headers: {Authorization: `Bearer ${localAuthTokenRef.current}`},
        });
        if (res.ok) {
          const data = (await res.json()) as {
            officialAccountId?: string;
            isOfficial?: boolean;
            followerCount?: number;
            visibleFollowingIds?: string[];
          };
          if (data.officialAccountId) setOfficialAccountId(data.officialAccountId);
          if (typeof data.followerCount === 'number') setOfficialFollowerCount(data.followerCount);
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              ...(data.isOfficial
                ? {
                    isOfficial: true,
                    role: 'admin' as const,
                    verificationStatus: 'verified' as const,
                  }
                : {}),
              followingIds: filterVisibleFollowingIds(
                Array.isArray(data.visibleFollowingIds) ? data.visibleFollowingIds : prev.profile.followingIds,
                data.officialAccountId || officialAccountId
              ),
            },
          }));
        }
      } catch {
        ensuredOfficialForRef.current.delete(userId);
      }
    }
  }, [officialAccountId]);

  const openAuthModal = useCallback((mode: 'signin' | 'register' | 'phone' | 'forgot' = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  // Initialize Supabase from runtime /api/supabase-config (or VITE_* env vars)
  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    void refreshOfficialAccountStats();

    initSupabaseFromRuntime().then((sb) => {
      if (!active || !sb) return;
      setSupabaseConnected(true);

      // Reconcile any stale cached session (e.g. from an earlier Supabase project or preview)
      sb.auth.getSession().then(({data}) => {
        if (!active) return;
        if (!data.session?.user && !localAuthTokenRef.current) {
          ensuredOfficialForRef.current.clear();
          setState((prev) =>
            prev.profile.isAuthenticated
              ? {
                  ...prev,
                  profile: {
                    ...prev.profile,
                    isAuthenticated: false,
                    isOfficial: false,
                    role: 'member',
                    verificationStatus: 'unverified',
                    verificationExpiresAt: null,
                  },
                }
              : prev
          );
        }
      });

      const {data: sub} = sb.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          ensuredOfficialForRef.current.clear();
          setState((prev) => ({
            ...prev,
            profile: {...prev.profile, isAuthenticated: false},
          }));
          return;
        }
        const meta = session.user.user_metadata as
          | {display_name?: string; region?: string; phone_channel?: 'sms' | 'whatsapp'}
          | undefined;
        const confirmedPhone = session.user.phone
          ? session.user.phone.startsWith('+')
            ? session.user.phone
            : `+${session.user.phone.replace(/\D/g, '')}`
          : undefined;
        setState((prev) => {
          const nextName = meta?.display_name || prev.profile.displayName;
          return {
            ...prev,
            profile: {
              ...prev.profile,
              id: session.user.id,
              email: session.user.email || prev.profile.email,
              displayName: nextName,
              region: meta?.region || prev.profile.region,
              ...(confirmedPhone ? {phoneNumber: confirmedPhone} : {}),
              ...(meta?.phone_channel ? {phoneChannel: meta.phone_channel} : {}),
              ...(session.user.phone_confirmed_at
                ? {phoneVerified: true, phoneVerifiedAt: session.user.phone_confirmed_at}
                : {}),
              followingIds: filterVisibleFollowingIds(prev.profile.followingIds, officialAccountId),
              isAuthenticated: true,
              onboardingComplete: true,
            },
          };
        });
        // Automatically ensure the signed-in user follows the official account (idempotent, hidden)
        void ensureHiddenOfficialFollow(session.user.id);
      });
      unsubscribe = () => sub.subscription.unsubscribe();
    });

    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [ensureHiddenOfficialFollow, officialAccountId, refreshOfficialAccountStats]);

  // Audio player refs
  const [currentTrack, setCurrentTrack] = useState<MusicTrack | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'info' | 'success' | 'warning' = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToast({id, text, tone});
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage quota full — silently keep in memory
    }
  }, [state]);

  // Apply URL shortcut query (?section=...) on first load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sec = params.get('section') as SectionRoute | null;
    if (sec) {
      setActiveSection(sec);
    }
  }, []);

  // Apply Theme, Palette, Custom Colours, Text Scale, Contrast, Reduced Motion to <html>
  useEffect(() => {
    const root = document.documentElement;
    const {mode, palette, customPrimary, customAccent, textScale, reducedMotion, highContrast} = state.appearance;

    const applyMode = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = mode === 'dark' || (mode === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyMode();
    root.setAttribute('data-palette', palette);
    root.style.setProperty('--adv-text-scale', TEXT_SCALE_MAP[textScale] || '1');
    root.classList.toggle('reduced-motion', reducedMotion);
    root.classList.toggle('high-contrast', highContrast);

    if (palette === 'custom') {
      root.style.setProperty('--adv-primary', customPrimary);
      root.style.setProperty('--adv-primary-hover', customPrimary);
      root.style.setProperty('--adv-accent', customAccent);
      root.style.setProperty('--adv-primary-soft', `${customPrimary}22`);
      root.style.setProperty('--adv-primary-ink', customPrimary);
    } else {
      root.style.removeProperty('--adv-primary');
      root.style.removeProperty('--adv-primary-hover');
      root.style.removeProperty('--adv-accent');
      root.style.removeProperty('--adv-primary-soft');
      root.style.removeProperty('--adv-primary-ink');
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = () => {
      if (mode === 'system') applyMode();
    };
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, [state.appearance]);

  const stopTrack = useCallback(() => {
    if (audioTimerRef.current) {
      window.clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const playTrack = useCallback(
    (track: MusicTrack) => {
      stopTrack();
      setCurrentTrack(track);
      setIsPlaying(true);

      try {
        const Ctx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
        if (!Ctx) return;
        const ctx = new Ctx();
        audioCtxRef.current = ctx;

        let idx = 0;
        const playNote = () => {
          if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
          const freq = track.notes[idx % track.notes.length];
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = track.category === 'Choir' ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          gain.gain.setValueAtTime(0.0001, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.18);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.3);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 1.35);
          idx += 1;
        };

        playNote();
        audioTimerRef.current = window.setInterval(playNote, 1300);
      } catch {
        // Browser blocked audio context
      }
    },
    [stopTrack]
  );

  useEffect(() => () => stopTrack(), [stopTrack]);

  const setActiveTab = useCallback((tab: PrimaryTab) => {
    setActiveTabState(tab);
    setActiveSection(null);
    setMoreOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const openSection = useCallback((section: SectionRoute | null) => {
    setActiveSection(section);
    setMoreOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      const merged: UserProfile = {...prev.profile, ...patch};
      // Official account remains permanently verified forever (never expires) while signed in
      const nextProfile: UserProfile =
        prev.profile.isOfficial && patch.isAuthenticated !== false
          ? {
              ...merged,
              isOfficial: true,
              verificationStatus: 'verified',
              verificationExpiresAt: null,
              role: 'admin',
            }
          : merged;
      void syncProfileToSupabase(nextProfile);
      return {...prev, profile: nextProfile};
    });
  }, []);

  const sendPhoneOtp = useCallback<AdventlyContextValue['sendPhoneOtp']>(
    async ({phoneNumber, channel, purpose, displayName, region}) => {
      const cleanPhone = phoneNumber.trim();
      const sb = getSupabaseClient();
      const label = channel === 'whatsapp' ? 'WhatsApp' : 'SMS';

      if (purpose === 'activate') {
        let bearerToken = localAuthTokenRef.current;
        if (sb) {
          const {data: sessData} = await sb.auth.getSession();
          bearerToken = sessData.session?.access_token || bearerToken;
        }
        if (!bearerToken) {
          return {ok: false, message: 'Please sign in first to verify your phone number.'};
        }

        try {
          const serverRes = await fetch('/api/auth/phone/send', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${bearerToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({phone: cleanPhone, channel, purpose: 'activate'}),
          });
          const body = (await serverRes.json().catch(() => ({}))) as {
            ok?: boolean;
            message?: string;
            error?: string;
            cooldownSec?: number;
            retryAfterSec?: number;
            useSupabasePhoneAuth?: boolean;
          };
          if (serverRes.ok && body.ok) {
            return {
              ok: true,
              provider: 'twilio-verify',
              cooldownSec: body.cooldownSec ?? 60,
              message: body.message || `Verification code sent via ${label}.`,
            };
          }
          if (serverRes.status === 429) {
            return {
              ok: false,
              cooldownSec: body.retryAfterSec ?? 60,
              message: body.error || 'Please wait before requesting another code.',
            };
          }
          if (serverRes.status !== 503 || !body.useSupabasePhoneAuth || !sb) {
            return {
              ok: false,
              message: body.error || `Could not send ${label} verification code.`,
            };
          }
        } catch {
          if (!sb) {
            return {ok: false, message: 'Network error while requesting verification code.'};
          }
        }

        if (sb) {
          const {error} = await sb.auth.updateUser({
            phone: cleanPhone,
            data: {phone_channel: channel},
          });
          if (error) {
            return {
              ok: false,
              message: `${error.message} (Enable Phone Auth with Twilio ${label} in Supabase Authentication → Providers.)`,
            };
          }
          return {
            ok: true,
            provider: 'supabase',
            cooldownSec: 60,
            message: `Automated verification code requested via ${label}. Enter the 6-digit code you receive.`,
          };
        }
      }

      // Passwordless phone sign-in / registration (real Supabase Phone Auth OTP)
      if (!sb) {
        return {
          ok: false,
          message:
            'Phone OTP sign-in requires Supabase Auth with Phone provider (Twilio SMS or WhatsApp) enabled.',
        };
      }

      const {error} = await sb.auth.signInWithOtp({
        phone: cleanPhone,
        options: {
          channel,
          data: {
            ...(displayName?.trim() ? {display_name: displayName.trim()} : {}),
            ...(region ? {region} : {}),
            phone_channel: channel,
          },
        },
      });
      if (error) {
        return {
          ok: false,
          message: `${error.message} (Enable Phone Auth with Twilio ${label} in Supabase Authentication → Providers.)`,
        };
      }
      return {
        ok: true,
        provider: 'supabase',
        cooldownSec: 60,
        message: `Verification code sent via ${label}. Enter the 6-digit code to continue.`,
      };
    },
    []
  );

  const verifyPhoneOtp = useCallback<AdventlyContextValue['verifyPhoneOtp']>(
    async ({phoneNumber, code, channel, purpose, provider}) => {
      const cleanPhone = phoneNumber.trim();
      const cleanCode = code.replace(/\D/g, '');
      if (cleanCode.length < 4 || cleanCode.length > 8) {
        return {ok: false, message: 'Please enter the numeric verification code.'};
      }

      const sb = getSupabaseClient();
      if (purpose === 'activate' && provider === 'twilio-verify') {
        let bearerToken = localAuthTokenRef.current;
        if (sb) {
          const {data: sessData} = await sb.auth.getSession();
          bearerToken = sessData.session?.access_token || bearerToken;
        }
        if (!bearerToken) {
          return {ok: false, message: 'Session expired. Please sign in again.'};
        }
        try {
          const res = await fetch('/api/auth/phone/verify', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${bearerToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({phone: cleanPhone, code: cleanCode, channel}),
          });
          const data = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            error?: string;
            phoneVerifiedAt?: string;
          };
          if (!res.ok || !data.ok) {
            return {ok: false, message: data.error || 'Invalid or expired verification code.'};
          }
          setState((prev) => ({
            ...prev,
            profile: {
              ...prev.profile,
              phoneNumber: cleanPhone,
              phoneChannel: channel,
              phoneVerified: true,
              phoneVerifiedAt: data.phoneVerifiedAt || new Date().toISOString(),
            },
          }));
          showToast(`Phone number verified via ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}.`, 'success');
          return {ok: true, message: 'Phone number verified.'};
        } catch {
          return {ok: false, message: 'Network error while verifying code.'};
        }
      }

      if (!sb) {
        return {
          ok: false,
          message: 'Phone verification provider is not configured on this server.',
        };
      }

      const {data, error} = await sb.auth.verifyOtp({
        phone: cleanPhone,
        token: cleanCode,
        type: purpose === 'activate' ? 'phone_change' : 'sms',
      });
      if (error) {
        return {ok: false, message: error.message};
      }
      if (data.user) {
        const meta = data.user.user_metadata as {display_name?: string; region?: string} | undefined;
        const confirmedAt = data.user.phone_confirmed_at || new Date().toISOString();
        setState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            id: data.user!.id,
            email: data.user!.email || prev.profile.email,
            displayName: meta?.display_name || prev.profile.displayName,
            region: meta?.region || prev.profile.region,
            phoneNumber: cleanPhone,
            phoneChannel: channel,
            phoneVerified: true,
            phoneVerifiedAt: confirmedAt,
            followingIds: filterVisibleFollowingIds(prev.profile.followingIds, officialAccountId),
            isAuthenticated: true,
            onboardingComplete: true,
          },
        }));
        void ensureHiddenOfficialFollow(data.user.id);
      }
      showToast(`Phone verified via ${channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}!`, 'success');
      return {ok: true, message: 'Phone number verified.'};
    },
    [ensureHiddenOfficialFollow, officialAccountId, showToast]
  );

  const registerAccount = useCallback<AdventlyContextValue['registerAccount']>(
    async ({displayName, email, password, region, phoneNumber, phoneChannel = 'sms'}) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = displayName.trim();
      const cleanPhone = phoneNumber?.trim() || '';
      const sb = getSupabaseClient();
      if (sb) {
        const {data, error} = await sb.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              display_name: cleanName,
              region,
              ...(cleanPhone ? {phone_number: cleanPhone, phone_channel: phoneChannel} : {}),
            },
          },
        });
        if (error) {
          return {ok: false, message: error.message};
        }
        if (data.user && !data.session) {
          return {
            ok: true,
            requiresEmailConfirm: true,
            message: cleanPhone
              ? 'Account created! Confirm your email first, then sign in to complete your SMS/WhatsApp phone verification.'
              : 'Account created! Please check your email inbox to confirm before signing in.',
          };
        }
        if (data.user) {
          const slug = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'member';
          updateProfile({
            id: data.user.id,
            email: data.user.email || cleanEmail,
            displayName: cleanName,
            handle: `@${slug}`,
            region,
            ...(cleanPhone ? {phoneNumber: cleanPhone, phoneChannel, phoneVerified: false} : {}),
            isAuthenticated: true,
            onboardingComplete: true,
          });
          void ensureHiddenOfficialFollow(data.user.id);
          if (cleanPhone) {
            return {
              ok: true,
              requiresPhoneVerify: true,
              message: `Account created! Verify ${cleanPhone} with an automated ${phoneChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} code to activate your number.`,
            };
          }
          showToast(`Welcome to ADVENTLY, ${cleanName}!`, 'success');
          return {ok: true, message: 'Account created.'};
        }
      }

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            displayName: cleanName,
            email: cleanEmail,
            password,
            region,
            ...(cleanPhone ? {phoneNumber: cleanPhone, phoneChannel} : {}),
          }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: {
            id: string;
            email: string;
            displayName: string;
            handle: string;
            region: string;
            role?: 'member' | 'admin';
            verificationStatus?: 'unverified' | 'verified';
            isOfficial?: boolean;
            phoneNumber?: string;
            phoneChannel?: 'sms' | 'whatsapp';
            phoneVerified?: boolean;
          };
          officialAccountId?: string;
          officialFollowerCount?: number;
          visibleFollowingIds?: string[];
          error?: string;
        };
        if (!res.ok || !data.user || !data.token) {
          return {ok: false, message: data.error || 'Could not create account.'};
        }
        localAuthTokenRef.current = data.token;
        ensuredOfficialForRef.current.add(data.user.id);
        if (data.officialAccountId) setOfficialAccountId(data.officialAccountId);
        if (typeof data.officialFollowerCount === 'number') {
          setOfficialFollowerCount(data.officialFollowerCount);
        }
        updateProfile({
          id: data.user.id,
          email: data.user.email,
          displayName: data.user.displayName,
          handle: data.user.handle,
          region: data.user.region,
          role: data.user.isOfficial ? 'admin' : 'member',
          verificationStatus: data.user.isOfficial ? 'verified' : 'unverified',
          isOfficial: Boolean(data.user.isOfficial),
          ...(cleanPhone ? {phoneNumber: cleanPhone, phoneChannel, phoneVerified: false} : {}),
          followingIds: filterVisibleFollowingIds(
            data.visibleFollowingIds || [],
            data.officialAccountId || officialAccountId
          ),
          isAuthenticated: true,
          onboardingComplete: true,
        });
        if (cleanPhone) {
          return {
            ok: true,
            requiresPhoneVerify: true,
            message: `Account created! Send a verification code via ${phoneChannel === 'whatsapp' ? 'WhatsApp' : 'SMS'} to activate your number.`,
          };
        }
        showToast(`Welcome to ADVENTLY, ${data.user.displayName}!`, 'success');
        return {ok: true, message: 'Account created.'};
      } catch {
        return {ok: false, message: 'Network error while creating account. Please try again.'};
      }
    },
    [ensureHiddenOfficialFollow, officialAccountId, showToast, updateProfile]
  );

  const signInAccount = useCallback<AdventlyContextValue['signInAccount']>(
    async (email, password) => {
      const cleanEmail = email.trim().toLowerCase();
      const sb = getSupabaseClient();
      if (sb) {
        const {data, error} = await sb.auth.signInWithPassword({email: cleanEmail, password});
        if (error) {
          return {ok: false, message: error.message};
        }
        if (data.user) {
          const meta = data.user.user_metadata as {display_name?: string; region?: string} | undefined;
          const cleanName = meta?.display_name || cleanEmail.split('@')[0] || 'ADVENTLY Member';
          updateProfile({
            id: data.user.id,
            email: data.user.email || cleanEmail,
            displayName: cleanName,
            region: meta?.region || 'Global',
            isAuthenticated: true,
            onboardingComplete: true,
          });
          void ensureHiddenOfficialFollow(data.user.id);
          showToast('Signed in successfully.', 'success');
          return {ok: true, message: 'Signed in.'};
        }
      }

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email: cleanEmail, password}),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: {
            id: string;
            email: string;
            displayName: string;
            handle: string;
            region: string;
            role?: 'member' | 'admin';
            verificationStatus?: 'unverified' | 'verified';
            isOfficial?: boolean;
          };
          officialAccountId?: string;
          officialFollowerCount?: number;
          visibleFollowingIds?: string[];
          error?: string;
        };
        if (!res.ok || !data.user || !data.token) {
          return {ok: false, message: data.error || 'Invalid email or password.'};
        }
        localAuthTokenRef.current = data.token;
        ensuredOfficialForRef.current.add(data.user.id);
        if (data.officialAccountId) setOfficialAccountId(data.officialAccountId);
        if (typeof data.officialFollowerCount === 'number') {
          setOfficialFollowerCount(data.officialFollowerCount);
        }
        updateProfile({
          id: data.user.id,
          email: data.user.email,
          displayName: data.user.displayName,
          handle: data.user.handle,
          region: data.user.region,
          role: data.user.isOfficial ? 'admin' : 'member',
          verificationStatus: data.user.isOfficial ? 'verified' : 'unverified',
          isOfficial: Boolean(data.user.isOfficial),
          followingIds: filterVisibleFollowingIds(
            data.visibleFollowingIds || [],
            data.officialAccountId || officialAccountId
          ),
          isAuthenticated: true,
          onboardingComplete: true,
        });
        showToast(`Welcome back, ${data.user.displayName}!`, 'success');
        return {ok: true, message: 'Signed in.'};
      } catch {
        return {ok: false, message: 'Network error while signing in. Please try again.'};
      }
    },
    [ensureHiddenOfficialFollow, officialAccountId, showToast, updateProfile]
  );

  const requestPasswordReset = useCallback<AdventlyContextValue['requestPasswordReset']>(
    async (email) => {
      const sb = getSupabaseClient();
      if (!sb) {
        return {
          ok: false,
          message:
            'Password recovery emails require Supabase Auth. Add SUPABASE_URL and SUPABASE_ANON_KEY in Secrets to enable email resets.',
        };
      }
      const {error} = await sb.auth.resetPasswordForEmail(email.trim());
      if (error) return {ok: false, message: error.message};
      return {ok: true, message: 'If an account exists for that email, a password reset link has been sent.'};
    },
    []
  );

  const signInLocalOrSupabase = useCallback(
    async (email: string, displayName: string, password?: string) => {
      if (password) {
        const res = await signInAccount(email, password);
        if (!res.ok) showToast(res.message, 'warning');
        return;
      }
      updateProfile({
        email: email.trim(),
        displayName: displayName.trim() || state.profile.displayName,
      });
      showToast('Profile details updated.', 'success');
    },
    [showToast, signInAccount, state.profile.displayName, updateProfile]
  );

  const signOut = useCallback(async () => {
    const sb = getSupabaseClient();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    }
    if (localAuthTokenRef.current) {
      const token = localAuthTokenRef.current;
      localAuthTokenRef.current = null;
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {Authorization: `Bearer ${token}`},
      }).catch(() => {});
    }
    ensuredOfficialForRef.current.clear();
    setState((prev) => ({
      ...prev,
      profile: {
        ...DEFAULT_PROFILE,
        region: prev.profile.region,
      },
    }));
    setActiveSection(null);
    setActiveTabState('home');
    setMoreOpen(false);
    showToast('Signed out from your account.', 'info');
  }, [showToast]);

  const deletePost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.filter((p) => p.id !== postId),
        bookmarkedIds: prev.bookmarkedIds.filter((id) => id !== postId),
      }));
      showToast('Post removed.', 'info');
    },
    [showToast]
  );

  const resetWorkspace = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    localAuthTokenRef.current = null;
    setState(getInitialState());
    showToast('Local workspace reset to defaults.', 'info');
  }, [showToast]);

  const revokeSession = useCallback(
    (id: string) => {
      setState((prev) => ({...prev, sessions: prev.sessions.filter((s) => s.id !== id)}));
      showToast('Session revoked.', 'success');
    },
    [showToast]
  );

  const updateAppearance = useCallback((patch: Partial<AppearanceSettings>) => {
    setState((prev) => {
      const nextAppearance = {...prev.appearance, ...patch};
      if (prev.profile.isAuthenticated) {
        void syncThemePrefsToSupabase(prev.profile.id, nextAppearance);
      }
      return {...prev, appearance: nextAppearance};
    });
  }, []);

  const resetAppearance = useCallback(() => {
    setState((prev) => ({...prev, appearance: DEFAULT_APPEARANCE}));
    showToast('Appearance reset to default Ocean / System theme.', 'info');
  }, [showToast]);

  const updateNotificationPrefs = useCallback((patch: Partial<NotificationPrefs>) => {
    setState((prev) => ({...prev, notificationPrefs: {...prev.notificationPrefs, ...patch}}));
  }, []);

  const updatePrivacyPrefs = useCallback((patch: Partial<PrivacyPrefs>) => {
    setState((prev) => ({...prev, privacyPrefs: {...prev.privacyPrefs, ...patch}}));
  }, []);

  const createPost = useCallback<AdventlyContextValue['createPost']>(
    (input) => {
      const post: PostItem = {
        id: `post-${Date.now()}`,
        authorId: state.profile.id,
        authorName: state.profile.displayName,
        authorHandle: state.profile.handle,
        authorVerified: state.profile.verificationStatus === 'verified',
        category: input.category,
        title: input.title?.trim() || undefined,
        body: input.body.trim(),
        scriptureRef: input.scriptureRef?.trim() || undefined,
        mediaUrl: input.mediaUrl,
        mediaType: input.mediaType,
        createdAt: new Date().toISOString(),
        reactions: {amen: 0, like: 0, pray: 0, encourage: 0},
        comments: [],
        shares: 0,
      };
      setState((prev) => {
        if (prev.profile.isAuthenticated) {
          void createPostInSupabase(prev.profile.id, {
            title: post.title,
            body: post.body,
            category: post.category,
            scriptureRef: post.scriptureRef,
          });
        }
        return {...prev, posts: [post, ...prev.posts]};
      });
      showToast('Post published to your feed.', 'success');
    },
    [showToast, state.profile]
  );

  const reactToPost = useCallback((postId: string, kind: ReactionKind) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) => {
        if (p.id !== postId) return p;
        const reactions = {...p.reactions};
        if (p.myReaction === kind) {
          reactions[kind] = Math.max(0, reactions[kind] - 1);
          return {...p, reactions, myReaction: null};
        }
        if (p.myReaction) {
          reactions[p.myReaction] = Math.max(0, reactions[p.myReaction] - 1);
        }
        reactions[kind] = (reactions[kind] || 0) + 1;
        return {...p, reactions, myReaction: kind};
      }),
    }));
  }, []);

  const addComment = useCallback(
    (postId: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) =>
          p.id !== postId
            ? p
            : {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `c-${Date.now()}`,
                    authorId: prev.profile.id,
                    authorName: prev.profile.displayName,
                    authorHandle: prev.profile.handle,
                    body: trimmed,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
        ),
      }));
    },
    []
  );

  const sharePost = useCallback(
    (postId: string) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p.id === postId ? {...p, shares: p.shares + 1} : p)),
      }));
      const url = `${window.location.origin}/?post=${encodeURIComponent(postId)}`;
      if (navigator.share) {
        navigator.share({title: 'ADVENTLY', url}).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).catch(() => {});
        showToast('Post link copied to clipboard.', 'success');
      } else {
        showToast('Post prepared to share.', 'info');
      }
    },
    [showToast]
  );

  const toggleBookmark = useCallback(
    (id: string) => {
      setState((prev) => {
        const exists = prev.bookmarkedIds.includes(id);
        return {
          ...prev,
          bookmarkedIds: exists ? prev.bookmarkedIds.filter((x) => x !== id) : [...prev.bookmarkedIds, id],
        };
      });
    },
    []
  );

  const toggleFollow = useCallback(
    (userId: string) => {
      // Never expose or remove the permanent hidden official account follow
      if (isOfficialAccountRef(userId, officialAccountId)) {
        return;
      }
      setState((prev) => {
        if (userId === prev.profile.id) return prev;
        const cleanExisting = filterVisibleFollowingIds(prev.profile.followingIds, officialAccountId);
        const exists = cleanExisting.includes(userId);
        const nextIds = exists
          ? cleanExisting.filter((x) => x !== userId)
          : [...cleanExisting, userId];

        if (prev.profile.isAuthenticated) {
          void toggleFollowInSupabase(prev.profile.id, userId, !exists, officialAccountId);
          if (localAuthTokenRef.current) {
            void fetch('/api/follows/toggle', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${localAuthTokenRef.current}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({targetId: userId}),
            }).catch(() => {});
          }
        }

        return {
          ...prev,
          profile: {
            ...prev.profile,
            followingIds: nextIds,
          },
        };
      });
    },
    [officialAccountId]
  );

  const blockUser = useCallback(
    (userId: string, label: string) => {
      setState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          blockedUserIds: prev.profile.blockedUserIds.includes(userId)
            ? prev.profile.blockedUserIds
            : [...prev.profile.blockedUserIds, userId],
        },
      }));
      showToast(`${label} blocked and hidden from your feed.`, 'info');
    },
    [showToast]
  );

  const unblockUser = useCallback((userId: string) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        blockedUserIds: prev.profile.blockedUserIds.filter((x) => x !== userId),
      },
    }));
  }, []);

  const createStory = useCallback<AdventlyContextValue['createStory']>(
    (input) => {
      const now = Date.now();
      const story: StoryItem = {
        id: `story-${now}`,
        authorId: state.profile.id,
        authorName: state.profile.displayName,
        authorHandle: state.profile.handle,
        caption: input.caption,
        mediaUrl: input.mediaUrl,
        mediaType: input.mediaType,
        themeBg: input.themeBg,
        privacy: input.privacy,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
        reactions: 0,
      };
      setState((prev) => ({...prev, stories: [story, ...prev.stories]}));
      showToast('Story shared (expires in 24 hours).', 'success');
    },
    [showToast, state.profile]
  );

  const reactToStory = useCallback((storyId: string) => {
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) =>
        s.id !== storyId
          ? s
          : {
              ...s,
              reactedByMe: !s.reactedByMe,
              reactions: s.reactedByMe ? Math.max(0, s.reactions - 1) : s.reactions + 1,
            }
      ),
    }));
  }, []);

  const createShort = useCallback<AdventlyContextValue['createShort']>(
    (input) => {
      const short: ShortItem = {
        id: `short-${Date.now()}`,
        creatorId: state.profile.id,
        creatorName: state.profile.displayName,
        creatorHandle: state.profile.handle,
        title: input.title,
        description: input.description,
        category: input.category,
        posterUrl: input.posterUrl,
        videoUrl: input.videoUrl,
        durationSec: 45,
        likes: 0,
        comments: [],
        offlinePermitted: input.offlinePermitted,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({...prev, shorts: [short, ...prev.shorts]}));
      showToast('Short added to your feed.', 'success');
    },
    [showToast, state.profile]
  );

  const toggleShortLike = useCallback((shortId: string) => {
    setState((prev) => ({
      ...prev,
      shorts: prev.shorts.map((s) =>
        s.id !== shortId
          ? s
          : {...s, likedByMe: !s.likedByMe, likes: s.likedByMe ? Math.max(0, s.likes - 1) : s.likes + 1}
      ),
    }));
  }, []);

  const addShortComment = useCallback((shortId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      shorts: prev.shorts.map((s) =>
        s.id !== shortId
          ? s
          : {
              ...s,
              comments: [
                ...s.comments,
                {
                  id: `sc-${Date.now()}`,
                  authorId: prev.profile.id,
                  authorName: prev.profile.displayName,
                  authorHandle: prev.profile.handle,
                  body: trimmed,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
      ),
    }));
  }, []);

  const toggleShortOffline = useCallback(
    (shortId: string) => {
      setState((prev) => ({
        ...prev,
        shorts: prev.shorts.map((s) => {
          if (s.id !== shortId) return s;
          if (!s.offlinePermitted) {
            showToast('Creator has not permitted offline download for this video.', 'warning');
            return s;
          }
          showToast(s.savedOffline ? 'Removed from offline library.' : 'Saved metadata for offline viewing.', 'success');
          return {...s, savedOffline: !s.savedOffline};
        }),
      }));
    },
    [showToast]
  );

  const recordShortWatch = useCallback((shortId: string) => {
    setState((prev) => {
      const next = [shortId, ...prev.watchHistoryIds.filter((x) => x !== shortId)].slice(0, 20);
      return {...prev, watchHistoryIds: next};
    });
  }, []);

  const completeDevotional = useCallback(
    (devotionalId: string) => {
      const today = new Date().toISOString().slice(0, 10);
      setState((prev) => {
        if (prev.completedDevotionalIds.includes(devotionalId)) return prev;
        const streakDays = prev.profile.lastDevotionalDate === today ? prev.profile.streakDays : prev.profile.streakDays + 1;
        return {
          ...prev,
          completedDevotionalIds: [...prev.completedDevotionalIds, devotionalId],
          profile: {...prev.profile, streakDays, lastDevotionalDate: today},
        };
      });
      showToast('Devotional marked complete — streak updated.', 'success');
    },
    [showToast]
  );

  const addStudyNote = useCallback(
    (scriptureRef: string, title: string, content: string) => {
      const note: StudyNote = {
        id: `note-${Date.now()}`,
        scriptureRef: scriptureRef.trim() || 'General',
        title: title.trim() || 'Study Reflection',
        content: content.trim(),
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => {
        if (prev.profile.isAuthenticated) {
          void createStudyNoteInSupabase(prev.profile.id, note.scriptureRef, note.title, note.content);
        }
        return {...prev, studyNotes: [note, ...prev.studyNotes]};
      });
      showToast('Study note saved.', 'success');
    },
    [showToast]
  );

  const deleteStudyNote = useCallback((noteId: string) => {
    setState((prev) => ({...prev, studyNotes: prev.studyNotes.filter((n) => n.id !== noteId)}));
  }, []);

  const toggleLessonComplete = useCallback((lessonId: string) => {
    setState((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((x) => x !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  }, []);

  const saveQuizScore = useCallback(
    (courseId: string, score: number, total: number) => {
      setState((prev) => ({
        ...prev,
        quizScores: {...prev.quizScores, [courseId]: {score, total}},
      }));
      showToast(`Quiz recorded: ${score} / ${total}`, 'success');
    },
    [showToast]
  );

  const sendMessage = useCallback((conversationId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id !== conversationId
          ? c
          : {
              ...c,
              messages: [
                ...c.messages,
                {
                  id: `msg-${Date.now()}`,
                  senderId: prev.profile.id,
                  senderName: prev.profile.displayName,
                  body: trimmed,
                  createdAt: new Date().toISOString(),
                },
              ],
            }
      ),
    }));
  }, []);

  const createConversation = useCallback(
    (title: string, isGroup: boolean) => {
      const id = `conv-${Date.now()}`;
      const conv: Conversation = {
        id,
        title: title.trim() || (isGroup ? 'New Fellowship Group' : 'Direct Message'),
        isGroup,
        status: 'accepted',
        membersCount: isGroup ? 2 : 2,
        messages: [],
      };
      setState((prev) => ({...prev, conversations: [conv, ...prev.conversations]}));
      showToast('Conversation created.', 'success');
      return id;
    },
    [showToast]
  );

  const acceptMessageRequest = useCallback(
    (conversationId: string) => {
      setState((prev) => ({
        ...prev,
        conversations: prev.conversations.map((c) => (c.id === conversationId ? {...c, status: 'accepted'} : c)),
      }));
      showToast('Message request accepted.', 'success');
    },
    [showToast]
  );

  const declineMessageRequest = useCallback((conversationId: string) => {
    setState((prev) => ({
      ...prev,
      conversations: prev.conversations.filter((c) => c.id !== conversationId),
    }));
  }, []);

  const toggleJoinCommunity = useCallback((communityId: string) => {
    setState((prev) => ({
      ...prev,
      communities: prev.communities.map((c) =>
        c.id !== communityId
          ? c
          : {...c, joined: !c.joined, memberCount: c.joined ? Math.max(0, c.memberCount - 1) : c.memberCount + 1}
      ),
    }));
  }, []);

  const addCommunityDiscussion = useCallback(
    (communityId: string, title: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      setState((prev) => ({
        ...prev,
        communities: prev.communities.map((c) =>
          c.id !== communityId
            ? c
            : {
                ...c,
                discussions: [
                  {
                    id: `disc-${Date.now()}`,
                    author: prev.profile.displayName,
                    title: trimmed,
                    replies: 0,
                    createdAt: new Date().toISOString().slice(0, 10),
                  },
                  ...c.discussions,
                ],
              }
        ),
      }));
      showToast('Discussion posted.', 'success');
    },
    [showToast]
  );

  const createCommunity = useCallback(
    (name: string, category: string, region: string, visibility: 'public' | 'private', description: string) => {
      const comm: Community = {
        id: `comm-${Date.now()}`,
        name: name.trim(),
        category,
        region,
        visibility,
        description: description.trim(),
        adminName: state.profile.displayName,
        memberCount: 1,
        joined: true,
        discussions: [],
      };
      setState((prev) => ({...prev, communities: [comm, ...prev.communities]}));
      showToast('Community created.', 'success');
    },
    [showToast, state.profile.displayName]
  );

  const toggleEventRegistration = useCallback(
    (eventId: string) => {
      setState((prev) => ({
        ...prev,
        events: prev.events.map((e) =>
          e.id !== eventId ? e : {...e, registered: !e.registered, reminder: !e.registered ? true : false}
        ),
      }));
      showToast('Event registration updated.', 'success');
    },
    [showToast]
  );

  const toggleEventReminder = useCallback((eventId: string) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) => (e.id !== eventId ? e : {...e, reminder: !e.reminder})),
    }));
  }, []);

  const submitVolunteerSignup = useCallback(
    (projectId: string, projectTitle: string, skills: string, availability: string) => {
      const entry: VolunteerSignup = {
        id: `vol-${Date.now()}`,
        projectId,
        projectTitle,
        fullName: state.profile.displayName,
        skills,
        availability,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({...prev, volunteerSignups: [entry, ...prev.volunteerSignups]}));
      showToast('Volunteer application saved locally.', 'success');
    },
    [showToast, state.profile.displayName]
  );

  const toggleCustomPlaylist = useCallback(
    (trackId: string) => {
      setState((prev) => {
        const exists = prev.customPlaylistIds.includes(trackId);
        return {
          ...prev,
          customPlaylistIds: exists
            ? prev.customPlaylistIds.filter((x) => x !== trackId)
            : [...prev.customPlaylistIds, trackId],
        };
      });
    },
    []
  );

  const submitVerification = useCallback<AdventlyContextValue['submitVerification']>(
    (input) => {
      const req: VerificationRequest = {
        ...input,
        id: `ver-${Date.now()}`,
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => {
        if (prev.profile.isAuthenticated) {
          void submitVerificationToSupabase(prev.profile.id, input);
        }
        return {
          ...prev,
          verificationRequests: [req, ...prev.verificationRequests],
          profile: {...prev.profile, verificationStatus: 'pending'},
        };
      });
      showToast('Verification application submitted for review.', 'success');
    },
    [showToast]
  );

  const submitSupportCase = useCallback<AdventlyContextValue['submitSupportCase']>(
    (input) => {
      const item: SupportCase = {
        ...input,
        id: `CASE-${String(Date.now()).slice(-5)}`,
        status: 'open',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => {
        void submitSupportCaseToSupabase(prev.profile.isAuthenticated ? prev.profile.id : null, input);
        return {...prev, supportCases: [item, ...prev.supportCases]};
      });
      showToast(`Support case ${item.id} opened.`, 'success');
    },
    [showToast]
  );

  const submitCopyrightClaim = useCallback<AdventlyContextValue['submitCopyrightClaim']>(
    (input) => {
      const claim: CopyrightClaim = {
        ...input,
        id: `CR-${String(Date.now()).slice(-5)}`,
        status: 'submitted',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => {
        if (prev.profile.isAuthenticated) {
          void submitCopyrightClaimToSupabase(prev.profile.id, input);
        }
        return {...prev, copyrightClaims: [claim, ...prev.copyrightClaims]};
      });
      showToast(`Copyright filing ${claim.id} recorded.`, 'success');
    },
    [showToast]
  );

  const submitReport = useCallback<AdventlyContextValue['submitReport']>(
    (input) => {
      const rep: ContentReport = {
        ...input,
        id: `REP-${String(Date.now()).slice(-5)}`,
        status: 'open',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((prev) => ({...prev, reports: [rep, ...prev.reports]}));
      showToast('Report logged for moderation review.', 'success');
    },
    [showToast]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({...n, read: true})),
    }));
  }, []);

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const value: AdventlyContextValue = {
    activeTab,
    setActiveTab,
    activeSection,
    openSection,
    moreOpen,
    setMoreOpen,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    state,
    supabaseConnected,
    officialAccountId,
    officialFollowerCount,
    refreshOfficialAccountStats,
    toast,
    showToast,
    authModalOpen,
    authModalMode,
    openAuthModal,
    closeAuthModal,
    updateProfile,
    registerAccount,
    sendPhoneOtp,
    verifyPhoneOtp,
    signInAccount,
    requestPasswordReset,
    signInLocalOrSupabase,
    signOut,
    resetWorkspace,
    revokeSession,
    updateAppearance,
    resetAppearance,
    updateNotificationPrefs,
    updatePrivacyPrefs,
    createPost,
    deletePost,
    reactToPost,
    addComment,
    sharePost,
    toggleBookmark,
    toggleFollow,
    blockUser,
    unblockUser,
    createStory,
    reactToStory,
    createShort,
    toggleShortLike,
    addShortComment,
    toggleShortOffline,
    recordShortWatch,
    completeDevotional,
    addStudyNote,
    deleteStudyNote,
    toggleLessonComplete,
    saveQuizScore,
    sendMessage,
    createConversation,
    acceptMessageRequest,
    declineMessageRequest,
    toggleJoinCommunity,
    addCommunityDiscussion,
    createCommunity,
    toggleEventRegistration,
    toggleEventReminder,
    submitVolunteerSignup,
    currentTrack,
    isPlaying,
    playTrack,
    stopTrack,
    toggleCustomPlaylist,
    submitVerification,
    submitSupportCase,
    submitCopyrightClaim,
    submitReport,
    markAllNotificationsRead,
    unreadNotificationsCount,
  };

  return <AdventlyContext.Provider value={value}>{children}</AdventlyContext.Provider>;
};

export function useAdvently() {
  const ctx = useContext(AdventlyContext);
  if (!ctx) throw new Error('useAdvently must be used inside AdventlyProvider');
  return ctx;
}

export const MUSIC_LIBRARY = SEED_TRACKS;
