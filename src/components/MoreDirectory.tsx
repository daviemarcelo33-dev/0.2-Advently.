import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  ChevronRight,
  Code2,
  Coins,
  Compass,
  Eye,
  Globe,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Library,
  MessageCircle,
  Music,
  Palette,
  Rocket,
  Scale,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {useAdvently} from '../context/AdventlyContext';
import type {SectionRoute} from '../types/advently';

interface DirectoryItem {
  id: SectionRoute;
  label: string;
  desc: string;
  group: 'Faith & Community' | 'Learning & Media' | 'Creator & Platform' | 'Account & Support';
  icon: React.FC<{className?: string}>;
}

export const DIRECTORY_ITEMS: DirectoryItem[] = [
  {id: 'daily-with-god', label: 'Daily With God', desc: 'Devotionals, Scripture, prayer prompts & streaks', group: 'Faith & Community', icon: Sun},
  {id: 'bible-study', label: 'Bible Study', desc: 'Study lessons, reading plans, scripture search & notes', group: 'Faith & Community', icon: BookOpen},
  {id: 'messages', label: 'Messages', desc: 'Private chats, groups & message requests', group: 'Faith & Community', icon: MessageCircle},
  {id: 'communities', label: 'Communities', desc: 'Public, private, regional & youth fellowships', group: 'Faith & Community', icon: Users},
  {id: 'events', label: 'Events', desc: 'Conferences, weeks of prayer & camp meetings', group: 'Faith & Community', icon: Calendar},
  {id: 'global-alerts', label: 'Global Alerts', desc: 'Regional & global official news, mission & prayer alerts', group: 'Faith & Community', icon: Bell},
  {id: 'mission', label: 'ADVENTLY Mission', desc: 'Mission projects, stories & impact reports', group: 'Faith & Community', icon: Globe},
  {id: 'volunteers', label: 'Volunteer & Service', desc: 'Opportunity sign-ups, skills & service tracking', group: 'Faith & Community', icon: HeartHandshake},
  {id: 'crisis-info', label: 'Crisis & Emergency Info', desc: 'Safety guidance & verified response protocols', group: 'Faith & Community', icon: ShieldAlert},

  {id: 'learn', label: 'ADVENTLY Learn', desc: 'Courses, learning paths, lessons & quizzes', group: 'Learning & Media', icon: GraduationCap},
  {id: 'music', label: 'Music & SDA Hymnal', desc: 'All 695 SDAH hymns (26 languages, English default), playlists & previews', group: 'Learning & Media', icon: Music},
  {id: 'calendar', label: 'Event & Content Calendar', desc: 'Unified monthly schedule for events & devotionals', group: 'Learning & Media', icon: Calendar},
  {id: 'knowledge-library', label: 'Knowledge Library', desc: 'Searchable guides, policies & study handbooks', group: 'Learning & Media', icon: Library},

  {id: 'creator-revenue', label: 'Creator Revenue Centre', desc: 'Analytics, eligibility & records (no simulated payouts)', group: 'Creator & Platform', icon: Coins},
  {id: 'content-rights', label: 'Content Rights & Copyright', desc: 'Licensing guidance, ownership & takedown filings', group: 'Creator & Platform', icon: Scale},
  {id: 'insights', label: 'Data & Insights Centre', desc: 'Your real local engagement & reading summary', group: 'Creator & Platform', icon: BarChart3},
  {id: 'developer-centre', label: 'Developer & Integrations', desc: 'Supabase status, schema SQL & feed integration guide', group: 'Creator & Platform', icon: Code2},
  {id: 'platform-status', label: 'Public Platform Status', desc: 'Live runtime health & configuration readiness checks', group: 'Creator & Platform', icon: Activity},
  {id: 'release-management', label: 'Testing & Releases', desc: 'QA matrix, release checklist & readiness notes', group: 'Creator & Platform', icon: Rocket},
  {id: 'accessibility-check', label: 'Accessibility & Devices', desc: 'Viewport, contrast, motion & touch-target diagnostics', group: 'Creator & Platform', icon: Eye},

  {id: 'appearance', label: 'Appearance & Themes', desc: 'Light/dark, palettes, custom colours & text size', group: 'Account & Support', icon: Palette},
  {id: 'verification', label: 'Verification Centre', desc: 'Apply for documentary identity verification', group: 'Account & Support', icon: ShieldCheck},
  {id: 'settings', label: 'Settings & Security', desc: 'Account, privacy, notifications, sessions & deletion', group: 'Account & Support', icon: Settings},
  {id: 'support-desk', label: 'Customer Support Desk', desc: 'Open and track support cases locally', group: 'Account & Support', icon: HelpCircle},
];

const GROUPS: DirectoryItem['group'][] = [
  'Faith & Community',
  'Learning & Media',
  'Creator & Platform',
  'Account & Support',
];

export const MoreDirectory: React.FC = () => {
  const {moreOpen, setMoreOpen, openSection, activeSection} = useAdvently();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DIRECTORY_ITEMS;
    return DIRECTORY_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [moreOpen, setMoreOpen]);

  if (!moreOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="More Sections Directory"
      onClick={(e) => {
        if (e.target === e.currentTarget) setMoreOpen(false);
      }}
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col adv-surface border adv-border rounded-t-3xl md:rounded-2xl shadow-2xl overflow-hidden">
        <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mt-3 md:hidden" />
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b adv-border">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 adv-primary-text" />
            <div>
              <h2 className="font-display font-semibold text-lg leading-tight">More Sections</h2>
              <p className="text-xs adv-muted">Complete ADVENTLY ecosystem directory ({DIRECTORY_ITEMS.length} destinations)</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMoreOpen(false)}
            aria-label="Close directory"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:adv-surface-subtle cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-3 border-b adv-border">
          <div className="relative">
            <Search className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sections (e.g. Bible, Mission, Themes, Status)…"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl adv-surface-subtle border adv-border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--adv-primary)]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {filtered.length === 0 ? (
            <p className="text-sm adv-muted text-center py-8">No sections match “{query}”.</p>
          ) : (
            GROUPS.map((group) => {
              const items = filtered.filter((x) => x.group === group);
              if (items.length === 0) return null;
              return (
                <section key={group}>
                  <h3 className="text-xs font-semibold tracking-wide adv-muted mb-2.5 px-1">
                    {group}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openSection(item.id)}
                          className={`group flex items-center gap-3.5 p-3.5 rounded-xl border text-left transition-colors min-h-[60px] cursor-pointer ${
                            isActive
                              ? 'border-[var(--adv-primary)] adv-primary-soft'
                              : 'adv-border hover:adv-surface-subtle'
                          }`}
                        >
                          <span className="h-10 w-10 rounded-xl adv-surface-subtle flex items-center justify-center shrink-0">
                            <Icon className="h-5 w-5 adv-primary-text" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold truncate">{item.label}</span>
                            <span className="block text-xs adv-muted line-clamp-1 mt-0.5">{item.desc}</span>
                          </span>
                          <ChevronRight className="h-4 w-4 adv-muted shrink-0 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
