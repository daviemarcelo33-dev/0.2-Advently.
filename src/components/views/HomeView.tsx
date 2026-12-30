import {
  Bell,
  Bookmark,
  CheckCircle2,
  Flag,
  Heart,
  MessageSquare,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {SEED_DEVOTIONALS} from '../../data/seedData';
import {isOfficialAccountRef} from '../../lib/officialAccount';
import type {ContentCategory, PostItem, ReactionKind, StoryItem} from '../../types/advently';
import {SafeImage} from '../SafeImage';

const CATEGORIES: ContentCategory[] = [
  'All',
  'Faith',
  'Mission',
  'Youth',
  'Health',
  'Education',
  'Family',
  'News',
  'Entertainment',
];

const REACTIONS: {kind: ReactionKind; label: string}[] = [
  {kind: 'amen', label: 'Amen'},
  {kind: 'like', label: 'Like'},
  {kind: 'pray', label: 'Pray'},
  {kind: 'encourage', label: 'Encourage'},
];

export const HomeView: React.FC = () => {
  const {
    state,
    selectedCategory,
    setSelectedCategory,
    openSection,
    setActiveTab,
    reactToPost,
    addComment,
    sharePost,
    toggleBookmark,
    toggleFollow,
    deletePost,
    blockUser,
    submitReport,
    reactToStory,
    createStory,
    completeDevotional,
    toggleJoinCommunity,
    unreadNotificationsCount,
    markAllNotificationsRead,
    showToast,
    officialAccountId,
  } = useAdvently();

  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);
  const [showStoryComposer, setShowStoryComposer] = useState(false);
  const [storyCaption, setStoryCaption] = useState('');
  const [storyPrivacy, setStoryPrivacy] = useState<'public' | 'followers' | 'close_circle'>(
    state.privacyPrefs.defaultStoryPrivacy
  );
  const [storyBg, setStoryBg] = useState('#071b3d');
  const [storyMediaUrl, setStoryMediaUrl] = useState<string | undefined>();
  const [storyMediaType, setStoryMediaType] = useState<'text' | 'image' | 'video'>('text');
  const [showNotifications, setShowNotifications] = useState(false);
  const [menuPostId, setMenuPostId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuPostId(null);
        setActiveStory(null);
        setShowStoryComposer(false);
        setShowNotifications(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (menuPostId && menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuPostId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, [menuPostId]);

  const todayDevotional = SEED_DEVOTIONALS[0];
  const devCompleted = state.completedDevotionalIds.includes(todayDevotional.id);

  // Filter out expired stories and blocked authors
  const visibleStories = useMemo(() => {
    const now = Date.now();
    return state.stories.filter(
      (s) => new Date(s.expiresAt).getTime() > now && !state.profile.blockedUserIds.includes(s.authorId)
    );
  }, [state.stories, state.profile.blockedUserIds]);

  const visiblePosts = useMemo(() => {
    return state.posts.filter((p) => {
      if (state.profile.blockedUserIds.includes(p.authorId)) return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      return true;
    });
  }, [state.posts, state.profile.blockedUserIds, selectedCategory]);

  const trendingPosts = useMemo(() => state.posts.filter((p) => p.trending).slice(0, 3), [state.posts]);

  const relevantAlerts = useMemo(() => {
    return state.alerts
      .filter((a) => a.scope === 'global' || state.profile.region === 'Global' || a.region === state.profile.region)
      .slice(0, 2);
  }, [state.alerts, state.profile.region]);

  // Ordinary following recommendations — strictly excludes self and the hidden official account
  const recommendedAccounts = useMemo(() => {
    const seen = new Set<string>();
    const list: {id: string; name: string; handle: string; verified: boolean}[] = [];
    for (const p of state.posts) {
      if (p.authorId === state.profile.id) continue;
      if (isOfficialAccountRef(p.authorId, officialAccountId) || isOfficialAccountRef(p.authorHandle, officialAccountId)) {
        continue;
      }
      if (state.profile.blockedUserIds.includes(p.authorId)) continue;
      if (seen.has(p.authorId)) continue;
      seen.add(p.authorId);
      list.push({
        id: p.authorId,
        name: p.authorName,
        handle: p.authorHandle,
        verified: p.authorVerified,
      });
    }
    return list.slice(0, 4);
  }, [state.posts, state.profile.id, state.profile.blockedUserIds, officialAccountId]);

  const handleStoryFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isVideo = file.type.startsWith('video');
    if (!isVideo && file.size > 1.5 * 1024 * 1024) {
      showToast('Please choose an image under 1.5 MB so it saves reliably.', 'warning');
      e.target.value = '';
      return;
    }
    if (isVideo) {
      setStoryMediaUrl(URL.createObjectURL(file));
      setStoryMediaType('video');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setStoryMediaUrl(String(reader.result));
      setStoryMediaType('image');
    };
    reader.readAsDataURL(file);
  };

  const submitStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storyCaption.trim() && !storyMediaUrl) return;
    createStory({
      caption: storyCaption.trim() || 'Shared a moment',
      mediaUrl: storyMediaUrl,
      mediaType: storyMediaType,
      themeBg: storyBg,
      privacy: storyPrivacy,
    });
    setStoryCaption('');
    setStoryMediaUrl(undefined);
    setStoryMediaType('text');
    setShowStoryComposer(false);
  };

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  })();

  const cardPad =
    state.appearance.feedDensity === 'compact'
      ? 'p-4'
      : state.appearance.feedDensity === 'editorial'
        ? 'p-6 sm:p-7'
        : 'p-5';

  return (
    <div className="space-y-6">
      {/* Personalised Welcome & Quick Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {greeting}, {state.profile.displayName.split(' ')[0]}
          </h1>
          <p className="text-sm adv-muted mt-0.5">
            {state.profile.region}
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="font-mono-data">{state.profile.streakDays}</span>-day devotional streak
            {state.profile.homeChurch ? (
              <>
                <span className="mx-2" aria-hidden="true">·</span>
                {state.profile.homeChurch}
              </>
            ) : null}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(true);
              markAllNotificationsRead();
            }}
            className="relative min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border adv-border adv-surface hover:adv-surface-subtle transition-colors cursor-pointer"
            aria-label="Open notifications"
          >
            <Bell className="h-5 w-5" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 min-w-[16px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-semibold flex items-center justify-center">
                {unreadNotificationsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="min-h-[44px] px-3.5 rounded-xl border adv-border adv-surface hover:adv-surface-subtle text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <span className="h-7 w-7 rounded-full adv-primary-soft font-semibold text-xs flex items-center justify-center">
              {state.profile.displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="hidden sm:inline">Profile</span>
          </button>
        </div>
      </section>

      {/* Stories Strip */}
      <section aria-label="Stories">
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => setShowStoryComposer(true)}
            className="flex flex-col items-center gap-1.5 shrink-0 w-20 cursor-pointer group"
          >
            <span className="h-16 w-16 rounded-2xl border-2 border-dashed adv-border adv-surface flex items-center justify-center group-hover:border-[var(--adv-primary)] transition-colors">
              <Plus className="h-6 w-6 adv-primary-text" />
            </span>
            <span className="text-xs font-medium truncate w-full text-center">Add story</span>
          </button>

          {visibleStories.map((story) => (
            <button
              key={story.id}
              type="button"
              onClick={() => setActiveStory(story)}
              className="flex flex-col items-center gap-1.5 shrink-0 w-20 cursor-pointer group"
            >
              <span className="p-0.5 rounded-2xl bg-gradient-to-tr from-[#06b6d4] via-[#2563eb] to-[#7c3aed]">
                <span className="block h-15 w-15 rounded-[14px] overflow-hidden adv-surface p-0.5">
                  {story.mediaUrl ? (
                    <SafeImage
                      src={story.mediaUrl}
                      alt={story.authorName}
                      className="h-full w-full object-cover rounded-[12px]"
                    />
                  ) : (
                    <span
                      className="h-full w-full rounded-[12px] flex items-center justify-center text-white text-[11px] font-semibold px-1 text-center leading-tight"
                      style={{backgroundColor: story.themeBg}}
                    >
                      {story.caption.slice(0, 14)}
                    </span>
                  )}
                </span>
              </span>
              <span className="text-xs font-medium truncate w-full text-center">{story.authorName}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Main Responsive Grid: Feed + Right Rail on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Feed Column */}
        <div className="lg:col-span-8 space-y-6">
          {/* Daily Devotional Feature Card */}
          <article className="relative overflow-hidden rounded-2xl border adv-border adv-surface">
            <div className="grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-5 relative min-h-[180px]">
                <SafeImage
                  src={todayDevotional.imageUrl}
                  alt={todayDevotional.title}
                  className="h-full w-full object-cover"
                  fallbackLabel={todayDevotional.scriptureRef}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent sm:bg-gradient-to-r sm:from-transparent sm:to-black/20" />
                <div className="absolute bottom-3 left-3 text-white text-xs font-medium">
                  Daily With God · {todayDevotional.scriptureRef}
                </div>
              </div>
              <div className="sm:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs adv-muted">
                    <Sun className="h-4 w-4 adv-primary-text" />
                    <span>{todayDevotional.planName}</span>
                    <span aria-hidden="true">·</span>
                    <span>Day {todayDevotional.dayNumber}</span>
                  </div>
                  <h2 className="font-display text-xl font-bold mt-2 leading-snug">
                    {todayDevotional.title}
                  </h2>
                  <p className="text-sm adv-muted mt-2 leading-relaxed line-clamp-3">
                    “{todayDevotional.scriptureText}”
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openSection('daily-with-god')}
                    className="min-h-[44px] px-4 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
                  >
                    Read devotional
                  </button>
                  <button
                    type="button"
                    onClick={() => completeDevotional(todayDevotional.id)}
                    className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
                      devCompleted
                        ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'adv-border hover:adv-surface-subtle'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{devCompleted ? 'Completed today' : 'Mark complete'}</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Category Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Content categories">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'adv-primary-bg' : 'adv-surface border adv-border hover:adv-surface-subtle'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Content Feed */}
          <div className="space-y-4">
            {visiblePosts.length === 0 ? (
              <div className="rounded-2xl border adv-border adv-surface p-8 text-center">
                <p className="font-semibold">No posts in {selectedCategory} yet</p>
                <p className="text-sm adv-muted mt-1">Start a conversation by creating the first post in this category.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('create')}
                  className="mt-4 min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
                >
                  Create post
                </button>
              </div>
            ) : (
              visiblePosts.map((post: PostItem) => {
                const isSaved = state.bookmarkedIds.includes(post.id);
                const isFollowing = state.profile.followingIds.includes(post.authorId);
                const totalReactions = Object.values(post.reactions).reduce((a, b) => a + b, 0);
                const commentsOpen = openCommentsId === post.id;

                return (
                  <article key={post.id} className={`rounded-2xl border adv-border adv-surface ${cardPad} space-y-4`}>
                    {/* Author Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="h-10 w-10 rounded-full adv-primary-soft font-semibold text-sm flex items-center justify-center shrink-0">
                          {post.authorName.slice(0, 1)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-sm truncate">{post.authorName}</span>
                            {post.authorVerified && (
                              <ShieldCheck className="h-4 w-4 adv-primary-text shrink-0" aria-label="Verified account" />
                            )}
                          </div>
                          <div className="text-xs adv-muted truncate">
                            {post.authorHandle}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {post.category}
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            {post.createdAt.slice(0, 10)}
                            {post.isCurated ? ' · Curated' : ''}
                          </div>
                        </div>
                      </div>

                      <div
                        ref={menuPostId === post.id ? menuContainerRef : undefined}
                        className="flex items-center gap-1.5 shrink-0 relative"
                      >
                        {post.authorId !== state.profile.id &&
                          !isOfficialAccountRef(post.authorId, officialAccountId) &&
                          !isOfficialAccountRef(post.authorHandle, officialAccountId) && (
                          <button
                            type="button"
                            onClick={() => toggleFollow(post.authorId)}
                            className={`min-h-[36px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                              isFollowing ? 'adv-surface-subtle adv-muted' : 'adv-primary-soft'
                            }`}
                          >
                            {isFollowing ? 'Following' : 'Follow'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setMenuPostId(menuPostId === post.id ? null : post.id)}
                          aria-label="Post options"
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:adv-surface-subtle cursor-pointer"
                        >
                          <Flag className="h-4 w-4 adv-muted" />
                        </button>
                        {menuPostId === post.id && (
                          <div className="absolute right-0 top-10 z-20 w-44 rounded-xl adv-surface border adv-border shadow-lg p-1.5 space-y-1">
                            {post.authorId === state.profile.id && (
                              <button
                                type="button"
                                onClick={() => {
                                  deletePost(post.id);
                                  setMenuPostId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:adv-surface-subtle cursor-pointer text-left"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete post
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                submitReport({
                                  targetType: 'post',
                                  targetId: post.id,
                                  targetLabel: post.title || post.authorName,
                                  reason: 'Needs moderator review',
                                  details: 'Flagged from Home feed.',
                                });
                                setMenuPostId(null);
                              }}
                              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg hover:adv-surface-subtle cursor-pointer text-left"
                            >
                              <Flag className="h-3.5 w-3.5" />
                              Report post
                            </button>
                            {post.authorId !== state.profile.id && (
                              <button
                                type="button"
                                onClick={() => {
                                  blockUser(post.authorId, post.authorName);
                                  setMenuPostId(null);
                                }}
                                className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:adv-surface-subtle cursor-pointer text-left"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                Block author
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="space-y-2">
                      {post.title && <h3 className="font-display text-lg font-semibold leading-snug">{post.title}</h3>}
                      <p className="text-[15px] leading-relaxed whitespace-pre-line">{post.body}</p>
                      {post.scriptureRef && (
                        <p className="text-xs font-medium adv-primary-text">{post.scriptureRef}</p>
                      )}
                    </div>

                    {post.mediaUrl && (
                      <div className="rounded-xl overflow-hidden bg-slate-900">
                        {post.mediaType === 'video' ? (
                          <video src={post.mediaUrl} controls className="w-full max-h-[420px] object-contain" />
                        ) : (
                          <SafeImage
                            src={post.mediaUrl}
                            alt={post.title || 'Post image'}
                            className="w-full max-h-[420px] object-cover"
                            fallbackLabel={post.title || post.category}
                          />
                        )}
                      </div>
                    )}

                    {/* Reactions & Actions */}
                    <div className="pt-2 border-t adv-border space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {REACTIONS.map((r) => {
                            const selected = post.myReaction === r.kind;
                            return (
                              <button
                                key={r.kind}
                                type="button"
                                onClick={() => reactToPost(post.id, r.kind)}
                                className={`min-h-[38px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                  selected ? 'adv-primary-bg' : 'adv-surface-subtle hover:opacity-90'
                                }`}
                              >
                                {r.label} <span className="font-mono-data ml-1">{post.reactions[r.kind]}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setOpenCommentsId(commentsOpen ? null : post.id)}
                            className="min-h-[40px] px-2.5 rounded-lg hover:adv-surface-subtle inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                            aria-label="Toggle comments"
                          >
                            <MessageSquare className="h-4 w-4" />
                            <span className="font-mono-data">{post.comments.length}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => sharePost(post.id)}
                            className="min-h-[40px] px-2.5 rounded-lg hover:adv-surface-subtle inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                            aria-label="Share post"
                          >
                            <Share2 className="h-4 w-4" />
                            <span className="font-mono-data">{post.shares}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleBookmark(post.id)}
                            className={`min-h-[40px] min-w-[40px] rounded-lg inline-flex items-center justify-center cursor-pointer ${
                              isSaved ? 'adv-primary-soft' : 'hover:adv-surface-subtle'
                            }`}
                            aria-label={isSaved ? 'Remove bookmark' : 'Save bookmark'}
                          >
                            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                          </button>
                        </div>
                      </div>

                      <div className="text-xs adv-muted font-mono-data">
                        {totalReactions} total responses
                      </div>

                      {commentsOpen && (
                        <div className="space-y-3 pt-2 border-t adv-border">
                          {post.comments.length === 0 ? (
                            <p className="text-xs adv-muted">No comments yet. Share an encouraging thought.</p>
                          ) : (
                            <div className="space-y-2">
                              {post.comments.map((c) => (
                                <div key={c.id} className="rounded-xl adv-surface-subtle p-3 text-sm">
                                  <div className="text-xs font-semibold">
                                    {c.authorName} <span className="font-normal adv-muted">{c.authorHandle}</span>
                                  </div>
                                  <p className="mt-1">{c.body}</p>
                                </div>
                              ))}
                            </div>
                          )}
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              addComment(post.id, commentDraft);
                              setCommentDraft('');
                            }}
                            className="flex items-center gap-2"
                          >
                            <input
                              type="text"
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                              placeholder="Write a comment…"
                              className="flex-1 min-h-[42px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
                            />
                            <button
                              type="submit"
                              aria-label="Send comment"
                              className="min-h-[42px] min-w-[42px] rounded-xl adv-primary-bg flex items-center justify-center cursor-pointer"
                            >
                              <Send className="h-4 w-4" />
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Desktop Right Rail */}
        <aside className="lg:col-span-4 space-y-6">
          {/* Trending */}
          <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base flex items-center gap-2">
                <Sparkles className="h-4 w-4 adv-primary-text" />
                Trending Content
              </h2>
            </div>
            <div className="divide-y adv-border">
              {trendingPosts.map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setSelectedCategory(tp.category)}
                  className="w-full py-3 first:pt-1 last:pb-0 text-left hover:opacity-80 cursor-pointer"
                >
                  <div className="text-xs adv-muted">
                    {tp.category} · {tp.authorName}
                  </div>
                  <div className="text-sm font-semibold mt-0.5 line-clamp-2">{tp.title || tp.body}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Recommended Communities */}
          <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Recommended Communities</h2>
              <button
                type="button"
                onClick={() => openSection('communities')}
                className="text-xs font-medium adv-primary-text hover:underline cursor-pointer"
              >
                See all
              </button>
            </div>
            <div className="space-y-3">
              {state.communities.slice(0, 3).map((comm) => (
                <div key={comm.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{comm.name}</div>
                    <div className="text-xs adv-muted">
                      {comm.region} · <span className="font-mono-data">{comm.memberCount}</span> members
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleJoinCommunity(comm.id)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${
                      comm.joined ? 'adv-surface-subtle adv-muted' : 'adv-primary-bg'
                    }`}
                  >
                    {comm.joined ? 'Joined' : 'Join'}
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Who to follow (excludes official account) */}
          {recommendedAccounts.length > 0 && (
            <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
              <h2 className="font-display font-semibold text-base">Suggested Accounts</h2>
              <div className="space-y-3">
                {recommendedAccounts.map((acc) => {
                  const following = state.profile.followingIds.includes(acc.id);
                  return (
                    <div key={acc.id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate flex items-center gap-1">
                          {acc.name}
                          {acc.verified && <ShieldCheck className="h-3.5 w-3.5 adv-primary-text shrink-0" />}
                        </div>
                        <div className="text-xs adv-muted truncate">{acc.handle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleFollow(acc.id)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${
                          following ? 'adv-surface-subtle adv-muted' : 'adv-primary-soft'
                        }`}
                      >
                        {following ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Relevant Announcements */}
          <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Announcements</h2>
              <button
                type="button"
                onClick={() => openSection('global-alerts')}
                className="text-xs font-medium adv-primary-text hover:underline cursor-pointer"
              >
                Alerts
              </button>
            </div>
            <div className="space-y-3">
              {relevantAlerts.map((al) => (
                <div key={al.id} className="space-y-1">
                  <div className="text-xs adv-muted">
                    {al.scope === 'global' ? 'Global' : al.region} · {al.publishedAt}
                  </div>
                  <div className="text-sm font-semibold leading-snug">{al.title}</div>
                  <p className="text-xs adv-muted line-clamp-2">{al.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      {/* Story Viewer Modal */}
      {activeStory && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveStory(null);
          }}
        >
          <div
            className="relative w-full max-w-sm h-[78vh] max-h-[680px] rounded-3xl overflow-hidden flex flex-col justify-between p-5 text-white"
            style={{backgroundColor: activeStory.themeBg}}
          >
            {activeStory.mediaUrl && (
              activeStory.mediaType === 'video' ? (
                <video src={activeStory.mediaUrl} autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <SafeImage src={activeStory.mediaUrl} alt={activeStory.caption} className="absolute inset-0 h-full w-full object-cover" />
              )
            )}
            <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />

            <div className="relative z-10 flex items-center justify-between">
              <div>
                <div className="font-semibold text-sm">{activeStory.authorName}</div>
                <div className="text-xs text-white/80">
                  {activeStory.privacy} · Expires {activeStory.expiresAt.slice(11, 16)} UTC
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Close story"
                className="min-h-[44px] min-w-[44px] rounded-full bg-black/40 flex items-center justify-center cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative z-10 space-y-4">
              <p className="text-base font-medium leading-relaxed">{activeStory.caption}</p>
              <button
                type="button"
                onClick={() => {
                  reactToStory(activeStory.id);
                  setActiveStory((prev) =>
                    prev
                      ? {
                          ...prev,
                          reactedByMe: !prev.reactedByMe,
                          reactions: prev.reactedByMe ? Math.max(0, prev.reactions - 1) : prev.reactions + 1,
                        }
                      : null
                  );
                }}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md text-sm font-medium cursor-pointer"
              >
                <Heart className={`h-4 w-4 ${activeStory.reactedByMe ? 'fill-rose-400 text-rose-400' : ''}`} />
                <span className="font-mono-data">{activeStory.reactions}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Story Composer Modal */}
      {showStoryComposer && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowStoryComposer(false);
          }}
        >
          <form
            onSubmit={submitStory}
            className="w-full max-w-md rounded-2xl adv-surface border adv-border p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Create 24-Hour Story</h3>
              <button
                type="button"
                onClick={() => setShowStoryComposer(false)}
                aria-label="Close"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:adv-surface-subtle cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <textarea
              value={storyCaption}
              onChange={(e) => setStoryCaption(e.target.value)}
              rows={3}
              placeholder="Share a verse, reflection, or photo update…"
              className="w-full rounded-xl adv-surface-subtle border adv-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
            />

            <div className="flex flex-wrap items-center gap-2">
              {['#071b3d', '#14532d', '#7c2d12', '#4c1d95', '#0c4a6e'].map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setStoryBg(hex)}
                  aria-label={`Background ${hex}`}
                  className={`h-8 w-8 rounded-lg cursor-pointer ${storyBg === hex ? 'ring-2 ring-offset-2 ring-[var(--adv-primary)]' : ''}`}
                  style={{backgroundColor: hex}}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-medium space-y-1">
                <span>Privacy</span>
                <select
                  value={storyPrivacy}
                  onChange={(e) => setStoryPrivacy(e.target.value as 'public' | 'followers' | 'close_circle')}
                  className="w-full min-h-[42px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers</option>
                  <option value="close_circle">Close circle</option>
                </select>
              </label>

              <label className="text-xs font-medium space-y-1">
                <span>Photo / Video</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleStoryFile}
                  className="block w-full text-xs adv-muted pt-2"
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
            >
              Publish story
            </button>
          </form>
        </div>
      )}

      {/* Notifications Drawer */}
      {showNotifications && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex justify-end"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNotifications(false);
          }}
        >
          <div className="w-full max-w-sm h-full adv-surface border-l adv-border p-5 flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b adv-border">
              <h3 className="font-display font-bold text-lg">Notifications</h3>
              <button
                type="button"
                onClick={() => setShowNotifications(false)}
                className="min-h-[40px] min-w-[40px] rounded-lg hover:adv-surface-subtle flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y adv-border mt-2">
              {state.notifications.map((n) => (
                <div key={n.id} className="py-3.5 space-y-1">
                  <div className="text-xs adv-muted">{n.category}</div>
                  <div className="text-sm font-semibold">{n.title}</div>
                  <p className="text-xs adv-muted">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
