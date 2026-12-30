import {FileText, Film, ImagePlus, Sparkles} from 'lucide-react';
import React, {useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {IMG_DEVOTIONAL} from '../../data/seedData';
import type {ContentCategory} from '../../types/advently';

const POST_CATS: Exclude<ContentCategory, 'All'>[] = [
  'Faith',
  'Mission',
  'Youth',
  'Health',
  'Education',
  'Family',
  'News',
  'Entertainment',
];

export const CreateView: React.FC = () => {
  const {createPost, createStory, createShort, setActiveTab, state, showToast} = useAdvently();
  const [mode, setMode] = useState<'post' | 'story' | 'short'>('post');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [scriptureRef, setScriptureRef] = useState('');
  const [category, setCategory] = useState<Exclude<ContentCategory, 'All'>>('Faith');
  const [privacy, setPrivacy] = useState<'public' | 'followers' | 'close_circle'>(
    state.privacyPrefs.defaultStoryPrivacy
  );
  const [mediaUrl, setMediaUrl] = useState<string | undefined>();
  const [mediaType, setMediaType] = useState<'image' | 'video' | undefined>();
  const [offlinePermitted, setOfflinePermitted] = useState(true);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith('video')) {
      setMediaUrl(URL.createObjectURL(file));
      setMediaType('video');
    } else {
      if (file.size > 1.5 * 1024 * 1024) {
        showToast('Please choose an image under 1.5 MB so it saves reliably.', 'warning');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setMediaUrl(String(reader.result));
        setMediaType('image');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() && !mediaUrl) return;

    if (mode === 'post') {
      createPost({
        title: title.trim() || undefined,
        body: body.trim(),
        category,
        scriptureRef: scriptureRef.trim() || undefined,
        mediaUrl,
        mediaType,
      });
      setActiveTab('home');
    } else if (mode === 'story') {
      createStory({
        caption: body.trim() || title.trim() || 'Shared a story',
        mediaUrl,
        mediaType: mediaType === 'video' ? 'video' : mediaUrl ? 'image' : 'text',
        themeBg: '#071b3d',
        privacy,
      });
      setActiveTab('home');
    } else {
      createShort({
        title: title.trim() || 'New Short Reflection',
        description: body.trim(),
        category,
        posterUrl: mediaType === 'image' && mediaUrl ? mediaUrl : IMG_DEVOTIONAL,
        videoUrl: mediaType === 'video' ? mediaUrl : undefined,
        offlinePermitted,
      });
      setActiveTab('shorts');
    }

    setTitle('');
    setBody('');
    setScriptureRef('');
    setMediaUrl(undefined);
    setMediaType(undefined);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Create</h1>
        <p className="text-sm adv-muted mt-0.5">
          Share encouragement, stories, testimonies, or short reflections with the community.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl adv-surface border adv-border">
        {[
          {id: 'post', label: 'Post', icon: FileText},
          {id: 'story', label: 'Story (24h)', icon: Sparkles},
          {id: 'short', label: 'Short Video', icon: Film},
        ].map((tab) => {
          const Icon = tab.icon;
          const active = mode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id as 'post' | 'story' | 'short')}
              className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                active ? 'adv-primary-bg' : 'hover:adv-surface-subtle'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border adv-border adv-surface p-5 sm:p-6 space-y-4">
        {(mode === 'post' || mode === 'short') && (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{mode === 'short' ? 'Video Title' : 'Title (optional)'}</span>
            <input
              type="text"
              required={mode === 'short'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={mode === 'short' ? 'e.g. 60 Seconds on Hope' : 'Give your post a clear headline'}
              className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
            />
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="text-sm font-medium">{mode === 'story' ? 'Story Caption' : 'Message'}</span>
          <textarea
            rows={5}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write something uplifting, informative, or prayerful…"
            className="w-full p-3.5 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
          />
        </label>

        {mode === 'post' && (
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">Scripture Reference (optional)</span>
            <input
              type="text"
              value={scriptureRef}
              onChange={(e) => setScriptureRef(e.target.value)}
              placeholder="e.g. Micah 6:8"
              className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
          </label>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {mode !== 'story' ? (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Exclude<ContentCategory, 'All'>)}
                className="w-full min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
              >
                {POST_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          ) : (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Story Privacy</span>
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value as 'public' | 'followers' | 'close_circle')}
                className="w-full min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
              >
                <option value="public">Public</option>
                <option value="followers">Followers only</option>
                <option value="close_circle">Close circle</option>
              </select>
            </label>
          )}

          <label className="block space-y-1.5">
            <span className="text-sm font-medium flex items-center gap-1.5">
              <ImagePlus className="h-4 w-4 adv-primary-text" />
              Attach Media
            </span>
            <input
              type="file"
              accept={mode === 'short' ? 'video/*,image/*' : 'image/*,video/*'}
              onChange={handleFile}
              className="block w-full text-xs adv-muted pt-2"
            />
          </label>
        </div>

        {mediaUrl && (
          <div className="rounded-xl overflow-hidden border adv-border bg-slate-900">
            {mediaType === 'video' ? (
              <video src={mediaUrl} controls className="w-full max-h-64 object-contain" />
            ) : (
              <img src={mediaUrl} alt="Upload preview" className="w-full max-h-64 object-cover" />
            )}
          </div>
        )}

        {mode === 'short' && (
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={offlinePermitted}
              onChange={(e) => setOfflinePermitted(e.target.checked)}
            />
            Allow viewers to save this short for offline viewing
          </label>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs adv-muted">
            Saved to your local workspace immediately. Connect Supabase for multi-device publishing.
          </p>
          <button
            type="submit"
            className="min-h-[46px] px-6 rounded-xl adv-primary-bg text-sm font-semibold cursor-pointer"
          >
            Publish {mode}
          </button>
        </div>
      </form>
    </div>
  );
};
