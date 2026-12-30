import {
  AlertTriangle,
  Bell,
  Calendar,
  CheckCircle2,
  Download,
  Globe,
  HeartHandshake,
  MapPin,
  Music,
  Pause,
  Play,
  ShieldCheck,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {MUSIC_LIBRARY, useAdvently} from '../../context/AdventlyContext';
import {REGIONS, SEED_COURSES} from '../../data/seedData';
import {SafeImage} from '../SafeImage';
import {VerifiedSourcesBar} from '../VerifiedSourcesBar';
import {SdaHymnalPanel} from './SdaHymnalPanel';

/* ---------------- E. EVENTS ---------------- */
export const EventsSection: React.FC = () => {
  const {state, toggleEventRegistration, toggleEventReminder, showToast} = useAdvently();
  const [typeFilter, setTypeFilter] = useState('All');

  const escapeIcs = (value: string) =>
    value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  const downloadEventIcs = (ev: (typeof state.events)[number]) => {
    const cleanDate = ev.dateISO.replace(/-/g, '');
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ADVENTLY//Events//EN',
      'BEGIN:VEVENT',
      `UID:${escapeIcs(ev.id)}@advently.app`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
      `DTSTART;VALUE=DATE:${cleanDate}`,
      `SUMMARY:${escapeIcs(ev.title)}`,
      `DESCRIPTION:${escapeIcs(`${ev.description} (${ev.timeLabel})`)}`,
      `LOCATION:${escapeIcs(ev.location)}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const blob = new Blob([lines.join('\r\n')], {type: 'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Calendar invite (.ics) downloaded.', 'success');
  };

  const filtered = state.events.filter((e) => typeFilter === 'All' || e.type === typeFilter);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Events</h1>
        <p className="text-sm adv-muted">Church programmes, conferences, weeks of prayer, and camp meetings</p>
      </header>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {['All', 'Week of Prayer', 'Conference', 'Camp Meeting', 'Church Programme'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              typeFilter === t ? 'adv-primary-bg' : 'adv-surface border adv-border'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((ev) => (
          <article key={ev.id} className="rounded-2xl border adv-border adv-surface p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs adv-muted">
                {ev.type} · {ev.region} · {ev.isOnline ? 'Online' : 'In person'}
              </div>
              <h2 className="font-display text-lg font-bold">{ev.title}</h2>
              <p className="text-sm adv-muted">{ev.description}</p>
              <div className="space-y-1 text-xs adv-muted pt-1">
                <div className="flex items-center gap-1.5 font-mono-data">
                  <Calendar className="h-3.5 w-3.5" /> {ev.dateISO} · {ev.timeLabel}
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {ev.location}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t adv-border">
              <button
                type="button"
                onClick={() => toggleEventRegistration(ev.id)}
                className={`flex-1 min-h-[42px] rounded-xl text-sm font-medium cursor-pointer ${
                  ev.registered
                    ? 'border border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'adv-primary-bg'
                }`}
              >
                {ev.registered ? 'Registered' : 'Register'}
              </button>
              <button
                type="button"
                onClick={() => toggleEventReminder(ev.id)}
                aria-label="Toggle reminder"
                className={`min-h-[42px] min-w-[42px] rounded-xl border flex items-center justify-center cursor-pointer ${
                  ev.reminder ? 'adv-primary-soft border-[var(--adv-primary)]' : 'adv-border hover:adv-surface-subtle'
                }`}
              >
                <Bell className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => downloadEventIcs(ev)}
                aria-label="Download calendar invite (.ics)"
                title="Add to calendar (.ics)"
                className="min-h-[42px] min-w-[42px] rounded-xl border adv-border hover:adv-surface-subtle flex items-center justify-center cursor-pointer"
              >
                <Download className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </div>

      <VerifiedSourcesBar section="events" heading="Official SDA Global Event & Broadcast Sources" />
    </div>
  );
};

/* ---------------- F. GLOBAL ALERTS ---------------- */
export const GlobalAlertsSection: React.FC = () => {
  const {state, updateProfile, updateNotificationPrefs} = useAdvently();
  const [scope, setScope] = useState<'all' | 'global' | 'regional'>('all');

  const filtered = useMemo(() => {
    // Deduplicate by title defensively
    const seen = new Set<string>();
    return state.alerts.filter((a) => {
      if (seen.has(a.title.toLowerCase())) return false;
      seen.add(a.title.toLowerCase());
      if (scope === 'global' && a.scope !== 'global') return false;
      if (scope === 'regional' && a.scope !== 'regional') return false;
      return true;
    });
  }, [state.alerts, scope]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Global & Regional Alerts</h1>
          <p className="text-sm adv-muted">
            Source-attributed notices only. No fabricated breaking news or simulated emergencies.
          </p>
        </div>

        <label className="text-xs font-medium space-y-1">
          <span className="adv-muted block">Selected Region</span>
          <select
            value={state.profile.region}
            onChange={(e) => updateProfile({region: e.target.value})}
            className="min-h-[42px] px-3 rounded-xl adv-surface border adv-border text-sm"
          >
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(['all', 'global', 'regional'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium capitalize cursor-pointer ${
                scope === s ? 'adv-primary-bg' : 'adv-surface border adv-border'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={state.notificationPrefs.globalAlerts}
              onChange={(e) => updateNotificationPrefs({globalAlerts: e.target.checked})}
            />
            Global alerts
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={state.notificationPrefs.regionalAlerts}
              onChange={(e) => updateNotificationPrefs({regionalAlerts: e.target.checked})}
            />
            Regional alerts
          </label>
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((al) => (
          <article key={al.id} className="rounded-2xl border adv-border adv-surface p-5 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs adv-muted">
              <span className="font-semibold adv-primary-text">{al.scope === 'global' ? 'Global' : `Regional · ${al.region}`}</span>
              <span>·</span>
              <span>{al.category}</span>
              <span>·</span>
              <span className="font-mono-data">{al.publishedAt}</span>
              {al.verified && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified policy/reference
                  </span>
                </>
              )}
            </div>
            <h2 className="font-display text-lg font-bold">{al.title}</h2>
            <p className="text-sm adv-muted leading-relaxed">{al.summary}</p>
            <div className="text-xs adv-muted pt-1">
              Attribution: <strong>{al.sourceName}</strong> ({al.sourceType.replace('_', ' ')})
            </div>
          </article>
        ))}
      </div>

      <VerifiedSourcesBar section="news" heading="Verified Official SDA News Sources" />
    </div>
  );
};

/* ---------------- G. ADVENTLY MISSION & VOLUNTEERS ---------------- */
export const MissionSection: React.FC = () => {
  const {state, submitVolunteerSignup} = useAdvently();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [skills, setSkills] = useState('');
  const [availability, setAvailability] = useState('Weekends');

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">ADVENTLY Mission & Service</h1>
        <p className="text-sm adv-muted">Mission projects, volunteer opportunities, field stories, and progress tracking</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.missions.map((m) => (
          <article key={m.id} className="rounded-2xl border adv-border adv-surface overflow-hidden flex flex-col">
            {m.imageUrl && (
              <SafeImage src={m.imageUrl} alt={m.title} className="w-full h-40 object-cover" />
            )}
            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs adv-muted">
                  {m.region} · {m.status} · {m.organization}
                </div>
                <h2 className="font-display text-base font-bold leading-snug">{m.title}</h2>
                <p className="text-xs adv-muted leading-relaxed">{m.summary}</p>
                <div className="pt-2 space-y-1">
                  <div className="flex justify-between text-xs font-mono-data">
                    <span>Progress</span>
                    <span>{m.progressPct}%</span>
                  </div>
                  <div className="h-2 rounded-full adv-surface-subtle overflow-hidden">
                    <div className="h-full adv-primary-bg" style={{width: `${m.progressPct}%`}} />
                  </div>
                </div>
                <blockquote className="text-xs italic adv-muted pt-1">
                  “{m.storyQuote}” — {m.storyAuthor}
                </blockquote>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProjectId(selectedProjectId === m.id ? null : m.id)}
                className="w-full min-h-[42px] rounded-xl adv-primary-bg text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <HeartHandshake className="h-4 w-4" />
                Volunteer ({m.volunteersNeeded} needed)
              </button>
              {selectedProjectId === m.id && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitVolunteerSignup(m.id, m.title, skills || 'General service', availability);
                    setSkills('');
                    setSelectedProjectId(null);
                  }}
                  className="pt-3 border-t adv-border space-y-2"
                >
                  <input
                    required
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="Skills (e.g. nursing, media, logistics)"
                    className="w-full min-h-[38px] px-3 rounded-lg adv-surface-subtle border adv-border text-xs"
                  />
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-lg adv-surface-subtle border adv-border text-xs"
                  >
                    <option>Weekends</option>
                    <option>Evenings</option>
                    <option>Short-term trip</option>
                    <option>Remote support</option>
                  </select>
                  <button type="submit" className="w-full min-h-[38px] rounded-lg border adv-border text-xs font-semibold hover:adv-surface-subtle cursor-pointer">
                    Submit signup
                  </button>
                </form>
              )}
            </div>
          </article>
        ))}
      </div>

      {state.volunteerSignups.length > 0 && (
        <section className="rounded-2xl border adv-border adv-surface p-5 space-y-2">
          <h2 className="font-display font-bold text-base">My Volunteer Commitments</h2>
          <div className="divide-y adv-border">
            {state.volunteerSignups.map((v) => (
              <div key={v.id} className="py-2.5 flex flex-wrap justify-between gap-2 text-sm">
                <div>
                  <span className="font-semibold">{v.projectTitle}</span>
                  <span className="adv-muted text-xs block">{v.skills} · {v.availability}</span>
                </div>
                <span className="text-xs font-mono-data adv-muted">{v.createdAt}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <VerifiedSourcesBar section="mission" heading="Official SDA Mission, Volunteer & Relief Sources" />
    </div>
  );
};

/* ---------------- H. ADVENTLY LEARN ---------------- */
export const LearnSection: React.FC = () => {
  const {state, toggleLessonComplete, saveQuizScore} = useAdvently();
  const [activeCourseId, setActiveCourseId] = useState(SEED_COURSES[0].id);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const course = SEED_COURSES.find((c) => c.id === activeCourseId) || SEED_COURSES[0];
  const completedCount = course.lessons.filter((l) => state.completedLessonIds.includes(l.id)).length;
  const quizRecord = state.quizScores[course.id];

  const gradeQuiz = () => {
    let score = 0;
    course.quiz.forEach((q, idx) => {
      if (answers[idx] === q.answerIndex) score += 1;
    });
    saveQuizScore(course.id, score, course.quiz.length);
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">ADVENTLY Learn</h1>
        <p className="text-sm adv-muted">Learning paths, lessons, interactive quizzes, and progress tracking</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 space-y-2.5">
          {SEED_COURSES.map((c) => {
            const done = c.lessons.filter((l) => state.completedLessonIds.includes(l.id)).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setActiveCourseId(c.id);
                  setAnswers({});
                }}
                className={`w-full p-4 rounded-2xl border text-left cursor-pointer ${
                  c.id === course.id ? 'border-[var(--adv-primary)] adv-primary-soft' : 'adv-border adv-surface hover:adv-surface-subtle'
                }`}
              >
                <div className="text-xs adv-muted">{c.path} · {c.level}</div>
                <div className="text-sm font-semibold mt-0.5">{c.title}</div>
                <div className="text-xs font-mono-data adv-muted mt-1">{done} / {c.lessons.length} lessons</div>
              </button>
            );
          })}
        </aside>

        <section className="lg:col-span-8 rounded-2xl border adv-border adv-surface p-6 space-y-6">
          <div>
            <div className="text-xs adv-primary-text font-medium">{course.path} · {course.level}</div>
            <h2 className="font-display text-2xl font-bold mt-1">{course.title}</h2>
            <p className="text-sm adv-muted mt-1">{course.instructor} · {completedCount}/{course.lessons.length} complete</p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold">Lessons</h3>
            {course.lessons.map((l) => {
              const done = state.completedLessonIds.includes(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => toggleLessonComplete(l.id)}
                  className="w-full p-4 rounded-xl border adv-border hover:adv-surface-subtle flex items-start justify-between gap-3 text-left cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold">{l.title}</div>
                    <p className="text-xs adv-muted mt-0.5">{l.summary}</p>
                  </div>
                  <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-mono-data">
                    {l.durationMin}m
                    <CheckCircle2 className={`h-5 w-5 ${done ? 'text-emerald-600 dark:text-emerald-400' : 'adv-muted opacity-40'}`} />
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t adv-border space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Knowledge Check Quiz</h3>
              {quizRecord && (
                <span className="text-xs font-mono-data text-emerald-700 dark:text-emerald-400 font-semibold">
                  Last score: {quizRecord.score}/{quizRecord.total}
                </span>
              )}
            </div>
            {course.quiz.map((q, qIdx) => (
              <div key={q.q} className="space-y-2">
                <div className="text-sm font-medium">{qIdx + 1}. {q.q}</div>
                <div className="space-y-1.5">
                  {q.options.map((opt, oIdx) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2.5 p-2.5 rounded-lg adv-surface-subtle text-sm cursor-pointer"
                    >
                      <input
                        type="radio"
                        name={`quiz-${course.id}-${qIdx}`}
                        checked={answers[qIdx] === oIdx}
                        onChange={() => setAnswers((prev) => ({...prev, [qIdx]: oIdx}))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={gradeQuiz}
              className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer"
            >
              Submit quiz
            </button>
          </div>
        </section>
      </div>

      <VerifiedSourcesBar section="learn" heading="Official SDA Education & Research Sources" />
    </div>
  );
};

/* ---------------- I. MUSIC ---------------- */
export const MusicSection: React.FC = () => {
  const {currentTrack, isPlaying, playTrack, stopTrack, state, toggleCustomPlaylist} = useAdvently();
  const [musicTab, setMusicTab] = useState<'hymnal' | 'previews'>('hymnal');
  const [cat, setCat] = useState('All');

  const tracks = MUSIC_LIBRARY.filter((t) => cat === 'All' || t.category === cat);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Music & SDA Hymnal</h1>
          <p className="text-sm adv-muted">
            Complete Seventh-day Adventist Hymnal (26 languages, English default) and worship previews
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl adv-surface border adv-border">
          <button
            type="button"
            onClick={() => setMusicTab('hymnal')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              musicTab === 'hymnal' ? 'adv-primary-bg' : 'hover:adv-surface-subtle'
            }`}
          >
            SDA Hymnal
          </button>
          <button
            type="button"
            onClick={() => setMusicTab('previews')}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold cursor-pointer ${
              musicTab === 'previews' ? 'adv-primary-bg' : 'hover:adv-surface-subtle'
            }`}
          >
            Audio Previews
          </button>
        </div>
      </header>

      {musicTab === 'hymnal' ? (
        <SdaHymnalPanel />
      ) : (
        <>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {['All', 'Hymn', 'Worship', 'Choir', 'Instrumental'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer ${
                  cat === c ? 'adv-primary-bg' : 'adv-surface border adv-border'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {currentTrack && (
            <div className="rounded-2xl border adv-border adv-surface p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <SafeImage src={currentTrack.coverUrl} alt={currentTrack.title} className="h-14 w-14 rounded-xl object-cover" />
                <div>
                  <div className="text-xs adv-primary-text font-medium">Now Playing Preview · {currentTrack.category}</div>
                  <div className="font-semibold text-base">{currentTrack.title}</div>
                  <div className="text-xs adv-muted">{currentTrack.artist}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => (isPlaying ? stopTrack() : playTrack(currentTrack))}
                className="min-h-[44px] px-5 rounded-xl adv-primary-bg text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Stop' : 'Play'}
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tracks.map((tr) => {
              const active = currentTrack?.id === tr.id && isPlaying;
              const saved = state.customPlaylistIds.includes(tr.id);
              return (
                <div key={tr.id} className="rounded-2xl border adv-border adv-surface p-4 flex items-center gap-4">
                  <SafeImage src={tr.coverUrl} alt={tr.title} className="h-16 w-16 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs adv-muted">{tr.category} · {tr.playlist}</div>
                    <div className="font-semibold text-sm truncate">{tr.title}</div>
                    <div className="text-xs adv-muted truncate">{tr.artist}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCustomPlaylist(tr.id)}
                      className={`min-h-[38px] px-2.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        saved ? 'adv-primary-soft border-[var(--adv-primary)]' : 'adv-border'
                      }`}
                    >
                      {saved ? 'In list' : '+ List'}
                    </button>
                    <button
                      type="button"
                      onClick={() => (active ? stopTrack() : playTrack(tr))}
                      aria-label={active ? 'Stop track' : 'Play track'}
                      className="min-h-[42px] min-w-[42px] rounded-xl adv-primary-bg flex items-center justify-center cursor-pointer"
                    >
                      {active ? <Pause className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <VerifiedSourcesBar section="music" heading="Verified SDA Hymnal & Worship Indexes" />
    </div>
  );
};

/* ---------------- CRISIS & EMERGENCY INFO ---------------- */
export const CrisisInfoSection: React.FC = () => (
  <div className="max-w-3xl space-y-6">
    <header className="space-y-1">
      <h1 className="font-display text-2xl sm:text-3xl font-bold flex items-center gap-2">
        <AlertTriangle className="h-7 w-7 text-amber-500" />
        Crisis & Emergency Information
      </h1>
      <p className="text-sm adv-muted">Official guidance & verification standards for urgent situations</p>
    </header>

    <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-5 space-y-2">
      <h2 className="font-semibold text-base">Immediate Danger Notice</h2>
      <p className="text-sm leading-relaxed">
        ADVENTLY is a community platform, not an emergency dispatch service. In immediate life-safety emergencies, contact your local police, fire, or medical emergency number (such as 112, 999, or 911 depending on your country).
      </p>
    </div>

    <div className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
      <h2 className="font-display font-bold text-base inline-flex items-center gap-2">
        <Globe className="h-4 w-4 adv-primary-text" /> Verification & Source Integrity Standards
      </h2>
      <ul className="list-disc list-inside space-y-2 text-sm adv-muted">
        <li>Crisis advisories must link directly to official national civil-protection or recognised church disaster-relief agencies.</li>
        <li>Rumours and unverified social posts are never promoted into Global Alerts.</li>
        <li>No simulated crisis alerts are generated inside this application.</li>
      </ul>
    </div>

    <VerifiedSourcesBar section="crisis" heading="Official SDA Relief & Church Contacts" />
  </div>
);
