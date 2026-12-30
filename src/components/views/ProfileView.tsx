import {
  Bookmark,
  ChevronRight,
  Flame,
  HelpCircle,
  LogIn,
  LogOut,
  Palette,
  Settings,
  ShieldCheck,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {filterVisibleFollowingIds} from '../../lib/officialAccount';
import {PWAInstallButton} from '../PWAInstallButton';

export const ProfileView: React.FC = () => {
  const {
    state,
    openSection,
    updateProfile,
    signOut,
    openAuthModal,
    supabaseConnected,
    toggleFollow,
    officialAccountId,
    officialFollowerCount,
  } = useAdvently();
  const isOfficialProfile = Boolean(
    state.profile.isAuthenticated &&
      (state.profile.isOfficial || state.profile.id === officialAccountId)
  );
  const [editing, setEditing] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);
  const [name, setName] = useState(state.profile.displayName);
  const [bio, setBio] = useState(state.profile.bio);
  const [church, setChurch] = useState(state.profile.homeChurch);

  const visibleFollowingIds = useMemo(
    () => filterVisibleFollowingIds(state.profile.followingIds, officialAccountId),
    [state.profile.followingIds, officialAccountId]
  );

  const followingAccounts = useMemo(
    () =>
      visibleFollowingIds.map((id) => {
        const post = state.posts.find((p) => p.authorId === id);
        return {
          id,
          name: post?.authorName || id,
          handle: post?.authorHandle || '@member',
        };
      }),
    [visibleFollowingIds, state.posts]
  );

  useEffect(() => {
    if (!showFollowingModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowFollowingModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showFollowingModal]);

  const myPosts = state.posts.filter((p) => p.authorId === state.profile.id);
  const savedPosts = state.posts.filter((p) => state.bookmarkedIds.includes(p.id));

  const startEdit = () => {
    setName(state.profile.displayName);
    setBio(state.profile.bio);
    setChurch(state.profile.homeChurch);
    setEditing(true);
  };

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({displayName: name.trim() || state.profile.displayName, bio: bio.trim(), homeChurch: church.trim()});
    setEditing(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Guest Sign In / Register Callout */}
      {!state.profile.isAuthenticated && (
        <section className="rounded-2xl border border-[var(--adv-primary)]/40 adv-surface p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold">Sign in or create your account</h2>
            <p className="text-sm adv-muted mt-0.5">
              Personalise your profile, keep your region and devotional streak, and unlock full account controls.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openAuthModal('signin')}
              className="min-h-[42px] px-4 rounded-xl adv-primary-bg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <LogIn className="h-4 w-4" /> Sign In
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="min-h-[42px] px-4 rounded-xl border adv-border text-sm font-semibold inline-flex items-center gap-2 hover:adv-surface-subtle cursor-pointer"
            >
              <UserPlus className="h-4 w-4" /> Register
            </button>
          </div>
        </section>
      )}

      {/* Profile Hero */}
      <section className="rounded-2xl border adv-border adv-surface p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl adv-primary-soft flex items-center justify-center font-display text-2xl font-bold shrink-0">
              {state.profile.displayName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold">{state.profile.displayName}</h1>
                {(isOfficialProfile || state.profile.verificationStatus === 'verified') && (
                  <ShieldCheck className="h-5 w-5 adv-primary-text" aria-label="Permanently Verified Official Account" />
                )}
                {isOfficialProfile && (
                  <span className="text-[11px] font-semibold uppercase tracking-wide adv-primary-soft px-2 py-0.5 rounded-md">
                    Official · Permanently Verified
                  </span>
                )}
              </div>
              <p className="text-sm adv-muted">
                {state.profile.handle.startsWith('@') ? state.profile.handle : `@${state.profile.handle}`} · {state.profile.region}
                {state.profile.homeChurch ? ` · ${state.profile.homeChurch}` : ''}
              </p>
              <p className="text-xs adv-muted mt-1">
                Verification:{' '}
                {isOfficialProfile
                  ? 'verified (permanent · never expires)'
                  : state.profile.verificationStatus === 'verified' && state.profile.verificationExpiresAt
                    ? `verified · renews ${state.profile.verificationExpiresAt.slice(0, 10)}`
                    : state.profile.verificationStatus === 'expired'
                      ? 'expired — renewal required'
                      : state.profile.verificationStatus}{' '}
                · Storage: {supabaseConnected ? 'Supabase cloud' : 'Local device'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (editing ? setEditing(false) : startEdit())}
              className="min-h-[42px] px-4 rounded-xl border adv-border text-sm font-medium hover:adv-surface-subtle cursor-pointer"
            >
              {editing ? 'Cancel' : 'Edit profile'}
            </button>
            <PWAInstallButton compact />
            {state.profile.isAuthenticated && (
              <button
                type="button"
                onClick={signOut}
                className="min-h-[40px] px-3.5 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-rose-500/10 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </button>
            )}
          </div>
        </div>

        <p className="text-sm leading-relaxed">{state.profile.bio}</p>

        {editing && (
          <form onSubmit={saveEdit} className="pt-4 border-t adv-border space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display name"
                className="min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
              />
              <input
                type="text"
                value={church}
                onChange={(e) => setChurch(e.target.value)}
                placeholder="Home church / fellowship"
                className="min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
              />
            </div>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={2}
              placeholder="Short bio"
              className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <button type="submit" className="min-h-[42px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
              Save profile
            </button>
          </form>
        )}

        {/* Stats Row */}
        <div className={`grid grid-cols-2 ${isOfficialProfile ? 'sm:grid-cols-5' : 'sm:grid-cols-4'} gap-3 pt-4 border-t adv-border`}>
          <div>
            <div className="font-mono-data text-xl font-bold">{myPosts.length}</div>
            <div className="text-xs adv-muted">My posts</div>
          </div>
          {isOfficialProfile && (
            <div>
              <div className="font-mono-data text-xl font-bold adv-primary-text">{officialFollowerCount}</div>
              <div className="text-xs adv-muted">Followers</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setShowFollowingModal(true)}
            className="text-left rounded-xl hover:adv-surface-subtle -m-1.5 p-1.5 transition-colors cursor-pointer"
          >
            <div className="font-mono-data text-xl font-bold">{visibleFollowingIds.length}</div>
            <div className="text-xs adv-muted">Following</div>
          </button>
          <div>
            <div className="font-mono-data text-xl font-bold inline-flex items-center gap-1">
              <Flame className="h-4 w-4 text-amber-500" />
              {state.profile.streakDays}
            </div>
            <div className="text-xs adv-muted">Day streak</div>
          </div>
          <div>
            <div className="font-mono-data text-xl font-bold">{state.bookmarkedIds.length}</div>
            <div className="text-xs adv-muted">Bookmarks</div>
          </div>
        </div>
      </section>

      {/* Quick Control Rows */}
      <section className="rounded-2xl border adv-border adv-surface divide-y adv-border overflow-hidden">
        {[
          {label: 'Appearance & Themes', desc: `${state.appearance.mode} · ${state.appearance.palette} palette`, icon: Palette, route: 'appearance' as const},
          {label: 'Verification Centre', desc: `Status: ${state.profile.verificationStatus}`, icon: UserCheck, route: 'verification' as const},
          {label: 'Settings & Security', desc: 'Account, privacy, notifications & sessions', icon: Settings, route: 'settings' as const},
          {label: 'Creator Revenue & Rights', desc: 'Eligibility, copyright claims & insights', icon: ShieldCheck, route: 'creator-revenue' as const},
          {label: 'Customer Support Desk', desc: `${state.supportCases.length} recorded cases`, icon: HelpCircle, route: 'support-desk' as const},
        ].map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.route}
              type="button"
              onClick={() => openSection(row.route)}
              className="w-full px-5 py-4 flex items-center justify-between gap-4 hover:adv-surface-subtle transition-colors text-left cursor-pointer min-h-[60px]"
            >
              <span className="flex items-center gap-3.5 min-w-0">
                <Icon className="h-5 w-5 adv-primary-text shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{row.label}</span>
                  <span className="block text-xs adv-muted truncate">{row.desc}</span>
                </span>
              </span>
              <ChevronRight className="h-4 w-4 adv-muted shrink-0" />
            </button>
          );
        })}
      </section>

      {/* Saved Bookmarks */}
      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
        <h2 className="font-display font-semibold text-base flex items-center gap-2">
          <Bookmark className="h-4 w-4 adv-primary-text" />
          Saved Bookmarks ({savedPosts.length})
        </h2>
        {savedPosts.length === 0 ? (
          <p className="text-sm adv-muted">Bookmark posts from the Home feed to revisit them here.</p>
        ) : (
          <div className="divide-y adv-border">
            {savedPosts.map((p) => (
              <div key={p.id} className="py-3">
                <div className="text-xs adv-muted">{p.authorName} · {p.category}</div>
                <div className="text-sm font-semibold">{p.title || p.body.slice(0, 80)}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {state.profile.isAuthenticated && (
        <button
          type="button"
          onClick={signOut}
          className="w-full min-h-[44px] rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-rose-500/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Log out of ADVENTLY
        </button>
      )}

      {/* Visible Following List Modal (official account is intentionally excluded) */}
      {showFollowingModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Following list"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowFollowingModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl adv-surface border adv-border shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b adv-border">
              <h2 className="font-display font-bold text-base">
                Following ({visibleFollowingIds.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowFollowingModal(false)}
                aria-label="Close"
                className="min-h-[36px] min-w-[36px] rounded-lg hover:adv-surface-subtle flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto divide-y adv-border px-5 py-2">
              {followingAccounts.length === 0 ? (
                <p className="text-sm adv-muted py-6 text-center">
                  You are not following anyone yet. Follow members from the Home feed to see them here.
                </p>
              ) : (
                followingAccounts.map((acc) => (
                  <div key={acc.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{acc.name}</div>
                      <div className="text-xs adv-muted truncate">{acc.handle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFollow(acc.id)}
                      className="min-h-[36px] px-3 rounded-lg border adv-border text-xs font-medium hover:adv-surface-subtle shrink-0 cursor-pointer"
                    >
                      Unfollow
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
