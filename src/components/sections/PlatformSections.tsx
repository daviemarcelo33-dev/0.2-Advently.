import {
  Activity,
  BarChart3,
  CheckCircle2,
  Code2,
  Coins,
  Eye,
  HelpCircle,
  Library,
  Rocket,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import React, {useEffect, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {SEED_DEVOTIONALS, SEED_KNOWLEDGE_ARTICLES} from '../../data/seedData';
import {testSupabaseConnection} from '../../lib/supabase';
import {VerifiedSourcesBar} from '../VerifiedSourcesBar';

/* -------- EVENT & CONTENT CALENDAR -------- */
export const CalendarSection: React.FC = () => {
  const {state} = useAdvently();
  const entries = [
    ...SEED_DEVOTIONALS.map((d, i) => ({
      id: `cal-dev-${d.id}`,
      date: `2027-01-0${i + 1}`,
      kind: 'Devotional',
      title: d.title,
      detail: d.scriptureRef,
    })),
    ...state.events.map((e) => ({
      id: `cal-ev-${e.id}`,
      date: e.dateISO,
      kind: e.type,
      title: e.title,
      detail: `${e.region} · ${e.registered ? 'Registered' : 'Open'}`,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Event & Content Calendar</h1>
        <p className="text-sm adv-muted">Chronological schedule across devotionals and registered events</p>
      </header>
      <div className="rounded-2xl border adv-border adv-surface divide-y adv-border overflow-hidden">
        {entries.map((item) => (
          <div key={item.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4">
              <span className="font-mono-data text-xs font-semibold adv-primary-text w-24 shrink-0">{item.date}</span>
              <div>
                <div className="text-sm font-semibold">{item.title}</div>
                <div className="text-xs adv-muted">{item.kind} · {item.detail}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------- KNOWLEDGE LIBRARY -------- */
export const KnowledgeLibrarySection: React.FC = () => {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState(SEED_KNOWLEDGE_ARTICLES[0].id);

  const list = SEED_KNOWLEDGE_ARTICLES.filter(
    (a) =>
      a.title.toLowerCase().includes(query.toLowerCase()) ||
      a.topic.toLowerCase().includes(query.toLowerCase()) ||
      a.body.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Library className="h-6 w-6 adv-primary-text" /> Knowledge Library
        </h1>
        <p className="text-sm adv-muted">Reference policies, setup handbooks, and platform guides</p>
      </header>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search knowledge articles…"
        className="w-full max-w-md min-h-[44px] px-4 rounded-xl adv-surface border adv-border text-sm"
      />
      <div className="space-y-3">
        {list.map((art) => {
          const open = openId === art.id;
          return (
            <article key={art.id} className="rounded-2xl border adv-border adv-surface p-5 space-y-2">
              <button type="button" onClick={() => setOpenId(open ? '' : art.id)} className="w-full text-left cursor-pointer">
                <div className="text-xs adv-muted">{art.topic} · Updated {art.updatedAt}</div>
                <h2 className="font-display text-lg font-bold mt-0.5">{art.title}</h2>
                <p className="text-sm adv-muted mt-1">{art.summary}</p>
              </button>
              {open && <p className="text-sm leading-relaxed pt-3 border-t adv-border">{art.body}</p>}
            </article>
          );
        })}
      </div>

      <VerifiedSourcesBar section="knowledge" heading="Official SDA Reference Libraries & Beliefs" />
    </div>
  );
};

/* -------- CREATOR REVENUE CENTRE -------- */
export const CreatorRevenueSection: React.FC = () => {
  const {state, openSection} = useAdvently();
  const myPosts = state.posts.filter((p) => p.authorId === state.profile.id);
  const myShorts = state.shorts.filter((s) => s.creatorId === state.profile.id);
  const totalResponses = myPosts.reduce(
    (sum, p) => sum + Object.values(p.reactions).reduce((a, b) => a + b, 0),
    0
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Coins className="h-6 w-6 adv-primary-text" /> Creator Revenue Centre
        </h1>
        <p className="text-sm adv-muted">
          No simulated payments or fictional balances. Connect a verified payment processor before enabling live payouts.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border adv-border adv-surface p-5">
          <div className="text-xs adv-muted">Your Published Posts</div>
          <div className="font-mono-data text-2xl font-bold mt-1">{myPosts.length}</div>
        </div>
        <div className="rounded-2xl border adv-border adv-surface p-5">
          <div className="text-xs adv-muted">Your Shorts</div>
          <div className="font-mono-data text-2xl font-bold mt-1">{myShorts.length}</div>
        </div>
        <div className="rounded-2xl border adv-border adv-surface p-5">
          <div className="text-xs adv-muted">Real Recorded Responses</div>
          <div className="font-mono-data text-2xl font-bold mt-1">{totalResponses}</div>
        </div>
      </div>

      <section className="rounded-2xl border adv-border adv-surface p-6 space-y-3">
        <h2 className="font-display text-lg font-bold">Payout Processor & Eligibility Status</h2>
        <div className="divide-y adv-border text-sm">
          <div className="py-3 flex justify-between">
            <span>Identity Verification</span>
            <span className="font-semibold capitalize">{state.profile.verificationStatus}</span>
          </div>
          <div className="py-3 flex justify-between">
            <span>Payment Processor</span>
            <span className="adv-muted">Not configured</span>
          </div>
          <div className="py-3 flex justify-between">
            <span>Recorded Payout Balance</span>
            <span className="font-mono-data">None (payouts disabled)</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => openSection('verification')}
            className="min-h-[42px] px-4 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
          >
            Apply for verification
          </button>
          <button
            type="button"
            onClick={() => openSection('content-rights')}
            className="min-h-[42px] px-4 rounded-xl border adv-border text-sm font-medium cursor-pointer"
          >
            Content Rights Centre
          </button>
        </div>
      </section>
    </div>
  );
};

/* -------- CONTENT RIGHTS & COPYRIGHT CENTRE -------- */
export const ContentRightsSection: React.FC = () => {
  const {state, submitCopyrightClaim} = useAdvently();
  const [workTitle, setWorkTitle] = useState('');
  const [targetRef, setTargetRef] = useState('');
  const [claimType, setClaimType] = useState<'ownership' | 'licensing' | 'attribution' | 'takedown'>('attribution');
  const [statement, setStatement] = useState('');

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Scale className="h-6 w-6 adv-primary-text" /> Content Rights & Copyright Centre
        </h1>
        <p className="text-sm adv-muted">Submit licensing, attribution, ownership, or takedown filings</p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitCopyrightClaim({workTitle, targetRef, claimType, statement});
          setWorkTitle('');
          setTargetRef('');
          setStatement('');
        }}
        className="rounded-2xl border adv-border adv-surface p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required value={workTitle} onChange={(e) => setWorkTitle(e.target.value)} placeholder="Title of original work" className="min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm" />
          <input required value={targetRef} onChange={(e) => setTargetRef(e.target.value)} placeholder="Content URL or post ID" className="min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm" />
        </div>
        <select value={claimType} onChange={(e) => setClaimType(e.target.value as 'ownership' | 'licensing' | 'attribution' | 'takedown')} className="w-full min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm">
          <option value="attribution">Attribution correction</option>
          <option value="licensing">Licensing inquiry</option>
          <option value="ownership">Ownership claim</option>
          <option value="takedown">Takedown request</option>
        </select>
        <textarea required rows={3} value={statement} onChange={(e) => setStatement(e.target.value)} placeholder="Good-faith statement and supporting details" className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm" />
        <button type="submit" className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
          Record filing
        </button>
      </form>

      {state.copyrightClaims.length > 0 && (
        <div className="rounded-2xl border adv-border adv-surface p-5 space-y-2">
          <h2 className="font-semibold text-base">Filed Records ({state.copyrightClaims.length})</h2>
          <div className="divide-y adv-border">
            {state.copyrightClaims.map((c) => (
              <div key={c.id} className="py-3 text-sm">
                <div className="font-mono-data text-xs adv-muted">{c.id} · {c.claimType} · {c.createdAt}</div>
                <div className="font-semibold">{c.workTitle}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------- DATA & INSIGHTS CENTRE -------- */
export const InsightsSection: React.FC = () => {
  const {state} = useAdvently();
  const rows = [
    {label: 'Total posts in feed', value: state.posts.length},
    {label: 'Shorts in library', value: state.shorts.length},
    {label: 'Watch history entries', value: state.watchHistoryIds.length},
    {label: 'Devotionals completed', value: state.completedDevotionalIds.length},
    {label: 'Lessons completed', value: state.completedLessonIds.length},
    {label: 'Bible study notes saved', value: state.studyNotes.length},
    {label: 'Communities joined', value: state.communities.filter((c) => c.joined).length},
    {label: 'Events registered', value: state.events.filter((e) => e.registered).length},
    {label: 'Volunteer sign-ups', value: state.volunteerSignups.length},
    {label: 'Bookmarks saved', value: state.bookmarkedIds.length},
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <BarChart3 className="h-6 w-6 adv-primary-text" /> Data & Insights Centre
        </h1>
        <p className="text-sm adv-muted">Computed directly from your real active workspace state — no synthetic metrics.</p>
      </header>
      <div className="rounded-2xl border adv-border adv-surface divide-y adv-border overflow-hidden">
        {rows.map((r) => (
          <div key={r.label} className="px-5 py-3.5 flex items-center justify-between text-sm">
            <span>{r.label}</span>
            <span className="font-mono-data font-bold">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------- DEVELOPER & INTEGRATION CENTRE -------- */
export const DeveloperCentreSection: React.FC = () => {
  const {officialFollowerCount, refreshOfficialAccountStats} = useAdvently();
  const [config, setConfig] = useState<Record<string, {configured: boolean; note?: string; schemaFile?: string}> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{connected: boolean; message: string} | null>(null);
  const [testing, setTesting] = useState(false);

  const loadConfig = () => {
    setError(null);
    fetch('/api/config-status')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => setConfig(d.integrations))
      .catch(() => setError('Could not reach /api/config-status'));
  };

  useEffect(() => {
    loadConfig();
    void refreshOfficialAccountStats();
  }, [refreshOfficialAccountStats]);

  const runTest = async () => {
    setTesting(true);
    setTestResult(await testSupabaseConnection());
    setTesting(false);
    loadConfig();
    void refreshOfficialAccountStats();
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Code2 className="h-6 w-6 adv-primary-text" /> Developer & Integration Centre
          </h1>
          <p className="text-sm adv-muted">Live environment readiness and Supabase schema integration details</p>
        </div>
        <button
          type="button"
          onClick={runTest}
          disabled={testing}
          className="min-h-[42px] px-4 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer disabled:opacity-60"
        >
          {testing ? 'Testing…' : 'Test Supabase Connection'}
        </button>
      </header>

      {testResult && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            testResult.connected
              ? 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300'
          }`}
        >
          {testResult.message}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 p-4 text-sm text-rose-600 dark:text-rose-400 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadConfig}
            className="min-h-[36px] px-3 rounded-lg border border-rose-500/40 text-xs font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <div className="rounded-2xl border adv-border adv-surface divide-y adv-border overflow-hidden">
        {config ? (
          Object.entries(config).map(([key, val]) => (
            <div key={key} className="p-5 flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-sm capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                {val.note && <p className="text-xs adv-muted mt-0.5">{val.note}</p>}
                {val.schemaFile && <p className="text-xs font-mono-data adv-muted mt-0.5">Schema: {val.schemaFile}</p>}
              </div>
              <span className={`text-xs font-semibold ${val.configured ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {val.configured ? 'Configured' : 'Needs env vars'}
              </span>
            </div>
          ))
        ) : (
          <div className="p-5 text-sm adv-muted">Checking server integration status…</div>
        )}
      </div>

      <div className="rounded-2xl border adv-border adv-surface p-5 space-y-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 adv-primary-text" />
              Official Account (@_.skilloo._) · Permanently Verified
            </h2>
            <p className="text-xs adv-muted mt-0.5">
              Every newly registered or signed-in user automatically follows @_.skilloo._ permanently without appearing in their visible Following list or recommendations.
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono-data text-2xl font-bold adv-primary-text">{officialFollowerCount}</div>
            <div className="text-[11px] adv-muted">Official followers</div>
          </div>
        </div>
        <ol className="list-decimal list-inside space-y-1 text-xs adv-muted pt-2 border-t adv-border">
          <li>Run <code className="font-mono-data">supabase/migrations/20261230_official_auto_follow.sql</code> in your Supabase SQL Editor.</li>
          <li>The migration automatically promotes <code className="font-mono-data">@_.skilloo._</code> as permanently verified, keeps it locked forever, and backfills all existing members as hidden followers.</li>
        </ol>
      </div>

      <div className="rounded-2xl border adv-border adv-surface p-5 space-y-2 text-sm">
        <h2 className="font-semibold">Connect Supabase Cloud Backend</h2>
        <ol className="list-decimal list-inside space-y-1.5 adv-muted">
          <li>Create a free project at Supabase and open <strong>Settings → API</strong> to copy your Project URL and anon/publishable key.</li>
          <li>Run the SQL in <code className="font-mono-data">supabase/schema.sql</code> inside the Supabase SQL Editor to create all tables and Row Level Security policies.</li>
          <li>Add <code className="font-mono-data">SUPABASE_URL</code> and <code className="font-mono-data">SUPABASE_ANON_KEY</code> (or <code className="font-mono-data">VITE_SUPABASE_*</code>) to AI Studio Secrets, then click <strong>Test Supabase Connection</strong>.</li>
        </ol>
      </div>
    </div>
  );
};

/* -------- PUBLIC PLATFORM STATUS -------- */
export const PlatformStatusSection: React.FC = () => {
  const [data, setData] = useState<{
    checkedAt: string;
    overall: string;
    components: {id: string; name: string; status: string; detail: string}[];
  } | null>(null);

  const [statusError, setStatusError] = useState<string | null>(null);

  const load = () => {
    setStatusError(null);
    fetch('/api/status')
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch(() => {
        setData(null);
        setStatusError('Could not reach /api/status');
      });
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6 max-w-3xl">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Activity className="h-6 w-6 adv-primary-text" /> Public Platform Status
          </h1>
          <p className="text-sm adv-muted">Live status queried directly from <code className="font-mono-data">/api/status</code></p>
        </div>
        <button type="button" onClick={load} className="min-h-[40px] px-4 rounded-xl border adv-border text-sm font-medium cursor-pointer">
          Refresh
        </button>
      </header>

      <div className="rounded-2xl border adv-border adv-surface divide-y adv-border overflow-hidden">
        {data ? (
          data.components.map((c) => (
            <div key={c.id} className="p-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-semibold text-sm">{c.name}</div>
                <p className="text-xs adv-muted mt-0.5">{c.detail}</p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  c.status === 'operational'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {c.status.replace(/_/g, ' ')}
              </span>
            </div>
          ))
        ) : statusError ? (
          <div className="p-5 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-600 dark:text-rose-400">
            <span>{statusError}</span>
            <button
              type="button"
              onClick={load}
              className="min-h-[36px] px-3 rounded-lg border border-rose-500/40 text-xs font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="p-5 text-sm adv-muted">Loading live server status…</div>
        )}
      </div>
      {data && <p className="text-xs font-mono-data adv-muted">Last checked: {data.checkedAt}</p>}
    </div>
  );
};

/* -------- VERIFICATION CENTRE -------- */
export const VerificationSection: React.FC = () => {
  const {state, submitVerification} = useAdvently();
  const [applicantType, setApplicantType] = useState<'pastor_leader' | 'church_org' | 'creator' | 'missionary' | 'educator'>('church_org');
  const [organization, setOrganization] = useState('');
  const [evidenceSummary, setEvidenceSummary] = useState('');
  const [supportingUrl, setSupportingUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);

  const isSafeHttpUrl = (raw: string): boolean => {
    const trimmed = raw.trim();
    if (!trimmed) return true;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 adv-primary-text" /> Verification Centre
        </h1>
        <p className="text-sm adv-muted">
          Badges are never decorative or purchased. Verification requires documentary evidence and human review.
        </p>
      </header>

      <div className="rounded-2xl border adv-border adv-surface p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-xs adv-muted">Current Account Status</div>
          <div className="text-lg font-bold capitalize mt-0.5">
            {state.profile.isOfficial ? 'Verified (Permanent)' : state.profile.verificationStatus}
          </div>
          <p className="text-xs adv-muted mt-1">
            {state.profile.isOfficial
              ? 'Official ADVENTLY account (@_.skilloo._) — permanently verified forever and exempt from renewal.'
              : state.profile.verificationStatus === 'verified' && state.profile.verificationExpiresAt
                ? `Active until ${state.profile.verificationExpiresAt.slice(0, 10)}. Annual re-verification required to keep the badge.`
                : state.profile.verificationStatus === 'expired'
                  ? 'Your previous verification period has expired. Submit updated documentation below to renew.'
                  : 'Verified subscribers are reviewed annually (every 12 months) to keep credentials current.'}
          </p>
        </div>
        <CheckCircle2 className={`h-6 w-6 shrink-0 ${state.profile.isOfficial || state.profile.verificationStatus === 'verified' ? 'adv-primary-text' : 'adv-muted opacity-40'}`} />
      </div>

      <div className="rounded-2xl border adv-border adv-surface-subtle p-4 text-xs adv-muted space-y-1">
        <div className="font-semibold text-[var(--adv-text)]">Verification Renewal Policy</div>
        <p>
          • <strong>Official ADVENTLY account (@_.skilloo._):</strong> Permanently verified forever — never expires or requires renewal.
        </p>
        <p>
          • <strong>All other verified subscribers:</strong> Time-limited for 12 months and subject to timely re-verification on renewal.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!isSafeHttpUrl(supportingUrl)) {
            setUrlError('Please enter a valid http:// or https:// reference URL.');
            return;
          }
          setUrlError(null);
          submitVerification({applicantType, organization, evidenceSummary, supportingUrl: supportingUrl.trim()});
          setOrganization('');
          setEvidenceSummary('');
          setSupportingUrl('');
        }}
        className="rounded-2xl border adv-border adv-surface p-6 space-y-4"
      >
        <h2 className="font-semibold text-base">Submit Verification Application</h2>
        <select value={applicantType} onChange={(e) => setApplicantType(e.target.value as 'pastor_leader' | 'church_org' | 'creator' | 'missionary' | 'educator')} className="w-full min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm">
          <option value="church_org">Church / Official Organisation</option>
          <option value="pastor_leader">Pastor / Ministry Leader</option>
          <option value="missionary">Missionary / Relief Worker</option>
          <option value="educator">Educator / Scholar</option>
          <option value="creator">Faith Media Creator</option>
        </select>
        <input required value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Church, school, or organisation name" className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm" />
        <div className="space-y-1">
          <input
            type="url"
            value={supportingUrl}
            onChange={(e) => {
              setSupportingUrl(e.target.value);
              if (urlError) setUrlError(null);
            }}
            placeholder="Public reference URL (https://… optional)"
            className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
          />
          {urlError && <p className="text-xs text-rose-600 dark:text-rose-400">{urlError}</p>}
        </div>
        <textarea required rows={3} value={evidenceSummary} onChange={(e) => setEvidenceSummary(e.target.value)} placeholder="Explain your role and verifiable affiliation" className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm" />
        <button type="submit" className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
          Submit for review
        </button>
      </form>

      {state.verificationRequests.length > 0 && (
        <div className="rounded-2xl border adv-border adv-surface p-5 space-y-2">
          <h3 className="font-semibold text-sm">Submitted Applications</h3>
          {state.verificationRequests.map((r) => (
            <div key={r.id} className="py-2 text-sm border-t adv-border first:border-0">
              <div className="font-semibold">{r.organization} · {r.status}</div>
              <div className="text-xs adv-muted">{r.applicantType} · {r.createdAt}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* -------- SUPPORT DESK -------- */
export const SupportDeskSection: React.FC = () => {
  const {state, submitSupportCase} = useAdvently();
  const [category, setCategory] = useState('Account & Login');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <HelpCircle className="h-6 w-6 adv-primary-text" /> Customer Support Desk
        </h1>
        <p className="text-sm adv-muted">Submit and track support cases locally (or via Supabase once connected)</p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitSupportCase({category, subject, description, priority});
          setSubject('');
          setDescription('');
        }}
        className="rounded-2xl border adv-border adv-surface p-6 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm">
            <option>Account & Login</option>
            <option>Safety & Moderation</option>
            <option>Copyright & Media</option>
            <option>Technical Bug</option>
            <option>Feature Request</option>
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value as 'low' | 'normal' | 'high' | 'urgent')} className="min-h-[44px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm">
            <option value="low">Low priority</option>
            <option value="normal">Normal priority</option>
            <option value="high">High priority</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Case subject" className="w-full min-h-[44px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm" />
        <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue clearly" className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm" />
        <button type="submit" className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
          Open support case
        </button>
      </form>

      <section className="rounded-2xl border adv-border adv-surface p-5 space-y-2">
        <h2 className="font-semibold text-base">Tracked Cases ({state.supportCases.length})</h2>
        {state.supportCases.length === 0 ? (
          <p className="text-sm adv-muted">No support cases recorded yet.</p>
        ) : (
          <div className="divide-y adv-border">
            {state.supportCases.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div>
                  <div className="font-mono-data text-xs adv-muted">{c.id} · {c.category} · {c.createdAt}</div>
                  <div className="font-semibold">{c.subject}</div>
                </div>
                <span className="text-xs font-semibold capitalize adv-primary-text">{c.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* -------- ACCESSIBILITY & DEVICE COMPATIBILITY -------- */
export const AccessibilitySection: React.FC = () => {
  const {state, updateAppearance} = useAdvently();
  const vw = typeof window !== 'undefined' ? window.innerWidth : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Eye className="h-6 w-6 adv-primary-text" /> Accessibility & Device Diagnostics
        </h1>
        <p className="text-sm adv-muted">Real browser readings and assistive display controls</p>
      </header>
      <div className="rounded-2xl border adv-border adv-surface divide-y adv-border text-sm">
        <div className="px-5 py-3.5 flex justify-between"><span>Viewport dimensions</span><span className="font-mono-data">{vw} × {vh} px</span></div>
        <div className="px-5 py-3.5 flex justify-between"><span>Current text scale</span><span className="font-mono-data">{state.appearance.textScale}</span></div>
        <div className="px-5 py-3.5 flex justify-between"><span>High contrast mode</span><span>{state.appearance.highContrast ? 'On' : 'Off'}</span></div>
        <div className="px-5 py-3.5 flex justify-between"><span>Reduced motion</span><span>{state.appearance.reducedMotion ? 'On' : 'Off'}</span></div>
        <div className="px-5 py-3.5 flex justify-between"><span>Online status</span><span>{typeof navigator !== 'undefined' && navigator.onLine ? 'Online' : 'Offline'}</span></div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => updateAppearance({highContrast: !state.appearance.highContrast})} className="min-h-[44px] px-4 rounded-xl border adv-border text-sm font-medium cursor-pointer">
          Toggle High Contrast
        </button>
        <button type="button" onClick={() => updateAppearance({reducedMotion: !state.appearance.reducedMotion})} className="min-h-[44px] px-4 rounded-xl border adv-border text-sm font-medium cursor-pointer">
          Toggle Reduced Motion
        </button>
      </div>
    </div>
  );
};

/* -------- TESTING & RELEASE MANAGEMENT -------- */
export const ReleaseManagementSection: React.FC = () => {
  const checklist = [
    {label: 'Mobile & desktop responsive layouts', state: 'Ready'},
    {label: 'PWA Manifest, Workbox SW & maskable icon', state: 'Ready'},
    {label: 'Theme engine (Light/Dark/System + 5 palettes + custom)', state: 'Ready'},
    {label: 'Supabase PostgreSQL schema & RLS SQL file', state: 'Ready'},
    {label: 'Live Supabase env vars connected', state: 'Pending credentials'},
    {label: 'Payment processor & live news RSS feeds', state: 'Pending credentials'},
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Rocket className="h-6 w-6 adv-primary-text" /> Testing & Release Management
        </h1>
        <p className="text-sm adv-muted">Production launch checklist reflecting verified implementation status</p>
      </header>
      <div className="rounded-2xl border adv-border adv-surface divide-y adv-border">
        {checklist.map((item) => (
          <div key={item.label} className="px-5 py-3.5 flex items-center justify-between gap-3 text-sm">
            <span>{item.label}</span>
            <span className={`text-xs font-semibold ${item.state === 'Ready' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {item.state}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
