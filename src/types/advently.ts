export type PrimaryTab = 'home' | 'shorts' | 'create' | 'discover' | 'profile';

export type SectionRoute =
  | 'daily-with-god'
  | 'bible-study'
  | 'messages'
  | 'communities'
  | 'events'
  | 'global-alerts'
  | 'mission'
  | 'learn'
  | 'music'
  | 'calendar'
  | 'knowledge-library'
  | 'creator-revenue'
  | 'content-rights'
  | 'volunteers'
  | 'insights'
  | 'developer-centre'
  | 'platform-status'
  | 'support-desk'
  | 'release-management'
  | 'accessibility-check'
  | 'crisis-info'
  | 'appearance'
  | 'settings'
  | 'verification';

export type ContentCategory =
  | 'All'
  | 'Faith'
  | 'Mission'
  | 'Youth'
  | 'Health'
  | 'Education'
  | 'Family'
  | 'News'
  | 'Entertainment';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ThemePalette = 'ocean' | 'forest' | 'sunset' | 'royal' | 'midnight' | 'custom';
export type TextScale = 'compact' | 'normal' | 'large' | 'xl';
export type FeedDensity = 'compact' | 'comfortable' | 'editorial';
export type NavStyle = 'labeled' | 'minimal' | 'floating';

export interface AppearanceSettings {
  mode: ThemeMode;
  palette: ThemePalette;
  customPrimary: string;
  customAccent: string;
  textScale: TextScale;
  feedDensity: FeedDensity;
  navStyle: NavStyle;
  reducedMotion: boolean;
  highContrast: boolean;
}

export interface NotificationPrefs {
  devotionals: boolean;
  messages: boolean;
  communityUpdates: boolean;
  events: boolean;
  regionalAlerts: boolean;
  globalAlerts: boolean;
  missionUpdates: boolean;
  prayerRequests: boolean;
}

export interface PrivacyPrefs {
  privateProfile: boolean;
  showStreak: boolean;
  allowMessagesFrom: 'everyone' | 'following' | 'none';
  defaultStoryPrivacy: 'public' | 'followers' | 'close_circle';
  activityVisible: boolean;
  lowDataMode: boolean;
}

export interface UserProfile {
  id: string;
  handle: string;
  displayName: string;
  email: string;
  phoneNumber?: string;
  phoneChannel?: 'sms' | 'whatsapp';
  phoneVerified?: boolean;
  phoneVerifiedAt?: string | null;
  bio: string;
  region: string;
  homeChurch: string;
  avatarUrl?: string;
  role: 'member' | 'creator' | 'community_admin' | 'moderator' | 'admin';
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'expired' | 'rejected';
  verificationExpiresAt?: string | null;
  streakDays: number;
  lastDevotionalDate: string | null;
  followersCount: number;
  followingIds: string[];
  blockedUserIds: string[];
  onboardingComplete: boolean;
  isAuthenticated: boolean;
  isOfficial?: boolean;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  body: string;
  createdAt: string;
}

export type ReactionKind = 'amen' | 'like' | 'pray' | 'encourage';

export interface PostItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorVerified: boolean;
  category: Exclude<ContentCategory, 'All'>;
  title?: string;
  body: string;
  scriptureRef?: string;
  mediaUrl?: string;
  mediaType?: 'image' | 'video';
  createdAt: string;
  isCurated?: boolean;
  trending?: boolean;
  reactions: Record<ReactionKind, number>;
  myReaction?: ReactionKind | null;
  comments: PostComment[];
  shares: number;
}

export interface StoryItem {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  caption: string;
  mediaUrl?: string;
  mediaType: 'text' | 'image' | 'video';
  themeBg: string;
  privacy: 'public' | 'followers' | 'close_circle';
  createdAt: string;
  expiresAt: string;
  reactions: number;
  reactedByMe?: boolean;
  isCurated?: boolean;
}

export interface ShortItem {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  title: string;
  description: string;
  category: Exclude<ContentCategory, 'All'>;
  posterUrl: string;
  videoUrl?: string;
  durationSec: number;
  likes: number;
  likedByMe?: boolean;
  comments: PostComment[];
  offlinePermitted: boolean;
  savedOffline?: boolean;
  isCurated?: boolean;
  createdAt: string;
}

