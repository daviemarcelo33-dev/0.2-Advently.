import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  Heart,
  History,
  MessageSquare,
  Send,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {IMG_SHORT_CLIFF} from '../../data/seedData';
import type {ContentCategory} from '../../types/advently';
import {SafeImage} from '../SafeImage';

const SHORT_CATS: Exclude<ContentCategory, 'All'>[] = [
  'Faith',
  'Youth',
  'Mission',
  'Entertainment',
  'Health',
  'Education',
  'Family',
  'News',
];

export const ShortsView: React.FC = () => {
  const {
    state,
    toggleShortLike,
    addShortComment,
    toggleShortOffline,
    toggleBookmark,
    recordShortWatch,
    createShort,
    showToast,
  } = useAdvently();

  const [catFilter, setCatFilter] = useState<'All' | Exclude<ContentCategory, 'All'>>('All');
  const [index, setIndex] = useState(0);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  const [upTitle, setUpTitle] = useState('');
  const [upDesc, setUpDesc] = useState('');
  const [upCat, setUpCat] = useState<Exclude<ContentCategory, 'All'>>('Faith');
  const [upVideoUrl, setUpVideoUrl] = useState<string | undefined>();
  const [upOffline, setUpOffline] = useState(true);
  const [failedVideoIds, setFailedVideoIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowComments(false);
        setShowHistory(false);
        setShowUpload(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(
    () => state.shorts.filter((s) => catFilter === 'All' || s.category === catFilter),
    [state.shorts, catFilter]
  );

  const current = filtered[Math.min(index, Math.max(0, filtered.length - 1))];

  const step = (delta: number) => {
    if (!filtered.length) return;
    const next = (index + delta + filtered.length) % filtered.length;
    setIndex(next);
    recordShortWatch(filtered[next].id);
  };

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUpVideoUrl(url);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!upTitle.trim()) return;
    createShort({
      title: upTitle.trim(),
      description: upDesc.trim(),
      category: upCat,
      posterUrl: IMG_SHORT_CLIFF,
      videoUrl: upVideoUrl,
      offlinePermitted: upOffline,
    });
    setUpTitle('');
    setUpDesc('');
    setUpVideoUrl(undefined);
    setShowUpload(false);
    setIndex(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">Shorts & Video</h1>
          <p className="text-sm adv-muted">Vertical faith reflections, music, and mission highlights</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistory(true)}
            className="min-h-[42px] px-3.5 rounded-xl border adv-border adv-surface text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <History className="h-4 w-4" />
            <span>History ({state.watchHistoryIds.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setShowUpload(true)}
            className="min-h-[42px] px-3.5 rounded-xl adv-primary-bg text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Upload</span>
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['All', ...SHORT_CATS] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCatFilter(cat);
              setIndex(0);
            }}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              catFilter === cat ? 'adv-primary-bg' : 'adv-surface border adv-border hover:adv-surface-subtle'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Vertical Player Container */}
      {current ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 lg:col-start-3">
            <div className="relative aspect-[9/15] max-h-[72vh] w-full rounded-3xl overflow-hidden bg-[#040d24] text-white shadow-xl">
              {current.videoUrl && !failedVideoIds[current.id] ? (
                <video
                  key={current.id}
                  src={current.videoUrl}
                  poster={current.posterUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  onError={() =>
                    setFailedVideoIds((prev) => ({...prev, [current.id]: true}))
                  }
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <SafeImage
                    src={current.posterUrl}
                    alt={current.title}
                    className="h-full w-full object-cover"
                    fallbackLabel={current.title}
                  />
                  {failedVideoIds[current.id] && (
                    <div className="absolute top-12 left-4 right-4 rounded-xl bg-black/70 backdrop-blur-sm px-3 py-2 text-[11px] text-white/90 text-center">
                      Local video preview expired after reload — re-upload to replay video.
                    </div>
                  )}
                </>
              )}
              <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/85 via-black/10 to-black/35" />

              <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-medium">
                <span>{current.category} · {current.durationSec}s</span>
                <span className="font-mono-data">{index + 1} / {filtered.length}</span>
              </div>

              {/* Overlay info + side action rail */}
              <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="text-sm font-semibold">
                    {current.creatorName} <span className="font-normal text-white/75">{current.creatorHandle}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold leading-snug">{current.title}</h2>
                  <p className="text-xs text-white/85 line-clamp-3">{current.description}</p>
                </div>

                <div className="flex flex-col items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleShortLike(current.id)}
                    className="flex flex-col items-center gap-1 cursor-pointer"
                    aria-label="Like video"
                  >
                    <span className="h-11 w-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                      <Heart className={`h-5 w-5 ${current.likedByMe ? 'fill-rose-400 text-rose-400' : ''}`} />
                    </span>
                    <span className="text-xs font-mono-data">{current.likes}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowComments(true)}
                    className="flex flex-col items-center gap-1 cursor-pointer"
                    aria-label="Open comments"
                  >
                    <span className="h-11 w-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center">
                      <MessageSquare className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-mono-data">{current.comments.length}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBookmark(current.id)}
                    className="h-11 w-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer"
                    aria-label="Bookmark short"
                  >
                    <Bookmark className={`h-5 w-5 ${state.bookmarkedIds.includes(current.id) ? 'fill-white' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleShortOffline(current.id)}
                    className="h-11 w-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer"
                    aria-label="Save for offline viewing"
                  >
                    <Download className={`h-5 w-5 ${current.savedOffline ? 'text-emerald-300' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${window.location.origin}/?short=${current.id}`).catch(() => {});
                      showToast('Short link copied.', 'success');
                    }}
                    className="h-11 w-11 rounded-full bg-black/45 backdrop-blur-md flex items-center justify-center cursor-pointer"
                    aria-label="Share short"
                  >
                    <Share2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Desktop Controls & Queue */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                className="flex-1 min-h-[44px] rounded-xl border adv-border adv-surface font-medium text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ChevronUp className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                className="flex-1 min-h-[44px] rounded-xl adv-primary-bg font-medium text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ChevronDown className="h-4 w-4" /> Next
              </button>
            </div>

            <div className="rounded-2xl border adv-border adv-surface p-4 space-y-2">
              <h3 className="text-sm font-semibold">Up Next</h3>
              <div className="divide-y adv-border">
                {filtered.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setIndex(idx);
                      recordShortWatch(s.id);
                    }}
                    className={`w-full py-2.5 flex items-center gap-3 text-left cursor-pointer ${idx === index ? 'adv-primary-text' : ''}`}
                  >
                    <SafeImage src={s.posterUrl} alt={s.title} className="h-12 w-10 rounded-lg object-cover shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{s.title}</div>
                      <div className="text-xs adv-muted">
                        {s.creatorName} · {s.offlinePermitted ? 'Offline allowed' : 'Streaming only'}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border adv-border adv-surface p-8 text-center">
          <p className="text-sm adv-muted">No videos in this category yet.</p>
        </div>
      )}

      {/* Comments Modal */}
      {showComments && current && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowComments(false);
          }}
        >
          <div className="w-full max-w-md max-h-[75vh] flex flex-col rounded-t-3xl sm:rounded-2xl adv-surface border adv-border p-5">
            <div className="flex items-center justify-between pb-3 border-b adv-border">
              <h3 className="font-display font-semibold">Comments ({current.comments.length})</h3>
              <button type="button" onClick={() => setShowComments(false)} className="min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2">
              {current.comments.length === 0 ? (
                <p className="text-sm adv-muted text-center py-6">Be the first to respond.</p>
              ) : (
                current.comments.map((c) => (
                  <div key={c.id} className="rounded-xl adv-surface-subtle p-3 text-sm">
                    <div className="text-xs font-semibold">{c.authorName}</div>
                    <p className="mt-0.5">{c.body}</p>
                  </div>
                ))
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addShortComment(current.id, commentText);
                setCommentText('');
              }}
              className="flex gap-2 pt-3 border-t adv-border"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                className="flex-1 min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
              />
              <button type="submit" className="min-h-[44px] min-w-[44px] rounded-xl adv-primary-bg flex items-center justify-center cursor-pointer">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Watch History Modal */}
      {showHistory && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHistory(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl adv-surface border adv-border p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold">Watch History</h3>
              <button type="button" onClick={() => setShowHistory(false)} className="min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            {state.watchHistoryIds.length === 0 ? (
              <p className="text-sm adv-muted py-4">Videos you view will appear here.</p>
            ) : (
              <div className="divide-y adv-border max-h-72 overflow-y-auto">
                {state.watchHistoryIds.map((id) => {
                  const found = state.shorts.find((s) => s.id === id);
                  if (!found) return null;
                  return (
                    <div key={id} className="py-2.5 flex items-center gap-3">
                      <SafeImage src={found.posterUrl} alt={found.title} className="h-12 w-10 rounded-lg object-cover" />
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{found.title}</div>
                        <div className="text-xs adv-muted">{found.creatorName}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Upload Short Modal */}
      {showUpload && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowUpload(false);
          }}
        >
          <form onSubmit={handleUploadSubmit} className="w-full max-w-md rounded-2xl adv-surface border adv-border p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Upload Short Video</h3>
              <button type="button" onClick={() => setShowUpload(false)} className="min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={upTitle}
              onChange={(e) => setUpTitle(e.target.value)}
              placeholder="Video title"
              className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <textarea
              value={upDesc}
              onChange={(e) => setUpDesc(e.target.value)}
              rows={2}
              placeholder="Short description or Scripture reference"
              className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={upCat}
                onChange={(e) => setUpCat(e.target.value as Exclude<ContentCategory, 'All'>)}
                className="min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
              >
                {SHORT_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <label className="text-xs adv-muted flex flex-col justify-center">
                <span>Select video file</span>
                <input type="file" accept="video/*" onChange={handleVideoFile} className="text-xs mt-1" />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={upOffline} onChange={(e) => setUpOffline(e.target.checked)} />
              Permit offline saving by viewers
            </label>
            <button type="submit" className="w-full min-h-[44px] rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
              Publish short
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
