import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Globe,
  Search,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {SDAH_SECTIONS} from '../../data/sdaSources';

interface HymnalLangMeta {
  code: string;
  label: string;
  book: string;
  count: number;
  sizeKB: number;
}

interface HymnVerse {
  t: 'v' | 'c';
  n: number;
  x: string;
}

interface HymnEntry {
  n: number;
  t: string;
  v: HymnVerse[];
}

interface HymnalData {
  code: string;
  label: string;
  book: string;
  count: number;
  songs: HymnEntry[];
}

const FAV_KEY = 'advently_hymnal_favorites_v1';
const LANG_KEY = 'advently_hymnal_lang_v1';

export const SdaHymnalPanel: React.FC = () => {
  const {showToast} = useAdvently();

  const [languages, setLanguages] = useState<HymnalLangMeta[]>([]);
  const [selectedLang, setSelectedLang] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LANG_KEY) || 'en';
    } catch {
      return 'en';
    }
  });
  const [hymnal, setHymnal] = useState<HymnalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [sectionId, setSectionId] = useState('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [readerScale, setReaderScale] = useState<'sm' | 'base' | 'lg' | 'xl'>('base');
  const readerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (selectedNumber !== null && typeof window !== 'undefined' && window.innerWidth < 1024) {
      readerRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }, [selectedNumber]);

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAV_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(FAV_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    fetch('/hymnal/manifest.json')
      .then((r) => r.json())
      .then((d) => setLanguages(Array.isArray(d.languages) ? d.languages : []))
      .catch(() => setError('Could not load hymnal language manifest.'));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setSelectedNumber(null);
    setVisibleLimit(60);

    try {
      window.localStorage.setItem(LANG_KEY, selectedLang);
    } catch {
      // ignore
    }

    fetch(`/hymnal/${encodeURIComponent(selectedLang)}.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: HymnalData) => {
        if (!active) return;
        setHymnal(data);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(`Failed to load ${selectedLang} hymnal. Check your connection and try again.`);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedLang]);

  const toggleFavorite = (lang: string, num: number) => {
    const key = `${lang}:${num}`;
    setFavorites((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const filteredSongs = useMemo(() => {
    if (!hymnal) return [];
    const q = query.trim().toLowerCase();
    const numericQuery = q.replace('#', '');
    const isNum = /^\d+$/.test(numericQuery);
    const sec = SDAH_SECTIONS.find((s) => s.id === sectionId);

    return hymnal.songs.filter((song) => {
      if (showFavoritesOnly && !favorites.includes(`${selectedLang}:${song.n}`)) {
        return false;
      }
      if (selectedLang === 'en' && sec && sec.id !== 'all') {
        if (song.n < sec.min || song.n > sec.max) return false;
      }
      if (!q) return true;
      if (isNum && String(song.n).startsWith(numericQuery)) return true;
      if (song.t.toLowerCase().includes(q)) return true;
      if (q.length >= 3 && song.v.some((vv) => vv.x.toLowerCase().includes(q))) return true;
      return false;
    });
  }, [hymnal, query, sectionId, showFavoritesOnly, favorites, selectedLang]);

  const selectedIndex = useMemo(() => {
    if (selectedNumber === null) return -1;
    return filteredSongs.findIndex((s) => s.n === selectedNumber);
  }, [filteredSongs, selectedNumber]);

  const currentSong = useMemo(() => {
    if (!hymnal || selectedNumber === null) return null;
    return hymnal.songs.find((s) => s.n === selectedNumber) || null;
  }, [hymnal, selectedNumber]);

  const copyLyrics = () => {
    if (!currentSong || !hymnal) return;
    const text = [
      `${hymnal.book} — #${currentSong.n}: ${currentSong.t}`,
      '',
      ...currentSong.v.map((vv) =>
        vv.t === 'c' ? `Chorus:\n${vv.x}` : `Verse ${vv.n || ''}:\n${vv.x}`.trim()
      ),
    ].join('\n\n');
    navigator.clipboard?.writeText(text).then(
      () => showToast('Hymn lyrics copied to clipboard.', 'success'),
      () => showToast('Could not copy lyrics.', 'warning')
    );
  };

  const scaleClass =
    readerScale === 'sm'
      ? 'text-sm leading-relaxed'
      : readerScale === 'lg'
        ? 'text-lg leading-relaxed'
        : readerScale === 'xl'
          ? 'text-xl leading-relaxed'
          : 'text-base leading-relaxed';

  return (
    <section className="space-y-4">
      {/* Header & Language Picker */}
      <div className="rounded-2xl border adv-border adv-surface p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium adv-primary-text">
              <BookOpen className="h-4 w-4" />
              <span>Official Seventh-day Adventist Hymnal · 26 Languages</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
              {hymnal ? hymnal.book : 'Seventh-day Adventist Hymnal (1985)'}
            </h2>
            <p className="text-xs adv-muted mt-0.5">
              {hymnal
                ? selectedLang === 'en'
                  ? `Showing 695 official SDAH hymns + ${Math.max(0, hymnal.count - 695)} supplemental songs (${hymnal.count} total)`
                  : `${hymnal.count} hymns in ${hymnal.label}`
                : 'Loading hymnal index…'}
            </p>
          </div>

          <label className="text-xs font-medium space-y-1 min-w-[220px]">
            <span className="adv-muted inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" /> Hymnal Language (English default)
            </span>
            <select
              value={selectedLang}
              onChange={(e) => {
                setSelectedLang(e.target.value);
                setSectionId('all');
                setQuery('');
              }}
              className="w-full min-h-[42px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
            >
              {languages.length === 0 ? (
                <option value="en">English — Seventh-day Adventist Hymnal (1985)</option>
              ) : (
                languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label} — {lang.book} ({lang.count})
                  </option>
                ))
              )}
            </select>
          </label>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(60);
              }}
              placeholder="Search by hymn number (e.g. 214), title, or lyrics…"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
            />
          </div>

          {selectedLang === 'en' && (
            <select
              value={sectionId}
              onChange={(e) => {
                setSectionId(e.target.value);
                setVisibleLimit(60);
              }}
              aria-label="Filter by SDAH section"
              className="min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
            >
              {SDAH_SECTIONS.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.label}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            className={`min-h-[44px] px-3.5 rounded-xl border text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer ${
              showFavoritesOnly ? 'adv-primary-bg border-transparent' : 'adv-border hover:adv-surface-subtle'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
            <span>Saved</span>
          </button>
        </div>

        <p className="text-[11px] adv-muted leading-relaxed">
          Multilingual datasets compiled from open church-presentation repositories (cached offline on demand after first open). Public-domain texts may be used freely; verify copyrighted contemporary hymns with your local conference/CCLI licence before public projection.
        </p>
      </div>

      {/* Body: List + Reader */}
      {loading ? (
        <div className="rounded-2xl border adv-border adv-surface p-8 text-center text-sm adv-muted">
          Loading hymnal…
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-500/40 adv-surface p-6 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Hymn Index List */}
          <div className={`lg:col-span-5 rounded-2xl border adv-border adv-surface overflow-hidden ${currentSong ? 'hidden lg:block' : 'block'}`}>
            <div className="px-4 py-2.5 border-b adv-border text-xs adv-muted font-mono-data flex items-center justify-between">
              <span>{filteredSongs.length} hymns found</span>
              {selectedLang !== 'en' && (
                <button
                  type="button"
                  onClick={() => setSelectedLang('en')}
                  className="adv-primary-text font-sans font-medium cursor-pointer"
                >
                  Back to English
                </button>
              )}
            </div>

            {filteredSongs.length === 0 ? (
              <p className="p-6 text-sm adv-muted text-center">No hymns match your filter.</p>
            ) : (
              <div className="max-h-[560px] overflow-y-auto divide-y adv-border">
                {filteredSongs.slice(0, visibleLimit).map((song) => {
                  const isActive = selectedNumber === song.n;
                  const isFav = favorites.includes(`${selectedLang}:${song.n}`);
                  return (
                    <button
                      key={`${selectedLang}-${song.n}`}
                      type="button"
                      onClick={() => setSelectedNumber(song.n)}
                      className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        isActive ? 'adv-primary-soft' : 'hover:adv-surface-subtle'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="font-mono-data text-xs font-bold adv-primary-text w-9 shrink-0 text-right">
                          {song.n}
                        </span>
                        <span className="text-sm font-medium truncate">{song.t}</span>
                      </span>
                      {isFav && <Bookmark className="h-3.5 w-3.5 adv-primary-text fill-current shrink-0" />}
                    </button>
                  );
                })}
                {filteredSongs.length > visibleLimit && (
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 100)}
                    className="w-full py-3.5 text-xs font-semibold adv-primary-text hover:adv-surface-subtle cursor-pointer"
                  >
                    Show more ({filteredSongs.length - visibleLimit} remaining)
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Hymn Reader */}
          <article
            ref={readerRef}
            className={`lg:col-span-7 rounded-2xl border adv-border adv-surface p-6 min-h-[340px] scroll-mt-20 ${currentSong ? 'block' : 'hidden lg:block'}`}
          >
            {!currentSong ? (
              <div className="h-full min-h-[280px] flex flex-col items-center justify-center text-center gap-2 adv-muted">
                <BookOpen className="h-8 w-8 opacity-40" />
                <p className="text-sm font-medium">Select any hymn to view full stanzas and chorus</p>
                <p className="text-xs">Try #1 “Praise to the Lord”, #100 “Great Is Thy Faithfulness”, or #214 “We Have This Hope”.</p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b adv-border">
                  <button
                    type="button"
                    onClick={() => setSelectedNumber(null)}
                    className="lg:hidden min-h-[38px] px-3 rounded-lg border adv-border text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" /> List
                  </button>
                  <div className="text-xs adv-muted font-mono-data">
                    {hymnal?.label} · #{currentSong.n}
                    {selectedLang === 'en' && currentSong.n > 695 ? ' · Supplemental' : ''}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const order: ('sm' | 'base' | 'lg' | 'xl')[] = ['sm', 'base', 'lg', 'xl'];
                        setReaderScale(order[(order.indexOf(readerScale) + 1) % order.length]);
                      }}
                      className="min-h-[36px] px-2.5 rounded-lg border adv-border text-xs font-semibold cursor-pointer"
                      aria-label="Cycle text size"
                    >
                      A±
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(selectedLang, currentSong.n)}
                      className={`min-h-[36px] min-w-[36px] rounded-lg border flex items-center justify-center cursor-pointer ${
                        favorites.includes(`${selectedLang}:${currentSong.n}`)
                          ? 'adv-primary-soft border-[var(--adv-primary)]'
                          : 'adv-border'
                      }`}
                      aria-label="Save hymn"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${favorites.includes(`${selectedLang}:${currentSong.n}`) ? 'fill-current' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={copyLyrics}
                      className="min-h-[36px] min-w-[36px] rounded-lg border adv-border flex items-center justify-center cursor-pointer"
                      aria-label="Copy hymn lyrics"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="font-mono-data text-sm font-bold adv-primary-text">
                    Hymn {currentSong.n}
                  </div>
                  <h3 className="font-display text-2xl font-bold mt-0.5 leading-snug">
                    {currentSong.t}
                  </h3>
                </div>

                <div className={`space-y-4 ${scaleClass}`}>
                  {currentSong.v.length === 0 ? (
                    <p className="text-sm adv-muted">No stanza text available for this entry.</p>
                  ) : (
                    currentSong.v.map((verse, idx) => (
                      <div
                        key={idx}
                        className={verse.t === 'c' ? 'rounded-xl adv-surface-subtle p-4 italic' : ''}
                      >
                        <div className="text-xs font-semibold adv-primary-text not-italic mb-1">
                          {verse.t === 'c' ? 'Chorus / Refrain' : `Verse ${verse.n || idx + 1}`}
                        </div>
                        <p className="whitespace-pre-line">{verse.x}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="pt-4 border-t adv-border flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={selectedIndex <= 0}
                      onClick={() => {
                        if (selectedIndex > 0) setSelectedNumber(filteredSongs[selectedIndex - 1].n);
                      }}
                      className="min-h-[40px] px-3 rounded-xl border adv-border text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </button>
                    <button
                      type="button"
                      disabled={selectedIndex < 0 || selectedIndex >= filteredSongs.length - 1}
                      onClick={() => {
                        if (selectedIndex >= 0 && selectedIndex < filteredSongs.length - 1) {
                          setSelectedNumber(filteredSongs[selectedIndex + 1].n);
                        }
                      }}
                      className="min-h-[40px] px-3 rounded-xl border adv-border text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {selectedLang === 'en' && currentSong.n <= 695 && (
                    <a
                      href={`https://hymnary.org/hymnal/SDAH1985/${currentSong.n}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-medium adv-primary-text hover:underline inline-flex items-center gap-1"
                    >
                      Composer & meter on Hymnary.org <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </article>
        </div>
      )}
    </section>
  );
};
