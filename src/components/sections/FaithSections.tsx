import {
  CheckCircle2,
  Flame,
  Lock,
  MessageCircle,
  Plus,
  Search,
  Send,
  Sun,
  Trash2,
  Users,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {useAdvently} from '../../context/AdventlyContext';
import {REGIONS, SEED_BIBLE_STUDIES, SEED_DEVOTIONALS} from '../../data/seedData';
import {SafeImage} from '../SafeImage';
import {VerifiedSourcesBar} from '../VerifiedSourcesBar';

/* ---------------- A. DAILY WITH GOD ---------------- */
export const DailyWithGodSection: React.FC = () => {
  const {state, completeDevotional} = useAdvently();
  const [selectedId, setSelectedId] = useState(SEED_DEVOTIONALS[0].id);
  const current = SEED_DEVOTIONALS.find((d) => d.id === selectedId) || SEED_DEVOTIONALS[0];
  const progressPct = Math.round((state.completedDevotionalIds.length / SEED_DEVOTIONALS.length) * 100);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Daily With God</h1>
          <p className="text-sm adv-muted">Devotionals, Scripture readings, prayer prompts, and personal progress</p>
        </div>
        <div className="flex items-center gap-4 text-sm font-mono-data">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <Flame className="h-4 w-4 text-amber-500" />
            {state.profile.streakDays}d streak
          </span>
          <span className="adv-muted">{progressPct}% plan complete</span>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="h-2.5 w-full rounded-full adv-surface-subtle overflow-hidden">
        <div className="h-full rounded-full adv-primary-bg transition-all" style={{width: `${progressPct}%`}} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2">
          <h2 className="text-xs font-semibold tracking-wide adv-muted mb-2">7 Days of Steady Peace (Starter Plan)</h2>
          {SEED_DEVOTIONALS.map((d) => {
            const done = state.completedDevotionalIds.includes(d.id);
            const active = d.id === current.id;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setSelectedId(d.id)}
                className={`w-full p-4 rounded-2xl border text-left transition-colors flex items-start justify-between gap-3 cursor-pointer ${
                  active ? 'border-[var(--adv-primary)] adv-primary-soft' : 'adv-border adv-surface hover:adv-surface-subtle'
                }`}
              >
                <div>
                  <div className="text-xs adv-muted">Day {d.dayNumber} · {d.scriptureRef}</div>
                  <div className="text-sm font-semibold mt-0.5">{d.title}</div>
                </div>
                {done && <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
              </button>
            );
          })}
        </div>

        <article className="lg:col-span-8 rounded-2xl border adv-border adv-surface overflow-hidden">
          {current.imageUrl && (
            <SafeImage src={current.imageUrl} alt={current.title} className="w-full h-52 object-cover" />
          )}
          <div className="p-6 space-y-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium adv-primary-text">
                <Sun className="h-4 w-4" />
                Day {current.dayNumber} · {current.scriptureRef}
              </div>
              <h2 className="font-display text-2xl font-bold mt-1">{current.title}</h2>
            </div>

            <blockquote className="rounded-xl adv-surface-subtle p-4 text-base leading-relaxed italic">
              “{current.scriptureText}”
            </blockquote>

            <div className="space-y-2">
              <h3 className="font-semibold text-sm">Reflection</h3>
              <p className="text-sm leading-relaxed adv-muted">{current.reflection}</p>
            </div>

            <div className="rounded-xl border adv-border p-4 space-y-1">
              <h3 className="font-semibold text-sm">Prayer Prompt</h3>
              <p className="text-sm adv-muted">{current.prayerPrompt}</p>
            </div>

            <button
              type="button"
              onClick={() => completeDevotional(current.id)}
              className={`min-h-[46px] px-5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer ${
                state.completedDevotionalIds.includes(current.id)
                  ? 'border border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'adv-primary-bg'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {state.completedDevotionalIds.includes(current.id) ? 'Completed' : 'Mark day complete'}
            </button>
          </div>
        </article>
      </div>

      <VerifiedSourcesBar section="daily" heading="Official SDA Devotional & Prayer Sources" />
    </div>
  );
};

/* ---------------- B. BIBLE STUDY ---------------- */
export const BibleStudySection: React.FC = () => {
  const {state, addStudyNote, deleteStudyNote} = useAdvently();
  const [search, setSearch] = useState('');
  const [refInput, setRefInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [contentInput, setContentInput] = useState('');

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SEED_BIBLE_STUDIES;
    return SEED_BIBLE_STUDIES.filter(
      (l) =>
        l.title.toLowerCase().includes(q) ||
        l.scriptureRef.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q)
    );
  }, [search]);

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentInput.trim()) return;
    addStudyNote(refInput, titleInput, contentInput);
    setRefInput('');
    setTitleInput('');
    setContentInput('');
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">Bible Study</h1>
        <p className="text-sm adv-muted">Study lessons, scripture search, reading groups, and personal notes</p>
      </header>

      <div className="relative max-w-lg">
        <Search className="h-4 w-4 adv-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search lessons or Scripture (e.g. Psalm, Mark, Philippians)…"
          className="w-full min-h-[44px] pl-10 pr-4 rounded-xl adv-surface border adv-border text-sm"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          {filteredLessons.map((lesson) => (
            <article key={lesson.id} className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
              <div className="text-xs adv-muted">
                {lesson.series} · {lesson.scriptureRef} · {lesson.durationMin} min
              </div>
              <h2 className="font-display text-lg font-bold">{lesson.title}</h2>
              <p className="text-sm adv-muted leading-relaxed">{lesson.summary}</p>
              <div className="pt-2 border-t adv-border">
                <div className="text-xs font-semibold mb-1.5">Discussion Questions</div>
                <ul className="list-disc list-inside space-y-1 text-sm adv-muted">
                  {lesson.keyQuestions.map((q) => <li key={q}>{q}</li>)}
                </ul>
              </div>
            </article>
          ))}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <form onSubmit={handleNoteSubmit} className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
            <h2 className="font-display text-base font-bold">New Study Note</h2>
            <input
              type="text"
              value={refInput}
              onChange={(e) => setRefInput(e.target.value)}
              placeholder="Scripture ref (e.g. Romans 8:28)"
              className="w-full min-h-[42px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Note title"
              className="w-full min-h-[42px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <textarea
              rows={3}
              required
              value={contentInput}
              onChange={(e) => setContentInput(e.target.value)}
              placeholder="Observations, questions, or prayer takeaway…"
              className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <button type="submit" className="w-full min-h-[44px] rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">
              Save note
            </button>
          </form>

          <div className="rounded-2xl border adv-border adv-surface p-5 space-y-3">
            <h2 className="font-display text-base font-bold">My Saved Notes ({state.studyNotes.length})</h2>
            <div className="divide-y adv-border">
              {state.studyNotes.map((n) => (
                <div key={n.id} className="py-3 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs adv-primary-text font-medium">{n.scriptureRef} · {n.updatedAt}</div>
                      <div className="text-sm font-semibold">{n.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteStudyNote(n.id)}
                      aria-label="Delete note"
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:adv-surface-subtle adv-muted cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-xs adv-muted leading-relaxed">{n.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <VerifiedSourcesBar section="bible-study" heading="Official SDA Sabbath School & Study Sources" />
    </div>
  );
};

/* ---------------- C. MESSAGES ---------------- */
export const MessagesSection: React.FC = () => {
  const {state, sendMessage, createConversation, acceptMessageRequest, declineMessageRequest, supabaseConnected} = useAdvently();
  const [selectedId, setSelectedId] = useState(state.conversations[0]?.id || '');
  const [draft, setDraft] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newIsGroup, setNewIsGroup] = useState(false);

  const selected = state.conversations.find((c) => c.id === selectedId) || state.conversations[0];
  const accepted = state.conversations.filter((c) => c.status === 'accepted');
  const requests = state.conversations.filter((c) => c.status === 'request');

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Messages</h1>
          <p className="text-sm adv-muted">
            Private chats, groups, and requests · {supabaseConnected ? 'Supabase realtime enabled' : 'Local device preview'}
          </p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[520px]">
        {/* Thread list */}
        <aside className="lg:col-span-4 rounded-2xl border adv-border adv-surface p-4 flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              const id = createConversation(newTitle, newIsGroup);
              setSelectedId(id);
              setNewTitle('');
            }}
            className="space-y-2 pb-3 border-b adv-border"
          >
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New chat or group name…"
              className="w-full min-h-[40px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm"
            />
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs adv-muted flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={newIsGroup} onChange={(e) => setNewIsGroup(e.target.checked)} />
                Group conversation
              </label>
              <button type="submit" className="min-h-[36px] px-3 rounded-lg adv-primary-bg text-xs font-medium inline-flex items-center gap-1 cursor-pointer">
                <Plus className="h-3.5 w-3.5" /> Start
              </button>
            </div>
          </form>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold adv-muted px-1">Conversations</div>
            {accepted.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full p-3 rounded-xl text-left transition-colors cursor-pointer ${
                  selected?.id === c.id ? 'adv-primary-soft' : 'hover:adv-surface-subtle'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{c.title}</span>
                  <span className="text-[11px] adv-muted">{c.isGroup ? 'Group' : 'DM'}</span>
                </div>
                <div className="text-xs adv-muted truncate mt-0.5">
                  {c.messages[c.messages.length - 1]?.body || 'No messages yet'}
                </div>
              </button>
            ))}
          </div>

          {requests.length > 0 && (
            <div className="space-y-2 pt-2 border-t adv-border">
              <div className="text-xs font-semibold adv-muted px-1">Message Requests ({requests.length})</div>
              {requests.map((r) => (
                <div key={r.id} className="rounded-xl border adv-border p-3 space-y-2">
                  <div className="text-sm font-semibold">{r.title}</div>
                  <p className="text-xs adv-muted">{r.messages[0]?.body}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        acceptMessageRequest(r.id);
                        setSelectedId(r.id);
                      }}
                      className="flex-1 min-h-[36px] rounded-lg adv-primary-bg text-xs font-medium cursor-pointer"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => declineMessageRequest(r.id)}
                      className="flex-1 min-h-[36px] rounded-lg border adv-border text-xs font-medium cursor-pointer"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Active Chat */}
        <section className="lg:col-span-8 rounded-2xl border adv-border adv-surface flex flex-col overflow-hidden">
          {selected ? (
            <>
              <div className="px-5 py-4 border-b adv-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="h-9 w-9 rounded-full adv-primary-soft flex items-center justify-center">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-semibold text-sm">{selected.title}</div>
                    <div className="text-xs adv-muted">
                      {selected.isGroup ? `${selected.membersCount} members` : selected.handle || 'Direct conversation'}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[420px]">
                {selected.messages.length === 0 ? (
                  <p className="text-sm adv-muted text-center py-8">Start the conversation below.</p>
                ) : (
                  selected.messages.map((m) => {
                    const isMe = m.senderId === state.profile.id;
                    return (
                      <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                            isMe ? 'adv-primary-bg' : 'adv-surface-subtle'
                          }`}
                        >
                          {!isMe && <div className="text-[11px] font-semibold mb-0.5 opacity-80">{m.senderName}</div>}
                          <p>{m.body}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(selected.id, draft);
                  setDraft('');
                }}
                className="p-3 border-t adv-border flex items-center gap-2"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message…"
                  className="flex-1 min-h-[44px] px-4 rounded-xl adv-surface-subtle border adv-border text-sm"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="min-h-[44px] min-w-[44px] rounded-xl adv-primary-bg flex items-center justify-center cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="p-8 text-center text-sm adv-muted">Select or create a conversation.</div>
          )}
        </section>
      </div>
    </div>
  );
};

