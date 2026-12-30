import {ArrowUpRight, Compass, Search} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {SEED_BIBLE_STUDIES, SEED_COURSES, SEED_TRACKS} from '../../data/seedData';
import type {SectionRoute} from '../../types/advently';

type SearchScope =
  | 'All'
  | 'People'
  | 'Posts'
  | 'Videos'
  | 'Communities'
  | 'Events'
  | 'Bible Studies'
  | 'Courses'
  | 'Music'
  | 'Mission'
  | 'News';

const SCOPES: SearchScope[] = [
  'All',
  'People',
  'Posts',
  'Videos',
  'Communities',
  'Events',
  'Bible Studies',
  'Courses',
  'Music',
  'Mission',
  'News',
];

interface ResultItem {
  id: string;
  scope: Exclude<SearchScope, 'All'>;
  title: string;
  subtitle: string;
  action: () => void;
}

interface HymnIndexEntry {
  n: number;
  t: string;
}

export const DiscoverView: React.FC = () => {
  const {state, searchQuery, setSearchQuery, openSection, setActiveTab, setMoreOpen, playTrack} = useAdvently();
  const [scope, setScope] = useState<SearchScope>('All');
  const [hymnIndex, setHymnIndex] = useState<HymnIndexEntry[]>([]);
  const hymnLoadedRef = useRef(false);

  useEffect(() => {
    const needsHymns = searchQuery.trim().length > 0 || scope === 'Music';
    if (!needsHymns || hymnLoadedRef.current) return;
    hymnLoadedRef.current = true;
    fetch('/hymnal/en.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.songs)) {
          setHymnIndex(data.songs.map((s: {n: number; t: string}) => ({n: s.n, t: s.t})));
        }
      })
      .catch(() => {
        hymnLoadedRef.current = false;
      });
  }, [searchQuery, scope]);

  const allItems = useMemo<ResultItem[]>(() => {
    const out: ResultItem[] = [];

    // People (derived from post authors + profile)
    const seenPeople = new Set<string>();
    state.posts.forEach((p) => {
      if (!seenPeople.has(p.authorHandle)) {
        seenPeople.add(p.authorHandle);
        out.push({
          id: `ppl-${p.authorHandle}`,
          scope: 'People',
          title: p.authorName,
          subtitle: `${p.authorHandle} · ${p.authorVerified ? 'Verified' : 'Member'}`,
          action: () => setActiveTab('home'),
        });
      }
    });

    state.posts.forEach((p) =>
      out.push({
        id: `post-${p.id}`,
        scope: 'Posts',
        title: p.title || p.body.slice(0, 60),
        subtitle: `${p.authorName} · ${p.category}`,
        action: () => setActiveTab('home'),
      })
    );

    state.shorts.forEach((s) =>
      out.push({
        id: `vid-${s.id}`,
        scope: 'Videos',
        title: s.title,
        subtitle: `${s.creatorName} · ${s.category}`,
        action: () => setActiveTab('shorts'),
      })
    );

    state.communities.forEach((c) =>
      out.push({
        id: `comm-${c.id}`,
        scope: 'Communities',
        title: c.name,
        subtitle: `${c.region} · ${c.memberCount} members`,
        action: () => openSection('communities'),
      })
    );

    state.events.forEach((e) =>
      out.push({
        id: `ev-${e.id}`,
        scope: 'Events',
        title: e.title,
        subtitle: `${e.type} · ${e.dateISO} · ${e.region}`,
        action: () => openSection('events'),
      })
    );

    SEED_BIBLE_STUDIES.forEach((b) =>
      out.push({
        id: `bs-${b.id}`,
        scope: 'Bible Studies',
        title: b.title,
        subtitle: `${b.series} · ${b.scriptureRef}`,
        action: () => openSection('bible-study'),
      })
    );

    SEED_COURSES.forEach((c) =>
      out.push({
        id: `course-${c.id}`,
        scope: 'Courses',
        title: c.title,
        subtitle: `${c.path} · ${c.level}`,
        action: () => openSection('learn'),
      })
    );

    SEED_TRACKS.forEach((t) =>
      out.push({
        id: `tr-${t.id}`,
        scope: 'Music',
        title: t.title,
        subtitle: `${t.artist} · ${t.category}`,
        action: () => {
          playTrack(t);
          openSection('music');
        },
      })
    );

    state.missions.forEach((m) =>
      out.push({
        id: `mis-${m.id}`,
        scope: 'Mission',
        title: m.title,
        subtitle: `${m.region} · ${m.status}`,
        action: () => openSection('mission'),
      })
    );

    state.alerts.forEach((a) =>
      out.push({
        id: `al-${a.id}`,
        scope: 'News',
        title: a.title,
        subtitle: `${a.sourceName} · ${a.publishedAt}`,
        action: () => openSection('global-alerts'),
      })
    );

    return out;
  }, [state, openSection, setActiveTab, playTrack]);

  const results = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const numericQ = q.replace('#', '');
    const isNumeric = /^\d+$/.test(numericQ);

    const base = allItems.filter((item) => {
      if (scope !== 'All' && item.scope !== scope) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q)
      );
    });

    if ((scope === 'All' || scope === 'Music') && q && hymnIndex.length > 0) {
      const hymnMatches: ResultItem[] = hymnIndex
        .filter(
          (h) =>
            (isNumeric && String(h.n).startsWith(numericQ)) ||
            h.t.toLowerCase().includes(q)
        )
        .slice(0, 12)
        .map((h) => ({
          id: `hymn-${h.n}`,
          scope: 'Music' as const,
          title: `#${h.n} — ${h.t}`,
          subtitle: 'Seventh-day Adventist Hymnal (1985)',
          action: () => openSection('music'),
        }));
      return [...base, ...hymnMatches];
    }

    return base;
  }, [allItems, scope, searchQuery, hymnIndex, openSection]);

  const quickDestinations: {label: string; desc: string; route: SectionRoute}[] = [
    {label: 'Daily With God', desc: 'Today’s devotional & reading plan', route: 'daily-with-god'},
    {label: 'Bible Study', desc: 'Lessons, scripture search & notes', route: 'bible-study'},
    {label: 'Global Alerts', desc: 'Regional & global official updates', route: 'global-alerts'},
    {label: 'ADVENTLY Mission', desc: 'Projects, stories & volunteer service', route: 'mission'},
    {label: 'ADVENTLY Learn', desc: 'Courses, paths & interactive quizzes', route: 'learn'},
    {label: 'SDA Hymnal & Music', desc: '695 SDAH hymns in 26 languages (English default)', route: 'music'},
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Discover</h1>
          <p className="text-sm adv-muted">Universal search across people, media, study, mission, and alerts</p>
        </div>
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className="min-h-[42px] px-4 rounded-xl border adv-border adv-surface text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <Compass className="h-4 w-4 adv-primary-text" />
          More Sections
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="h-5 w-5 adv-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search people, posts, videos, Bible studies, courses, music, mission…"
          className="w-full min-h-[50px] pl-12 pr-4 rounded-2xl adv-surface border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
        />
      </div>

      {/* Scopes */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {SCOPES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScope(s)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              scope === s ? 'adv-primary-bg' : 'adv-surface border adv-border hover:adv-surface-subtle'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Quick Destinations when query empty */}
      {!searchQuery.trim() && scope === 'All' && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickDestinations.map((d) => (
            <button
              key={d.route}
              type="button"
              onClick={() => openSection(d.route)}
              className="rounded-2xl border adv-border adv-surface hover:adv-surface-subtle p-4 text-left transition-colors flex items-start justify-between gap-2 cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm">{d.label}</div>
                <div className="text-xs adv-muted mt-1">{d.desc}</div>
              </div>
              <ArrowUpRight className="h-4 w-4 adv-muted shrink-0" />
            </button>
          ))}
        </section>
      )}

      {/* Results List */}
      <section className="space-y-2.5">
        <div className="text-xs adv-muted font-mono-data">
          {results.length} results
        </div>
        {results.length === 0 ? (
          <div className="rounded-2xl border adv-border adv-surface p-8 text-center text-sm adv-muted">
            No results found for “{searchQuery}”. Try clearing the filter or searching another keyword.
          </div>
        ) : (
          <div className="rounded-2xl border adv-border adv-surface divide-y adv-border overflow-hidden">
            {results.slice(0, 30).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.action}
                className="w-full p-4 flex items-center justify-between gap-3 text-left hover:adv-surface-subtle transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs adv-muted">{item.scope}</div>
                  <div className="text-sm font-semibold truncate mt-0.5">{item.title}</div>
                  <div className="text-xs adv-muted truncate">{item.subtitle}</div>
                </div>
                <ArrowUpRight className="h-4 w-4 adv-muted shrink-0" />
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