export interface DevotionalEntry {
  id: string;
  dayNumber: number;
  title: string;
  scriptureRef: string;
  scriptureText: string;
  reflection: string;
  prayerPrompt: string;
  planName: string;
  author: string;
  imageUrl?: string;
}

export interface StudyNote {
  id: string;
  scriptureRef: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface BibleStudyLesson {
  id: string;
  series: string;
  title: string;
  scriptureRef: string;
  durationMin: number;
  summary: string;
  keyQuestions: string[];
}

export interface ConversationMessage {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  handle?: string;
  isGroup: boolean;
  status: 'accepted' | 'request';
  membersCount: number;
  messages: ConversationMessage[];
}

export interface Community {
  id: string;
  name: string;
  category: string;
  region: string;
  visibility: 'public' | 'private';
  description: string;
  adminName: string;
  memberCount: number;
  joined?: boolean;
  discussions: {id: string; author: string; title: string; replies: number; createdAt: string}[];
}

export interface AdventlyEvent {
  id: string;
  title: string;
  type: 'Conference' | 'Week of Prayer' | 'Camp Meeting' | 'Church Programme' | 'Workshop';
  region: string;
  location: string;
  dateISO: string;
  timeLabel: string;
  organizer: string;
  description: string;
  isOnline: boolean;
  registered?: boolean;
  reminder?: boolean;
}

export interface AlertItem {
  id: string;
  scope: 'global' | 'regional';
  region: string;
  category: 'Announcement' | 'Official News' | 'Mission Update' | 'Prayer Request' | 'Emergency Guidance';
  title: string;
  summary: string;
  sourceName: string;
  sourceType: 'curated_reference' | 'official_feed' | 'community_notice';
  publishedAt: string;
  verified: boolean;
}

export interface MissionProject {
  id: string;
  title: string;
  region: string;
  organization: string;
  summary: string;
  status: 'Active' | 'Planning' | 'Completed';
  progressPct: number;
  volunteersNeeded: number;
  imageUrl?: string;
  impactNote: string;
  storyQuote: string;
  storyAuthor: string;
}

export interface VolunteerSignup {
  id: string;
  projectId: string;
  projectTitle: string;
  fullName: string;
  skills: string;
  availability: string;
  createdAt: string;
}

export interface CourseQuizQuestion {
  q: string;
  options: string[];
  answerIndex: number;
}

export interface CourseItem {
  id: string;
  path: string;
  title: string;
  instructor: string;
  level: 'Foundations' | 'Intermediate' | 'Leadership';
  lessons: {id: string; title: string; durationMin: number; summary: string}[];
  quiz: CourseQuizQuestion[];
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  category: 'Hymn' | 'Worship' | 'Choir' | 'Instrumental';
  durationSec: number;
  playlist: string;
  coverUrl?: string;
  baseFreq: number;
  notes: number[];
}

export interface KnowledgeArticle {
  id: string;
  topic: string;
  title: string;
  summary: string;
  body: string;
  updatedAt: string;
}

export interface VerificationRequest {
  id: string;
  applicantType: 'pastor_leader' | 'church_org' | 'creator' | 'missionary' | 'educator';
  organization: string;
  evidenceSummary: string;
  supportingUrl: string;
  status: 'pending' | 'under_review' | 'approved' | 'rejected';
  createdAt: string;
}

export interface SupportCase {
  id: string;
  category: string;
  subject: string;
  description: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
}

export interface CopyrightClaim {
  id: string;
  workTitle: string;
  targetRef: string;
  claimType: 'ownership' | 'licensing' | 'attribution' | 'takedown';
  statement: string;
  status: 'submitted';
  createdAt: string;
}

export interface ContentReport {
  id: string;
  targetType: 'post' | 'short' | 'user' | 'comment' | 'community';
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string;
  status: 'open';
  createdAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  category: string;
  createdAt: string;
  read: boolean;
}

export interface ActiveSession {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}