/* ---------------- D. COMMUNITIES ---------------- */
export const CommunitiesSection: React.FC = () => {
  const {state, toggleJoinCommunity, addCommunityDiscussion, createCommunity} = useAdvently();
  const [regionFilter, setRegionFilter] = useState('All');
  const [showCreate, setShowCreate] = useState(false);
  const [cName, setCName] = useState('');
  const [cCat, setCCat] = useState('Faith & Prayer');
  const [cRegion, setCRegion] = useState(state.profile.region);
  const [cVis, setCVis] = useState<'public' | 'private'>('public');
  const [cDesc, setCDesc] = useState('');
  const [discDrafts, setDiscDrafts] = useState<Record<string, string>>({});

  const visible = state.communities.filter((c) => regionFilter === 'All' || c.region === regionFilter);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Communities</h1>
          <p className="text-sm adv-muted">Public, private, regional, youth, and ministry fellowships</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          className="min-h-[42px] px-4 rounded-xl adv-primary-bg text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New community
        </button>
      </header>

      {showCreate && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!cName.trim()) return;
            createCommunity(cName, cCat, cRegion, cVis, cDesc);
            setCName('');
            setCDesc('');
            setShowCreate(false);
          }}
          className="rounded-2xl border adv-border adv-surface p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="Community name" className="min-h-[42px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm" />
            <input value={cCat} onChange={(e) => setCCat(e.target.value)} placeholder="Category" className="min-h-[42px] px-3.5 rounded-xl adv-surface-subtle border adv-border text-sm" />
            <select value={cRegion} onChange={(e) => setCRegion(e.target.value)} className="min-h-[42px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm">
              {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <select value={cVis} onChange={(e) => setCVis(e.target.value as 'public' | 'private')} className="min-h-[42px] px-3 rounded-xl adv-surface-subtle border adv-border text-sm">
              <option value="public">Public group</option>
              <option value="private">Private group</option>
            </select>
          </div>
          <textarea value={cDesc} onChange={(e) => setCDesc(e.target.value)} rows={2} placeholder="Purpose and community guidelines" className="w-full p-3 rounded-xl adv-surface-subtle border adv-border text-sm" />
          <button type="submit" className="min-h-[42px] px-5 rounded-xl adv-primary-bg text-sm font-medium cursor-pointer">Create community</button>
        </form>
      )}

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {['All', 'Global', 'East Africa', 'Europe', 'North America'].map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRegionFilter(r)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              regionFilter === r ? 'adv-primary-bg' : 'adv-surface border adv-border'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((comm) => (
          <article key={comm.id} className="rounded-2xl border adv-border adv-surface p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs adv-muted inline-flex items-center gap-1.5">
                    {comm.visibility === 'private' ? <Lock className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
                    {comm.visibility} · {comm.region} · {comm.category}
                  </div>
                  <h2 className="font-display text-lg font-bold mt-0.5">{comm.name}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => toggleJoinCommunity(comm.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold shrink-0 cursor-pointer ${
                    comm.joined ? 'adv-surface-subtle adv-muted' : 'adv-primary-bg'
                  }`}
                >
                  {comm.joined ? 'Joined' : 'Join'}
                </button>
              </div>
              <p className="text-sm adv-muted">{comm.description}</p>
              <div className="text-xs adv-muted">
                Admin: {comm.adminName} · <span className="font-mono-data">{comm.memberCount}</span> members
              </div>
            </div>

            <div className="pt-3 border-t adv-border space-y-2">
              <div className="text-xs font-semibold">Recent Discussions</div>
              {comm.discussions.slice(0, 2).map((d) => (
                <div key={d.id} className="text-xs">
                  <span className="font-medium">{d.title}</span>{' '}
                  <span className="adv-muted">— {d.author} · {d.replies} replies</span>
                </div>
              ))}
              {comm.joined && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addCommunityDiscussion(comm.id, discDrafts[comm.id] || '');
                    setDiscDrafts((prev) => ({...prev, [comm.id]: ''}));
                  }}
                  className="flex gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={discDrafts[comm.id] || ''}
                    onChange={(e) => setDiscDrafts((prev) => ({...prev, [comm.id]: e.target.value}))}
                    placeholder="Start a discussion thread…"
                    className="flex-1 min-h-[38px] px-3 rounded-lg adv-surface-subtle border adv-border text-xs"
                  />
                  <button type="submit" className="min-h-[38px] px-3 rounded-lg adv-primary-bg text-xs font-medium cursor-pointer">
                    Post
                  </button>
                </form>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
