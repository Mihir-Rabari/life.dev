"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const API = process.env.NEXT_PUBLIC_API || "http://localhost:5000";
type Doc = Record<string, any>;
const COLS = ["todos","events","notes","content","habits","money","inboxfm","focus","expenses","budgets","goals","journal","bookmarks","contacts","learning","subscriptions","reminders","projects","tickets"] as const;

async function api(p: string, init?: RequestInit) {
  const r = await fetch(API + p, { headers: { "content-type": "application/json" }, ...init });
  if (!r.ok) throw new Error(`${p} ${r.status}`);
  return r.json();
}
const post = (p: string, b: any) => api(p, { method: "POST", body: JSON.stringify(b) });
const patch = (p: string, b: any) => api(p, { method: "PATCH", body: JSON.stringify(b) });
const del = (p: string) => api(p, { method: "DELETE" });

const PAGES = [
  { id: "dashboard", icon: "🏠", label: "Dashboard", sub: "Your day at a glance — lock-in scoreboard, due today, habits, money." },
  { id: "todos", icon: "✅", label: "Todos", sub: "Everything to do, nothing held in your head." },
  { id: "calendar", icon: "🗓️", label: "Calendar", sub: "Events, briefings and deadlines." },
  { id: "focus", icon: "🍅", label: "Focus", sub: "Pomodoro sessions, logged honestly." },
  { id: "notes", icon: "📝", label: "Notes", sub: "Ideas, rules and things worth keeping." },
  { id: "content", icon: "✍️", label: "Content system", sub: "Idea → hook → draft → scheduled → posted. Take first, raw, drafting only." },
  { id: "habits", icon: "🔥", label: "Habits", sub: "Daily reps that compound. Streaks don't lie." },
  { id: "expenses", icon: "💸", label: "Expenses", sub: "Every rupee tracked — spend, income, budgets, balance." },
  { id: "money", icon: "💼", label: "Money / Upwork", sub: "Proposals, replies, calls, first paid job." },
  { id: "inboxfm", icon: "📬", label: "InboxFM growth", sub: "Real numbers only. Activated users over vanity." },
  { id: "goals", icon: "🎯", label: "Goals & projects", sub: "Where the 30 days are going." },
  { id: "journal", icon: "🌙", label: "Journal", sub: "Daily review — wins, lessons, tomorrow." },
  { id: "subscriptions", icon: "🔁", label: "Subscriptions", sub: "Recurring costs, renewals, cancel candidates." },
  { id: "bookmarks", icon: "🔖", label: "Bookmarks", sub: "Links vault worth returning to." },
  { id: "contacts", icon: "👥", label: "People", sub: "Contacts, founders, collaborators." },
  { id: "learning", icon: "📚", label: "Learning", sub: "Courses and skills in progress." },
  { id: "reminders", icon: "⏰", label: "Reminders", sub: "Things that must not slip." },
  { id: "projects", icon: "🗂️", label: "Projects", sub: "Local projects linked to GitHub repos — status, progress, issues, PRs." },
  { id: "tickets", icon: "🎫", label: "Tickets", sub: "Kanban of local tickets + live GitHub issues. Pending sync shown honestly." },
  { id: "prs", icon: "🔀", label: "Pull requests", sub: "Open, draft and merged PRs from GitHub." },
] as const;
type PageId = (typeof PAGES)[number]["id"];
const FAVORITES: PageId[] = ["dashboard", "content", "expenses", "todos"];
const STAGES = ["idea", "hook", "draft", "scheduled", "posted"];
const EXP_CATS = ["Food","Travel","College","Tools & subscriptions","Fun","Health","Shopping","Freelance","Other"];
const CAT_COLORS: Record<string,string> = { Food:"#d9730d", Travel:"#2383e2", College:"#6940a5", "Tools & subscriptions":"#ad1a72", Fun:"#cb912f", Health:"#0f7b6c", Shopping:"#e03e3e", Freelance:"#0f7b6c", Other:"#787774" };
const inr = (n: number) => "₹" + Math.round(Number(n || 0)).toLocaleString("en-IN");
const todayStr = () => new Date().toLocaleDateString("en-CA");
const fmtDate = (s?: string) => s ? new Date(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—";
const fmtTime = (s?: string) => s ? new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";
function streak(dates: string[] = []) {
  const set = new Set(dates); let n = 0; const d = new Date();
  if (!set.has(d.toLocaleDateString("en-CA"))) d.setDate(d.getDate() - 1);
  while (set.has(d.toLocaleDateString("en-CA"))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
const tagClass = (v: string) => ({ high:"red", med:"yellow", low:"green", inboxfm:"purple", money:"green", content:"pink", college:"yellow", life:"blue",
  linkedin:"blue", reddit:"orange", x:"", sent:"blue", reply:"yellow", call:"purple", won:"green", lost:"red",
  active:"blue", paused:"yellow", done:"green", todo:"", doing:"yellow", cancelled:"red", income:"green", expense:"orange" } as Record<string,string>)[String(v).toLowerCase()] || "";
const Tag = ({ v }: { v: any }) => v ? <span className={`tag ${tagClass(String(v))}`}>{String(v)}</span> : null;
const Empty = ({ icon, text }: { icon: string; text: string }) =>
  <div className="empty"><span className="ico">{icon}</span>{text}</div>;

export default function Home() {
  const [page, setPage] = useState<PageId>("dashboard");
  const [sb, setSb] = useState<any>(null);
  const [expSum, setExpSum] = useState<any>(null);
  const [data, setData] = useState<Record<string, Doc[]>>({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [theme, setTheme] = useState<"light"|"dark">("light");
  const [sidebar, setSidebar] = useState(true); const [isMobile, setIsMobile] = useState(false);
  const [palette, setPalette] = useState(false);
  const [views, setViews] = useState<Record<string,string>>({ todos:"list", calendar:"month", notes:"gallery", content:"board", expenses:"table", money:"table", inboxfm:"gallery", goals:"board", journal:"list", subscriptions:"table", bookmarks:"gallery", contacts:"table", learning:"board", reminders:"list", habits:"list", projects:"gallery", tickets:"board", prs:"table" });
  const [search, setSearch] = useState<Record<string,string>>({});
  const [form, setForm] = useState<Record<string,any> | null>(null); // {col, id?, fields}
  const toastTimer = useRef<any>(null);

  const say = (m: string) => { setToast(m); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 2600); };

  const load = useCallback(async () => {
    try {
      const [s, es, ...rows] = await Promise.all([api("/api/scoreboard"), api("/api/expenses-summary"), ...COLS.map(c => api(`/api/${c}`))]);
      setSb(s); setExpSum(es);
      setData(Object.fromEntries(COLS.map((c, i) => [c, rows[i]])));
      setErr("");
    } catch { setErr("API offline — start it with: npm run dev:server  (port 5000), then retry."); }
    setLoading(false);
  }, []);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const saved = localStorage.getItem("lifeos-theme");
    const t = saved === "dark" || (!saved && matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
    setTheme(t); document.documentElement.dataset.theme = t;
    const mq = matchMedia("(max-width: 860px)"); setIsMobile(mq.matches); if (mq.matches) setSidebar(false);
    mq.addEventListener("change", e => setIsMobile(e.matches));
    const hash = location.hash.replace("#", "") as PageId;
    if (PAGES.some(p => p.id === hash)) setPage(hash);
  }, []);
  const toggleTheme = () => {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t); document.documentElement.dataset.theme = t; localStorage.setItem("lifeos-theme", t);
  };
  const go = (id: PageId) => { setPage(id); setForm(null); location.hash = id; const mq = matchMedia("(max-width: 860px)"); setIsMobile(mq.matches); if (mq.matches) setSidebar(false);
    mq.addEventListener("change", e => setIsMobile(e.matches)); scrollTo({ top: 0 }); };

  const create = async (col: string, body: any, msg = "Added") => { await post(`/api/${col}`, body); say(msg); await load(); };
  const update = async (col: string, id: string, body: any, msg = "Saved") => { await patch(`/api/${col}/${id}`, body); say(msg); await load(); };
  const remove = async (col: string, id: string) => { await del(`/api/${col}/${id}`); say("Deleted"); await load(); };
  const submitForm = async () => {
    if (!form) return;
    const { col, id, fields } = form;
    const body = { ...fields };
    for (const k of ["amount","limit","signups","activated","postsShipped","progress","mood","energy"]) if (body[k] !== undefined && body[k] !== "") body[k] = Number(body[k]);
    if (col === "tickets" && !id) {
      const r = await post("/api/tickets-create", body);
      say(r.sync === "synced" ? `GitHub issue #${r.github?.number} created 🎫` : "Ticket saved — pending GitHub sync ⏳");
      await load();
    } else if (id) await update(col, id, body); else await create(col, body);
    setForm(null);
  };
  const openForm = (col: string, fields: Record<string,any>, id?: string) => setForm({ col, fields, id });

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette(p => !p); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") { e.preventDefault(); setSidebar(s => !s); return; }
      if (e.key === "Escape") { setPalette(false); setForm(null); return; }
      if (typing) return;
      if (e.altKey && /^[1-9]$/.test(e.key)) { const p = PAGES[Number(e.key) - 1]; if (p) go(p.id); }
      if (e.key === "/") { e.preventDefault(); document.querySelector<HTMLInputElement>(".quick-add input")?.focus(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const meta = PAGES.find(p => p.id === page)!;
  const counts: Record<string, number> = {
    todos: (data.todos || []).filter(t => t.status !== "done").length,
    content: (data.content || []).filter(c => c.stage !== "posted").length,
    reminders: (data.reminders || []).filter(r => !r.done).length,
    expenses: (data.expenses || []).length,
  };
  const wide = ["content","calendar","expenses","goals","learning","tickets","projects","prs"].includes(page) && views[page] !== "list";

  return <div className="app">
    {sidebar && isMobile && <div className="scrim" onClick={() => setSidebar(false)} />}
    <aside className={`sidebar ${sidebar ? "" : "closed"}`} aria-label="Sidebar">
      <button className="workspace" onClick={() => go("dashboard")}>
        <span className="ws-avatar">M</span><span className="ws-name">Mihir&apos;s Life OS</span><span className="ws-chev">⌄</span>
      </button>
      <div className="side-actions">
        <button className="side-action" onClick={() => setPalette(true)}>🔍 Search<span className="kbd">Ctrl K</span></button>
        <button className="side-action" onClick={() => { go("journal"); openForm("journal", { title: "", date: todayStr(), mood: 4, energy: 4, wins: "", lessons: "", tomorrow: "" }); }}>✏️ New journal entry</button>
        <button className="side-action" onClick={toggleTheme}>{theme === "dark" ? "☀️ Light mode" : "🌙 Dark mode"}</button>
      </div>
      <div className="side-section">Favorites</div>
      <nav className="nav">{FAVORITES.map(id => { const p = PAGES.find(x => x.id === id)!;
        return <button key={id} className={`nav-item ${page === id ? "on" : ""}`} onClick={() => go(id)}>
          <span className="chev">›</span><span className="ico">{p.icon}</span>{p.label}
          {counts[id] ? <span className="count">{counts[id]}</span> : null}</button>; })}
      </nav>
      <div className="side-section">Private<button className="plus" title="New todo" onClick={() => go("todos")}>+</button></div>
      <nav className="nav">{PAGES.map(p =>
        <button key={p.id} className={`nav-item ${page === p.id ? "on" : ""}`} onClick={() => go(p.id)}>
          <span className="chev">›</span><span className="ico">{p.icon}</span>{p.label}
          {counts[p.id] ? <span className="count">{counts[p.id]}</span> : null}</button>)}
      </nav>
      <div className="side-foot">
        🔒 30-day lock-in{sb ? ` · Day ${sb.lockIn.day}/30` : ""}
        <div className="bar"><i style={{ width: `${sb ? (sb.lockIn.day / 30) * 100 : 0}%` }} /></div>
        20 Dec → 18 Jan · InboxFM + money
      </div>
    </aside>

    <div className="main">
      <header className="topbar">
        <button className="icon-btn" title="Toggle sidebar (Ctrl \\)" onClick={() => setSidebar(s => !s)}>☰</button>
        <nav className="crumbs"><span>Mihir&apos;s Life OS</span><span className="sep">/</span><b>{meta.icon} {meta.label}</b></nav>
        <div className="spacer" />
        <span className="edited">{loading ? "Loading…" : err ? "Offline" : "All changes saved"}</span>
        <button className="share-btn" onClick={() => { navigator.clipboard?.writeText(location.href); say("Link copied"); }}>Share</button>
        <button className="icon-btn" title="Toggle dark mode" onClick={toggleTheme}>{theme === "dark" ? "☀️" : "🌙"}</button>
        <button className="icon-btn" title="Search (Ctrl K)" onClick={() => setPalette(true)}>🔍</button>
      </header>

      <main className={`page ${wide ? "wide" : ""} fade-in`} key={page}>
        <div className="page-icon">{meta.icon}</div>
        <h1>{meta.label}</h1>
        <p className="page-sub">{meta.sub}</p>
        {err && <div className="error-banner">⚠️ {err}<button onClick={() => { setLoading(true); load(); }}>Retry</button></div>}
        {loading && !sb
          ? <div>{[70, 45, 85, 55, 65].map((w, i) => <div key={i} className="skel" style={{ width: w + "%" }} />)}</div>
          : <PageBody {...{ page, data, sb, expSum, views, setViews, search, setSearch, create, update, remove, openForm, go, say, load }} />}
        {form && <FormPanel form={form} setForm={setForm} onSubmit={submitForm} />}
      </main>
    </div>

    {palette && <Palette data={data} close={() => setPalette(false)} go={go} openForm={openForm} toggleTheme={toggleTheme} />}
    {toast && <div className="toast">{toast}</div>}
  </div>;
}

/* ---------------- Shared UI ---------------- */
function Toolbar({ views, page, setViews, options, search, setSearch, onNew, newLabel = "New" }: any) {
  const icons: Record<string,string> = { list:"☰", table:"▦", board:"▥", gallery:"▩", month:"🗓" };
  return <div className="db-toolbar">
    {options.map((o: string) => <button key={o} className={`view-tab ${views[page] === o ? "on" : ""}`}
      onClick={() => setViews((v: any) => ({ ...v, [page]: o }))}>{icons[o] || ""} {o[0].toUpperCase() + o.slice(1)}</button>)}
    <div className="db-tools">
      <label className="db-search">🔍<input placeholder="Search" value={search[page] || ""}
        onChange={e => setSearch((s: any) => ({ ...s, [page]: e.target.value }))} /></label>
      {onNew && <button className="new-btn" onClick={onNew}>{newLabel} ⌄</button>}
    </div>
  </div>;
}
const filtered = (rows: Doc[] = [], q = "") => !q ? rows : rows.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));

function QuickAdd({ placeholder, onAdd, go, openForm }: { placeholder: string; onAdd: (t: string) => void; go: any; openForm: any }) {
  const [v, setV] = useState(""); const [sel, setSel] = useState(0);
  const slash = v.startsWith("/");
  const items = [
    { icon: "✅", label: "Todo", desc: "Add a task for today", run: () => go("todos") },
    { icon: "💸", label: "Expense", desc: "Track money out (₹)", run: () => { go("expenses"); openForm("expenses", { title:"", amount:"", kind:"expense", category:"Food", currency:"INR", date: todayStr(), recurring:"none", note:"" }); } },
    { icon: "✍️", label: "Content idea", desc: "Idea with a clear take", run: () => go("content") },
    { icon: "📝", label: "Note", desc: "Capture a thought", run: () => go("notes") },
    { icon: "🌙", label: "Journal", desc: "Daily review entry", run: () => { go("journal"); openForm("journal", { title:"", date: todayStr(), mood:4, energy:4, wins:"", lessons:"", tomorrow:"" }); } },
    { icon: "⏰", label: "Reminder", desc: "Don't let it slip", run: () => go("reminders") },
  ].filter(i => i.label.toLowerCase().includes(v.slice(1).toLowerCase()));
  return <div className="quick-add"><span className="plus">+</span>
    <input value={v} placeholder={placeholder} aria-label={placeholder}
      onChange={e => { setV(e.target.value); setSel(0); }}
      onKeyDown={e => {
        if (slash && e.key === "ArrowDown") { e.preventDefault(); setSel(s => Math.min(s + 1, items.length - 1)); }
        else if (slash && e.key === "ArrowUp") { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
        else if (e.key === "Enter") {
          if (slash) { items[sel]?.run(); setV(""); }
          else if (v.trim()) { onAdd(v.trim()); setV(""); }
        }
      }} />
    <span className="faint small">Type <span className="kbd">/</span> for blocks · Enter to add</span>
    {slash && items.length > 0 && <div className="slash-menu"><div className="head">Basic blocks</div>
      {items.map((i, ix) => <button key={i.label} className={`slash-item ${ix === sel ? "sel" : ""}`}
        onMouseEnter={() => setSel(ix)} onClick={() => { i.run(); setV(""); }}>
        <span className="ico">{i.icon}</span><span><b>{i.label}</b><span>{i.desc}</span></span></button>)}
    </div>}
  </div>;
}

function Toggle({ title, children, defaultOpen = false }: any) {
  const [open, setOpen] = useState(defaultOpen);
  return <div className={`toggle ${open ? "open" : ""}`}>
    <button onClick={() => setOpen(!open)}><span className="tri">▶</span>{title}</button>
    {open && <div className="toggle-body">{children}</div>}
  </div>;
}

const FIELD_DEFS: Record<string, [string,string,string,(string[])?][]> = {
  todos: [["title","Title","text"],["project","Project","select",["life","inboxfm","money","content","college"]],["priority","Priority","select",["low","med","high"]],["status","Status","select",["todo","doing","done"]],["due","Due date","date"]],
  events: [["title","Title","text"],["start","Start","datetime-local"],["category","Category","select",["life","inboxfm","money","content","college"]],["note","Note","text"]],
  notes: [["title","Title","text"],["body","Body","textarea"],["tagsText","Tags (comma separated)","text"]],
  content: [["title","Title","text"],["take","The take","textarea"],["hook","Hook","text"],["platform","Platform","select",["linkedin","reddit","x"]],["stage","Stage","select",STAGES],["body","Draft body","textarea"]],
  habits: [["name","Habit","text"]],
  expenses: [["title","Title","text"],["amount","Amount (₹)","number"],["kind","Type","select",["expense","income"]],["category","Category","select",EXP_CATS],["date","Date","date"],["recurring","Recurring","select",["none","weekly","monthly","yearly"]],["note","Note","text"]],
  budgets: [["category","Category","select",EXP_CATS],["limit","Monthly limit (₹)","number"]],
  money: [["title","Title","text"],["stage","Stage","select",["sent","reply","call","won","lost"]],["amount","Amount","number"],["currency","Currency","select",["USD","INR"]],["kind","Kind","select",["proposal","job","invoice"]]],
  inboxfm: [["title","Snapshot label","text"],["signups","Signups","number"],["activated","Activated","number"],["postsShipped","Posts shipped","number"],["note","Note","text"]],
  goals: [["title","Title","text"],["kind","Kind","select",["goal","project"]],["status","Status","select",["active","paused","done"]],["progress","Progress %","number"],["target","Target","text"],["due","Due","date"],["project","Project","select",["life","inboxfm","money","content","college"]]],
  journal: [["title","Title","text"],["date","Date","date"],["mood","Mood 1–5","number"],["energy","Energy 1–5","number"],["wins","Wins","textarea"],["lessons","Lessons","textarea"],["tomorrow","Tomorrow","textarea"]],
  subscriptions: [["title","Name","text"],["amount","Amount (₹)","number"],["cycle","Cycle","select",["monthly","yearly"]],["nextRenewal","Next renewal","date"],["status","Status","select",["active","paused","cancelled"]],["category","Category","text"]],
  bookmarks: [["title","Title","text"],["url","URL","url"],["tag","Tag","text"],["note","Note","text"]],
  contacts: [["name","Name","text"],["role","Role / company","text"],["email","Email","email"],["link","Link","url"],["note","Note","text"]],
  learning: [["title","Title","text"],["source","Source","text"],["status","Status","select",["todo","doing","done"]],["progress","Progress %","number"],["note","Note","textarea"]],
  reminders: [["title","Title","text"],["due","Due","datetime-local"],["repeat","Repeat","select",["none","daily","weekly","monthly"]]],
  projects: [["title","Title","text"],["repo","GitHub repo (owner/name)","text"],["status","Status","select",["active","paused","done"]],["progress","Progress %","number"],["note","Note","textarea"]],
  tickets: [["title","Title","text"],["repo","GitHub repo (owner/name)","text"],["label","Label","text"],["priority","Priority","select",["low","med","high"]],["status","Status","select",["todo","doing","review","done"]],["body","Body","textarea"]],
};
function FormPanel({ form, setForm, onSubmit }: any) {
  const defs = FIELD_DEFS[form.col] || [["title","Title","text"]];
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, fields: { ...f.fields, [k]: v } }));
  const firstRef = useRef<HTMLInputElement>(null);
  useEffect(() => { firstRef.current?.focus(); }, []);
  const submit = (e: any) => {
    e.preventDefault();
    if (form.col === "notes" && form.fields.tagsText !== undefined)
      form.fields.tags = String(form.fields.tagsText).split(",").map((x: string) => x.trim()).filter(Boolean);
    if (form.col === "expenses") form.fields.currency = "INR";
    if (form.col === "subscriptions") form.fields.currency = "INR";
    onSubmit();
  };
  return <form className="inline-form fade-in" onSubmit={submit}>
    <h3>{form.id ? "Edit" : "New"} {form.col.replace(/s$/, "")}</h3>
    <div className="form-grid">
      {defs.map(([k, label, type, opts], i) => <div className="field" key={k}
        style={type === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
        <label>{label}</label>
        {type === "select"
          ? <select value={form.fields[k] ?? opts![0]} onChange={e => set(k, e.target.value)}>{opts!.map(o => <option key={o} value={o}>{o}</option>)}</select>
          : type === "textarea"
            ? <textarea rows={3} value={form.fields[k] ?? ""} onChange={e => set(k, e.target.value)} />
            : <input ref={i === 0 ? firstRef : undefined} type={type} required={i === 0}
                value={type === "datetime-local" ? String(form.fields[k] || "").slice(0, 16) : (form.fields[k] ?? "")}
                onChange={e => set(k, type === "datetime-local" && e.target.value ? new Date(e.target.value).toISOString() : e.target.value)} />}
      </div>)}
    </div>
    <div className="form-actions">
      <button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button>
      <button type="submit" className="btn primary">{form.id ? "Save changes" : "Create"}</button>
    </div>
  </form>;
}

function Palette({ data, close, go, openForm, toggleTheme }: any) {
  const [q, setQ] = useState(""); const [sel, setSel] = useState(0);
  const items = useMemo(() => {
    const base: any[] = [
      ...PAGES.map(p => ({ icon: p.icon, label: p.label, desc: "Page", run: () => go(p.id) })),
      { icon: "💸", label: "New expense", desc: "Action", run: () => { go("expenses"); openForm("expenses", { title:"", amount:"", kind:"expense", category:"Food", currency:"INR", date: todayStr(), recurring:"none", note:"" }); } },
      { icon: "🌙", label: "New journal entry", desc: "Action", run: () => { go("journal"); openForm("journal", { title:"", date: todayStr(), mood:4, energy:4, wins:"", lessons:"", tomorrow:"" }); } },
      { icon: "🌓", label: "Toggle dark mode", desc: "Action", run: toggleTheme },
      ...(data.todos || []).map((t: Doc) => ({ icon: "✅", label: t.title, desc: "Todo", run: () => go("todos") })),
      ...(data.notes || []).map((t: Doc) => ({ icon: "📝", label: t.title, desc: "Note", run: () => go("notes") })),
      ...(data.content || []).map((t: Doc) => ({ icon: "✍️", label: t.title, desc: `Content · ${t.stage}`, run: () => go("content") })),
      ...(data.bookmarks || []).map((t: Doc) => ({ icon: "🔖", label: t.title, desc: "Bookmark", run: () => go("bookmarks") })),
      ...(data.projects || []).map((t: Doc) => ({ icon: "🗂️", label: t.title, desc: `Project · ${t.repo || ""}`, run: () => go("projects") })),
      ...(data.tickets || []).map((t: Doc) => ({ icon: "🎫", label: t.title, desc: `Ticket · ${t.status}`, run: () => go("tickets") })),
      ...(data.goals || []).map((t: Doc) => ({ icon: "🎯", label: t.title, desc: "Goal", run: () => go("goals") })),
    ];
    return base.filter(i => (i.label + i.desc).toLowerCase().includes(q.toLowerCase())).slice(0, 14);
  }, [q, data]);
  return <div className="palette-scrim" onClick={close}>
    <div className="palette" onClick={e => e.stopPropagation()} role="dialog" aria-label="Search">
      <input autoFocus placeholder="Search or jump to…" value={q}
        onChange={e => { setQ(e.target.value); setSel(0); }}
        onKeyDown={e => {
          if (e.key === "ArrowDown") { e.preventDefault(); setSel(s => Math.min(s + 1, items.length - 1)); }
          if (e.key === "ArrowUp") { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
          if (e.key === "Enter" && items[sel]) { items[sel].run(); close(); }
        }} />
      <div className="palette-list">
        {items.length === 0 && <div className="empty">No results for “{q}”</div>}
        {items.map((i, ix) => <button key={ix} className={`palette-item ${ix === sel ? "sel" : ""}`}
          onMouseEnter={() => setSel(ix)} onClick={() => { i.run(); close(); }}>
          <span className="ico">{i.icon}</span><span><b>{i.label}</b><span>{i.desc}</span></span></button>)}
      </div>
      <div className="palette-foot"><span>↑↓ navigate</span><span>↵ open</span><span>esc close</span></div>
    </div>
  </div>;
}

function Board({ columns, rows, colOf, onMove, renderCard, onAdd }: any) {
  const [over, setOver] = useState("");
  return <div className="board">
    {columns.map((col: string) => {
      const items = rows.filter((r: Doc) => colOf(r) === col);
      return <div key={col} className={`board-col ${over === col ? "drag-over" : ""}`}
        onDragOver={e => { e.preventDefault(); setOver(col); }} onDragLeave={() => setOver("")}
        onDrop={e => { e.preventDefault(); setOver(""); const id = e.dataTransfer.getData("text/plain"); if (id) onMove(id, col); }}>
        <div className="board-head"><Tag v={col} /><span className="n">{items.length}</span>
          {onAdd && <button className="plus" title={`Add to ${col}`} onClick={() => onAdd(col)}>+</button>}</div>
        {items.map((r: Doc) => <div key={r.id} className="board-card" draggable
          onDragStart={e => e.dataTransfer.setData("text/plain", r.id)}>{renderCard(r, col)}</div>)}
        {items.length === 0 && <p className="faint small" style={{ padding: "4px 6px" }}>Drop cards here</p>}
      </div>;
    })}
  </div>;
}
const RowActions = ({ onEdit, onDelete }: any) => <span className="actions">
  {onEdit && <button className="mini-btn" title="Edit" onClick={onEdit}>✎</button>}
  {onDelete && <button className="mini-btn" title="Delete" onClick={onDelete}>🗑</button>}
</span>;
const Check = ({ done, onClick }: any) =>
  <button className={`check ${done ? "done" : ""}`} aria-label={done ? "Mark not done" : "Mark done"} onClick={onClick}>{done ? "✓" : ""}</button>;

/* ---------------- Pages ---------------- */
function PageBody(props: any) {
  const { page } = props;
  switch (page) {
    case "dashboard": return <Dashboard {...props} />;
    case "todos": return <Todos {...props} />;
    case "calendar": return <CalendarPage {...props} />;
    case "focus": return <FocusPage {...props} />;
    case "notes": return <Notes {...props} />;
    case "content": return <Content {...props} />;
    case "habits": return <Habits {...props} />;
    case "expenses": return <Expenses {...props} />;
    case "money": return <Money {...props} />;
    case "inboxfm": return <InboxFM {...props} />;
    case "goals": return <Goals {...props} />;
    case "journal": return <Journal {...props} />;
    case "subscriptions": return <Subscriptions {...props} />;
    case "bookmarks": return <Bookmarks {...props} />;
    case "contacts": return <Contacts {...props} />;
    case "learning": return <Learning {...props} />;
    case "reminders": return <Reminders {...props} />;
    case "projects": return <Projects {...props} />;
    case "tickets": return <Tickets {...props} />;
    case "prs": return <PRs {...props} />;
    default: return null;
  }
}
const Props = ({ items }: { items: [string, any][] }) =>
  <div className="props">{items.map(([k, v]) => <div className="prop" key={k}><span className="k">{k}</span><span className="v">{v}</span></div>)}</div>;

function Dashboard({ data, sb, go, update, openForm }: any) {
  if (!sb) return <Empty icon="🏠" text="Start the API to see your scoreboard." />;
  const todos = data.todos || [], habits = data.habits || [];
  const toggleTodo = (t: Doc) => update("todos", t.id, { status: t.status === "done" ? "todo" : "done" });
  const toggleHabit = (h: Doc) => { const t = todayStr(); const done = (h.doneDates || []).includes(t);
    update("habits", h.id, { doneDates: done ? h.doneDates.filter((d: string) => d !== t) : [...(h.doneDates || []), t] }); };
  return <>
    <Props items={[["🔒 Lock-in", `Day ${sb.lockIn.day} of 30`], ["📅 Window", "20 Dec 2026 → 18 Jan 2027"],
      ["🎯 Focus", "InboxFM growth + making money"], ["🌙 Journal today", sb.journalToday ? "Done" : "Not yet"]]} />
    <div className="callout yellow"><span className="ico">🔒</span><div>
      <b>Day {sb.lockIn.day}/30.</b> One InboxFM ship, one distribution rep, one money rep. Vanity metrics don&apos;t count.
      <div className="progress"><i style={{ width: `${(sb.lockIn.day / 30) * 100}%` }} /></div></div></div>
    <div className="stat-grid">
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("todos")}><span className="label">✅ Todos open</span><div className="num">{sb.todos.open}</div><span className="sub">{sb.todos.done} done</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("focus")}><span className="label">🍅 Focus today</span><div className="num">{sb.focusMinutesToday}m</div><span className="sub">logged sessions</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("expenses")}><span className="label">💸 Spent this month</span><div className="num">{inr(sb.expenses?.spent)}</div><span className="sub">balance {inr(sb.expenses?.balance)} · budget {inr(sb.expenses?.budgetTotal)}</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("money")}><span className="label">💼 Money replies</span><div className="num">{sb.money.replies}</div><span className="sub">{sb.money.entries} entries · earned {sb.money.earned}</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("content")}><span className="label">✍️ Content posted</span><div className="num">{sb.contentByStage.posted}</div><span className="sub">{STAGES.map(s => `${s} ${sb.contentByStage[s]}`).join(" · ")}</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("inboxfm")}><span className="label">📬 InboxFM activated</span><div className="num">{sb.inboxfm?.activated ?? 0}</div><span className="sub">signups {sb.inboxfm?.signups ?? 0} · posts {sb.inboxfm?.postsShipped ?? 0}</span></button>
    </div>
    <div className="columns">
      <section><h2 className="block-h">Due today</h2>
        {sb.todos.dueToday.length === 0 && <p className="muted">Nothing due today. Add one in Todos.</p>}
        {sb.todos.dueToday.map((t: Doc) => <div className="row" key={t.id}>
          <Check done={t.status === "done"} onClick={() => toggleTodo(t)} />
          <span className="grow">{t.title}</span><Tag v={t.project} /></div>)}
        <h2 className="block-h">Reminders due</h2>
        {(sb.remindersDue || []).length === 0 && <p className="muted">All clear.</p>}
        {(sb.remindersDue || []).map((r: Doc) => <div className="row" key={r.id}><span>⏰</span><span className="grow">{r.title}</span><span className="faint small">{fmtDate(r.due)}</span></div>)}
      </section>
      <section><h2 className="block-h">Habits</h2>
        {habits.map((h: Doc) => { const done = (h.doneDates || []).includes(todayStr());
          return <div className="row" key={h.id}><Check done={done} onClick={() => toggleHabit(h)} />
            <span className={`grow ${done ? "done-text" : ""}`}>{h.name}</span><span className="tag orange">🔥 {streak(h.doneDates)}</span></div>; })}
        <h2 className="block-h">Today&apos;s events</h2>
        {sb.eventsToday.length === 0 && <p className="muted">No events today.</p>}
        {sb.eventsToday.map((e: Doc) => <div className="row" key={e.id}><span className="grow">{e.title}</span><Tag v={e.category} /></div>)}
      </section>
      <section><h2 className="block-h">Goals</h2>
        {(data.goals || []).filter((g: Doc) => g.status === "active").map((g: Doc) =>
          <div key={g.id} style={{ padding: "6px 0" }}><div className="budget-meta"><span>{g.title}</span><span className="spacer" /><span className="muted">{g.progress || 0}%</span></div>
            <div className="progress"><i style={{ width: `${g.progress || 0}%` }} /></div></div>)}
        <h2 className="block-h">Subscriptions</h2>
        <p className="muted">{inr(sb.subscriptionsMonthly)}/month in recurring subscriptions. <button style={{ color: "var(--blue)" }} onClick={() => go("subscriptions")}>Review →</button></p>
        <button className="btn primary" onClick={() => { go("journal"); openForm("journal", { title: "", date: todayStr(), mood: 4, energy: 4, wins: "", lessons: "", tomorrow: "" }); }}>🌙 Write tonight&apos;s review</button>
      </section>
    </div>
    <hr className="divider" />
    <Toggle title="⌨️ Keyboard shortcuts">
      <p><span className="kbd">Ctrl K</span> search &nbsp; <span className="kbd">Ctrl \</span> sidebar &nbsp;
      <span className="kbd">/</span> quick add &nbsp; <span className="kbd">Alt 1–9</span> jump to page &nbsp; <span className="kbd">Esc</span> close</p>
    </Toggle>
    <Toggle title="🔒 Lock-in rules">
      <p>Scoreboards: activated users, posts shipped, proposals sent, replies, first paid job. Drafting only for LinkedIn/Reddit — Mihir posts. Real numbers only, everywhere.</p>
    </Toggle>
  </>;
}

function Todos(props: any) {
  const { data, create, update, remove, openForm, go } = props;
  const rows = filtered(data.todos, props.search.todos);
  const toggle = (t: Doc) => update("todos", t.id, { status: t.status === "done" ? "todo" : "done" });
  const row = (t: Doc) => <div className="row" key={t.id}>
    <Check done={t.status === "done"} onClick={() => toggle(t)} />
    <span className={`grow ${t.status === "done" ? "done-text" : ""}`}>{t.title}</span>
    <Tag v={t.project} /><Tag v={t.priority} />
    <span className="faint small">{t.due ? fmtDate(t.due) : ""}</span>
    <RowActions onEdit={() => openForm("todos", { ...t, due: String(t.due || "").slice(0, 10) }, t.id)} onDelete={() => remove("todos", t.id)} />
  </div>;
  return <>
    <Props items={[["✅ Open", rows.filter((t: Doc) => t.status !== "done").length], ["✔️ Done", rows.filter((t: Doc) => t.status === "done").length]]} />
    <Toolbar {...props} page="todos" options={["list", "table", "board"]} newLabel="New todo"
      onNew={() => openForm("todos", { title: "", project: "life", priority: "med", status: "todo", due: todayStr() })} />
    <QuickAdd placeholder="New todo…  (type / for blocks)" go={go} openForm={openForm}
      onAdd={t => create("todos", { title: t, status: "todo", priority: "med", project: "life", due: new Date().toISOString() })} />
    {rows.length === 0 && <Empty icon="✅" text="No todos. Add your first one above." />}
    {props.views.todos === "list" && rows.map(row)}
    {props.views.todos === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>✓</th><th>Title</th><th>Project</th><th>Priority</th><th>Status</th><th>Due</th><th></th></tr></thead>
      <tbody>{rows.map((t: Doc) => <tr key={t.id}><td><Check done={t.status === "done"} onClick={() => toggle(t)} /></td>
        <td className={t.status === "done" ? "done-text" : ""}>{t.title}</td><td><Tag v={t.project} /></td>
        <td><Tag v={t.priority} /></td><td><Tag v={t.status} /></td><td className="muted">{fmtDate(t.due)}</td>
        <td><RowActions onEdit={() => openForm("todos", { ...t, due: String(t.due || "").slice(0, 10) }, t.id)} onDelete={() => remove("todos", t.id)} /></td></tr>)}</tbody></table></div>}
    {props.views.todos === "board" && <Board columns={["todo", "doing", "done"]} rows={rows}
      colOf={(t: Doc) => t.status || "todo"} onMove={(id: string, col: string) => update("todos", id, { status: col }, "Moved")}
      onAdd={(col: string) => openForm("todos", { title: "", project: "life", priority: "med", status: col, due: todayStr() })}
      renderCard={(t: Doc) => <><b className={t.status === "done" ? "done-text" : ""}>{t.title}</b>
        <div className="foot"><Tag v={t.project} /><Tag v={t.priority} /><span className="spacer" />
        <button className="mini-btn" onClick={() => remove("todos", t.id)}>🗑</button></div></>} />}
  </>;
}

function CalendarPage(props: any) {
  const { data, create, remove, openForm, go } = props;
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const events = filtered(data.events, props.search.calendar);
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const firstDow = (new Date(y, m, 1).getDay() + 6) % 7; // Monday start
  const days = new Date(y, m + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(firstDow).fill(null), ...Array.from({ length: days }, (_, i) => new Date(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const onDay = (d: Date) => events.filter((e: Doc) => new Date(e.start).toLocaleDateString("en-CA") === d.toLocaleDateString("en-CA"));
  const addOn = (d: Date) => openForm("events", { title: "", start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9).toISOString(), category: "life", note: "" });
  return <>
    <Props items={[["🗓️ Events", events.length], ["📅 This month", events.filter((e: Doc) => String(e.start).slice(0, 7) === `${y}-${String(m + 1).padStart(2, "0")}`).length]]} />
    <Toolbar {...props} page="calendar" options={["month", "list"]} newLabel="New event"
      onNew={() => openForm("events", { title: "", start: new Date().toISOString(), category: "life", note: "" })} />
    <QuickAdd placeholder="New event today…" go={go} openForm={openForm}
      onAdd={t => create("events", { title: t, start: new Date().toISOString(), category: "life" })} />
    {props.views.calendar === "month" && <>
      <div className="cal-head">
        <h3>{cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3>
        <div className="spacer" style={{ flex: 1 }} />
        <button className="tool-btn" onClick={() => setCursor(new Date(y, m - 1, 1))}>‹ Prev</button>
        <button className="tool-btn" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</button>
        <button className="tool-btn" onClick={() => setCursor(new Date(y, m + 1, 1))}>Next ›</button>
      </div>
      <div className="cal-grid">
        {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => <div key={d} className="cal-dow">{d}</div>)}
        {cells.map((d, i) => d
          ? <div key={i} className={`cal-day ${d.toLocaleDateString("en-CA") === todayStr() ? "today" : ""}`} onClick={() => addOn(d)} title="Click to add event">
              <span className="dnum">{d.getDate()}</span><span className="add-hint">+</span>
              {onDay(d).slice(0, 3).map((e: Doc) => <div key={e.id} className={`cal-ev ${e.category || ""}`} title={e.title}>{e.title}</div>)}
              {onDay(d).length > 3 && <div className="faint small">+{onDay(d).length - 3} more</div>}
            </div>
          : <div key={i} className="cal-day out" />)}
      </div></>}
    {props.views.calendar === "list" && <>
      {events.length === 0 && <Empty icon="🗓️" text="No events yet." />}
      {events.slice().sort((a: Doc, b: Doc) => String(a.start).localeCompare(String(b.start))).map((e: Doc) =>
        <div className="row" key={e.id}><span className="grow">{e.title}<span className="sub">{fmtTime(e.start)}{e.note ? ` · ${e.note}` : ""}</span></span>
          <Tag v={e.category} />
          <RowActions onEdit={() => openForm("events", { ...e }, e.id)} onDelete={() => remove("events", e.id)} /></div>)}
    </>}
  </>;
}

function FocusPage({ data, create }: any) {
  const [mins, setMins] = useState(25); const [left, setLeft] = useState(25 * 60);
  const [run, setRun] = useState(false); const [label, setLabel] = useState("");
  const sessions: Doc[] = data.focus || [];
  const log = useCallback((m: number) => { if (m > 0) create("focus", { minutes: m, label: label || "focus" }, `Logged ${m}m focus 🍅`); }, [label]);
  useEffect(() => {
    if (!run) return;
    const id = setInterval(() => setLeft(s => {
      if (s <= 1) { setRun(false); log(mins); return mins * 60; }
      return s - 1;
    }), 1000);
    return () => clearInterval(id);
  }, [run, mins, log]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0"), ss = String(left % 60).padStart(2, "0");
  const R = 128, C = 2 * Math.PI * R, frac = left / (mins * 60);
  const todayMins = sessions.filter(s => String(s.createdAt).slice(0, 10) === todayStr()).reduce((a, s) => a + Number(s.minutes || 0), 0);
  return <>
    <Props items={[["🍅 Today", `${todayMins}m`], ["📈 Sessions", sessions.length],
      ["⏱️ Total", `${sessions.reduce((a, s) => a + Number(s.minutes || 0), 0)}m`]]} />
    <div className="focus-wrap">
      <div className="seg">{[15, 25, 50].map(m =>
        <button key={m} className={mins === m ? "on" : ""} onClick={() => { setMins(m); setLeft(m * 60); setRun(false); }}>{m} min</button>)}</div>
      <div className="focus-ring">
        <svg width="280" height="280"><circle className="track" cx="140" cy="140" r={R} fill="none" strokeWidth="8" />
          <circle className="arc" cx="140" cy="140" r={R} fill="none" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - frac)} /></svg>
        <div className="timer">{mm}:{ss}</div>
      </div>
      <div className="quick-add" style={{ maxWidth: 420, margin: "0 auto" }}>
        <span>🎯</span><input value={label} onChange={e => setLabel(e.target.value)} placeholder="What are you focusing on?" /></div>
      <div className="focus-controls">
        <button className="big-btn" onClick={() => setRun(!run)}>{run ? "Pause" : left < mins * 60 ? "Resume" : "Start focus"}</button>
        <button className="btn ghost" onClick={() => { setRun(false); setLeft(mins * 60); }}>Reset</button>
        <button className="btn ghost" onClick={() => log(Math.max(1, Math.round((mins * 60 - left) / 60)))}>Log elapsed</button>
      </div>
    </div>
    <h2 className="block-h">Sessions</h2>
    {sessions.length === 0 && <Empty icon="🍅" text="No sessions logged yet. Start your first pomodoro." />}
    {sessions.slice().reverse().map(s => <div className="row" key={s.id}>
      <span className="grow">{s.label || "focus"}<span className="sub">{fmtTime(s.createdAt)}</span></span>
      <span className="tag green">{s.minutes}m</span></div>)}
  </>;
}

function Notes(props: any) {
  const { data, create, update, remove, openForm, go } = props;
  const rows = filtered(data.notes, props.search.notes).slice().sort((a: Doc, b: Doc) => Number(b.pinned || 0) - Number(a.pinned || 0));
  const covers = ["blue", "green", "yellow", "purple", "pink", ""];
  return <>
    <Props items={[["📝 Notes", rows.length], ["📌 Pinned", rows.filter((n: Doc) => n.pinned).length]]} />
    <Toolbar {...props} page="notes" options={["gallery", "list", "table"]} newLabel="New note"
      onNew={() => openForm("notes", { title: "", body: "", tagsText: "" })} />
    <QuickAdd placeholder="New note title…" go={go} openForm={openForm}
      onAdd={t => create("notes", { title: t, body: "", tags: [] })} />
    {rows.length === 0 && <Empty icon="📝" text="No notes match. Capture the first thought." />}
    {props.views.notes === "gallery" && <div className="gallery">{rows.map((n: Doc, i: number) =>
      <div className="g-card" key={n.id}><div className={`g-cover ${covers[i % covers.length]}`}>{n.pinned ? "📌" : "📝"}</div>
        <div className="g-body"><b>{n.title}</b><p>{n.body || "Empty note"}</p>
          <div className="foot" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(n.tags || []).map((t: string) => <Tag key={t} v={t} />)}<span style={{ flex: 1 }} />
            <button className="mini-btn" title="Pin" onClick={() => update("notes", n.id, { pinned: !n.pinned })}>📌</button>
            <RowActions onEdit={() => openForm("notes", { ...n, tagsText: (n.tags || []).join(", ") }, n.id)} onDelete={() => remove("notes", n.id)} />
          </div></div></div>)}</div>}
    {props.views.notes === "list" && rows.map((n: Doc) => <div className="row" key={n.id}>
      <span>{n.pinned ? "📌" : "📝"}</span>
      <span className="grow">{n.title}<span className="sub">{n.body}</span></span>
      {(n.tags || []).map((t: string) => <Tag key={t} v={t} />)}
      <RowActions onEdit={() => openForm("notes", { ...n, tagsText: (n.tags || []).join(", ") }, n.id)} onDelete={() => remove("notes", n.id)} /></div>)}
    {props.views.notes === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>Title</th><th>Body</th><th>Tags</th><th>Created</th><th></th></tr></thead>
      <tbody>{rows.map((n: Doc) => <tr key={n.id}><td><b>{n.pinned ? "📌 " : ""}{n.title}</b></td>
        <td className="muted">{String(n.body || "").slice(0, 80)}</td>
        <td>{(n.tags || []).map((t: string) => <Tag key={t} v={t} />)}</td><td className="muted">{fmtDate(n.createdAt)}</td>
        <td><RowActions onEdit={() => openForm("notes", { ...n, tagsText: (n.tags || []).join(", ") }, n.id)} onDelete={() => remove("notes", n.id)} /></td></tr>)}</tbody></table></div>}
  </>;
}

function Content(props: any) {
  const { data, create, update, remove, openForm, go } = props;
  const rows = filtered(data.content, props.search.content);
  const move = (c: Doc, dir: number) => { const i = STAGES.indexOf(c.stage) + dir;
    if (i >= 0 && i < STAGES.length) update("content", c.id, { stage: STAGES[i] }, `Moved to ${STAGES[i]}`); };
  const card = (c: Doc) => <>
    <b>{c.title}</b>{c.take && <p>“{c.take}”</p>}{c.hook && <p className="faint">Hook: {c.hook}</p>}
    <div className="foot"><Tag v={c.platform} /><span className="spacer" />
      <button className="mini-btn" title="Move back" onClick={() => move(c, -1)}>‹</button>
      <button className="mini-btn" title="Move next" onClick={() => move(c, 1)}>›</button>
      <RowActions onEdit={() => openForm("content", { ...c }, c.id)} onDelete={() => remove("content", c.id)} /></div></>;
  return <>
    <Props items={STAGES.map(s => [s[0].toUpperCase() + s.slice(1), rows.filter((c: Doc) => c.stage === s).length] as [string, any])} />
    <div className="callout"><span className="ico">💡</span><div>Take first, raw, unfiltered. Drafting only — Mihir posts. No invented stories, no motivational fluff.</div></div>
    <Toolbar {...props} page="content" options={["board", "table", "gallery"]} newLabel="New idea"
      onNew={() => openForm("content", { title: "", take: "", hook: "", platform: "linkedin", stage: "idea", body: "" })} />
    <QuickAdd placeholder="New content idea…" go={go} openForm={openForm}
      onAdd={t => create("content", { title: t, take: "", platform: "linkedin", stage: "idea" })} />
    {props.views.content === "board" && <Board columns={STAGES} rows={rows} colOf={(c: Doc) => c.stage || "idea"}
      onMove={(id: string, col: string) => update("content", id, { stage: col }, `Moved to ${col}`)}
      onAdd={(col: string) => openForm("content", { title: "", take: "", hook: "", platform: "linkedin", stage: col, body: "" })}
      renderCard={card} />}
    {props.views.content === "table" && <div className="table-wrap"><table className="db">
      <thead><tr><th>Title</th><th>Take</th><th>Platform</th><th>Stage</th><th></th></tr></thead>
      <tbody>{rows.map((c: Doc) => <tr key={c.id}><td><b>{c.title}</b></td><td className="muted">{c.take}</td>
        <td><Tag v={c.platform} /></td><td><Tag v={c.stage} /></td>
        <td><RowActions onEdit={() => openForm("content", { ...c }, c.id)} onDelete={() => remove("content", c.id)} /></td></tr>)}</tbody></table></div>}
    {props.views.content === "gallery" && <div className="gallery">{rows.map((c: Doc) =>
      <div className="g-card" key={c.id}><div className="g-cover pink">✍️</div><div className="g-body">{card(c)}</div></div>)}</div>}
    {rows.length === 0 && <Empty icon="✍️" text="No content yet. Drop the first idea." />}
  </>;
}

function Habits(props: any) {
  const { data, create, update, remove, openForm, go } = props;
  const rows = filtered(data.habits, props.search.habits);
  const toggle = (h: Doc) => { const t = todayStr(); const done = (h.doneDates || []).includes(t);
    update("habits", h.id, { doneDates: done ? h.doneDates.filter((d: string) => d !== t) : [...(h.doneDates || []), t] }); };
  const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d.toLocaleDateString("en-CA"); });
  return <>
    <Props items={[["🔥 Habits", rows.length], ["✅ Done today", rows.filter((h: Doc) => (h.doneDates || []).includes(todayStr())).length]]} />
    <Toolbar {...props} page="habits" options={["list", "table"]} newLabel="New habit"
      onNew={() => openForm("habits", { name: "" })} />
    <QuickAdd placeholder="New habit…" go={go} openForm={openForm} onAdd={t => create("habits", { name: t, doneDates: [] })} />
    {rows.length === 0 && <Empty icon="🔥" text="No habits yet." />}
    {props.views.habits === "list" && rows.map((h: Doc) => { const done = (h.doneDates || []).includes(todayStr());
      return <div className="row" key={h.id}><Check done={done} onClick={() => toggle(h)} />
        <span className={`grow ${done ? "done-text" : ""}`}>{h.name}</span>
        <span>{last7.map(d => <span key={d} title={d} style={{ opacity: (h.doneDates || []).includes(d) ? 1 : .25 }}>●</span>)}</span>
        <span className="tag orange">🔥 {streak(h.doneDates)} day streak</span>
        <RowActions onDelete={() => remove("habits", h.id)} /></div>; })}
    {props.views.habits === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>✓</th><th>Habit</th><th>Streak</th><th>Total days</th><th></th></tr></thead>
      <tbody>{rows.map((h: Doc) => <tr key={h.id}><td><Check done={(h.doneDates || []).includes(todayStr())} onClick={() => toggle(h)} /></td>
        <td>{h.name}</td><td>🔥 {streak(h.doneDates)}</td><td>{(h.doneDates || []).length}</td>
        <td><RowActions onDelete={() => remove("habits", h.id)} /></td></tr>)}</tbody></table></div>}
  </>;
}

function Expenses(props: any) {
  const { data, expSum, create, update, remove, openForm, go } = props;
  const [kindF, setKindF] = useState("all"); const [catF, setCatF] = useState("all"); const [month, setMonth] = useState(todayStr().slice(0, 7));
  const all: Doc[] = data.expenses || [];
  const rows = filtered(all, props.search.expenses)
    .filter(e => (kindF === "all" || e.kind === kindF) && (catF === "all" || e.category === catF) && String(e.date || e.createdAt).slice(0, 7) === month)
    .slice().sort((a, b) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
  const spent = rows.filter(e => e.kind !== "income").reduce((s, e) => s + Number(e.amount || 0), 0);
  const income = rows.filter(e => e.kind === "income").reduce((s, e) => s + Number(e.amount || 0), 0);
  const byCat = useMemo(() => { const m: Record<string, number> = {};
    for (const e of all.filter(x => x.kind !== "income" && String(x.date || x.createdAt).slice(0, 7) === month))
      m[e.category || "Other"] = (m[e.category || "Other"] || 0) + Number(e.amount || 0);
    return Object.entries(m).sort((a, b) => b[1] - a[1]); }, [all, month]);
  const maxCat = Math.max(1, ...byCat.map(([, v]) => v));
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i));
    const key = d.toLocaleDateString("en-CA");
    return { key, label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      spent: all.filter(e => e.kind !== "income" && String(e.date || e.createdAt).slice(0, 10) === key).reduce((s, e) => s + Number(e.amount || 0), 0) }; });
  const maxDay = Math.max(1, ...days.map(d => d.spent));
  const budgets: Doc[] = data.budgets || [];
  const budgetTotal = budgets.reduce((s, b) => s + Number(b.limit || 0), 0);
  const recurring = all.filter(e => e.recurring && e.recurring !== "none");
  const newExp = (kind = "expense") => openForm("expenses", { title: "", amount: "", kind, category: kind === "income" ? "Freelance" : "Food", currency: "INR", date: todayStr(), recurring: "none", note: "" });
  return <>
    <Props items={[["💸 Month", month], ["🧾 Entries", rows.length], ["🔁 Recurring", recurring.length], ["💱 Currency", "INR (₹)"]]} />
    <div className="stat-grid">
      <div className="stat"><span className="label">💰 Balance (month)</span><div className="num">{inr(income - spent)}</div><span className="sub">all-time {inr(expSum?.allTimeBalance)}</span></div>
      <div className="stat"><span className="label">📥 Income</span><div className="num" style={{ color: "var(--green)" }}>{inr(income)}</div><span className="sub">this month</span></div>
      <div className="stat"><span className="label">📤 Spent</span><div className="num">{inr(spent)}</div><span className="sub">of {inr(budgetTotal)} budget</span>
        <div className="progress"><i style={{ width: `${budgetTotal ? Math.min(100, spent / budgetTotal * 100) : 0}%`, background: spent > budgetTotal && budgetTotal ? "var(--red)" : "var(--blue)" }} /></div></div>
      <div className="stat"><span className="label">🎯 Budget left</span><div className="num">{inr(budgetTotal - spent)}</div><span className="sub">{budgetTotal ? Math.round(spent / budgetTotal * 100) : 0}% used</span></div>
    </div>
    <Toolbar {...props} page="expenses" options={["table", "list"]} newLabel="New expense" onNew={() => newExp()} />
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0", alignItems: "center" }}>
      <input type="month" value={month} onChange={e => setMonth(e.target.value)}
        style={{ border: "1px solid var(--border)", borderRadius: 6, padding: "5px 9px", background: "var(--bg)" }} />
      <div className="seg">{["all", "expense", "income"].map(k =>
        <button key={k} className={kindF === k ? "on" : ""} onClick={() => setKindF(k)}>{k}</button>)}</div>
      <select value={catF} onChange={e => setCatF(e.target.value)}
        style={{ border: "1px solid var(--border)", borderRadius: 6, padding: "6px 9px", background: "var(--bg)" }}>
        <option value="all">All categories</option>{EXP_CATS.map(c => <option key={c}>{c}</option>)}</select>
      <button className="btn ghost" onClick={() => newExp("income")}>+ Income</button>
    </div>
    <QuickAdd placeholder="Quick expense title… (amount in form via New)" go={go} openForm={openForm}
      onAdd={t => openForm("expenses", { title: t, amount: "", kind: "expense", category: "Food", currency: "INR", date: todayStr(), recurring: "none", note: "" })} />
    {rows.length === 0 && <Empty icon="💸" text="No entries this month. Add your first expense — chai counts." />}
    {props.views.expenses === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Recurring</th><th style={{ textAlign: "right" }}>Amount</th><th></th></tr></thead>
      <tbody>{rows.map(e => <tr key={e.id}><td><b>{e.title}</b>{e.note ? <span className="sub muted" style={{ display: "block", fontSize: 12.5 }}>{e.note}</span> : null}</td>
        <td><span className="tag" style={{ background: "var(--gray-bg)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: CAT_COLORS[e.category] || "#787774", display: "inline-block" }} />{e.category}</span></td>
        <td className="muted">{fmtDate(e.date || e.createdAt)}</td>
        <td>{e.recurring && e.recurring !== "none" ? <Tag v={e.recurring} /> : <span className="faint">—</span>}</td>
        <td style={{ textAlign: "right" }} className={e.kind === "income" ? "amount-pos" : "amount-neg"}>{e.kind === "income" ? "+" : "−"}{inr(e.amount)}</td>
        <td><RowActions onEdit={() => openForm("expenses", { ...e, date: String(e.date || e.createdAt).slice(0, 10) }, e.id)} onDelete={() => remove("expenses", e.id)} /></td></tr>)}</tbody></table></div>}
    {props.views.expenses === "list" && rows.map(e => <div className="row" key={e.id}>
      <span>{e.kind === "income" ? "📥" : "📤"}</span>
      <span className="grow">{e.title}<span className="sub">{e.category} · {fmtDate(e.date || e.createdAt)}{e.recurring && e.recurring !== "none" ? ` · 🔁 ${e.recurring}` : ""}</span></span>
      <span className={e.kind === "income" ? "amount-pos" : "amount-neg"}>{e.kind === "income" ? "+" : "−"}{inr(e.amount)}</span>
      <RowActions onEdit={() => openForm("expenses", { ...e, date: String(e.date || e.createdAt).slice(0, 10) }, e.id)} onDelete={() => remove("expenses", e.id)} /></div>)}

    <div className="columns">
      <section><h2 className="block-h">Spend by category</h2>
        {byCat.length === 0 && <p className="muted">No spend yet this month.</p>}
        {byCat.map(([cat, v]) => <div className="bar-row" key={cat}><span>{cat}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${v / maxCat * 100}%`, background: CAT_COLORS[cat] || "#787774" }} /></div>
          <span style={{ textAlign: "right", fontWeight: 600 }}>{inr(v)}</span></div>)}
        <h2 className="block-h">Daily spend · last 14 days</h2>
        <div className="trend">{days.map(d => <div className="col" key={d.key} title={`${d.label}: ${inr(d.spent)}`}>
          <div className="colbar" style={{ height: `${Math.max(2, d.spent / maxDay * 100)}px` }} />
          <span className="collab">{d.label.split(" ")[0]}</span></div>)}</div>
      </section>
      <section><h2 className="block-h">Monthly budgets</h2>
        {budgets.map(b => { const spentCat = byCat.find(([c]) => c === b.category)?.[1] || 0;
          const pct = b.limit ? spentCat / b.limit * 100 : 0;
          return <div className="budget-row" key={b.id}>
            <div className="budget-meta"><span style={{ width: 10, height: 10, borderRadius: 3, background: CAT_COLORS[b.category] || "#787774", display: "inline-block" }} />
              <b style={{ fontWeight: 600 }}>{b.category}</b><span className="spacer" />
              <span className="muted">{inr(spentCat)} / {inr(b.limit)}</span>
              <RowActions onEdit={() => openForm("budgets", { ...b }, b.id)} onDelete={() => remove("budgets", b.id)} /></div>
            <div className="progress"><i style={{ width: `${Math.min(100, pct)}%`, background: pct > 100 ? "var(--red)" : pct > 80 ? "var(--orange)" : "var(--green)" }} /></div>
            {pct > 100 && <span className="small" style={{ color: "var(--red)" }}>Over budget by {inr(spentCat - b.limit)}</span>}
          </div>; })}
        <button className="tool-btn" style={{ marginTop: 8 }} onClick={() => openForm("budgets", { category: "Other", limit: "" })}>+ Add budget</button>
        <h2 className="block-h">Recurring</h2>
        {recurring.length === 0 && <p className="muted">No recurring expenses marked yet.</p>}
        {recurring.map(e => <div className="row" key={e.id}><span>🔁</span>
          <span className="grow">{e.title}<span className="sub">{e.recurring} · {e.category}</span></span>
          <span className="amount-neg">−{inr(e.amount)}</span></div>)}
      </section>
    </div>
  </>;
}

function GenericBoard(props: any) {
  const { col, columns, colOf, titleOf, subOf, tagsOf, newFields, emptyIcon, emptyText, options = ["board", "table", "list"] } = props;
  const rows = filtered(props.data[col], props.search[col]);
  const view = props.views[col];
  const card = (r: Doc) => <><b>{titleOf(r)}</b>{subOf?.(r) && <p>{subOf(r)}</p>}
    {r.progress !== undefined && <div className="progress" style={{ margin: "8px 0" }}><i style={{ width: `${r.progress || 0}%` }} /></div>}
    <div className="foot">{(tagsOf?.(r) || []).map((t: any, i: number) => <Tag key={i} v={t} />)}<span className="spacer" />
      <RowActions onEdit={() => props.openForm(col, { ...r }, r.id)} onDelete={() => props.remove(col, r.id)} /></div></>;
  return <>
    <Toolbar {...props} page={col} options={options} newLabel={`New ${col.replace(/s$/, "")}`}
      onNew={() => props.openForm(col, newFields)} />
    <QuickAdd placeholder={`New ${col.replace(/s$/, "")}…`} go={props.go} openForm={props.openForm}
      onAdd={t => props.create(col, { ...newFields, title: t, name: t })} />
    {rows.length === 0 && <Empty icon={emptyIcon} text={emptyText} />}
    {view === "board" && rows.length > 0 && <Board columns={columns} rows={rows} colOf={colOf}
      onMove={(id: string, c: string) => props.update(col, id, { status: c, stage: c }, "Moved")}
      onAdd={(c: string) => props.openForm(col, { ...newFields, status: c, stage: c })} renderCard={card} />}
    {view === "gallery" && <div className="gallery">{rows.map((r: Doc) =>
      <div className="g-card" key={r.id}><div className="g-cover">{emptyIcon}</div><div className="g-body">{card(r)}</div></div>)}</div>}
    {(view === "list" || view === "table") && rows.map((r: Doc) => <div className="row" key={r.id}>
      <span className="grow">{titleOf(r)}{subOf?.(r) && <span className="sub">{subOf(r)}</span>}</span>
      {(tagsOf?.(r) || []).map((t: any, i: number) => <Tag key={i} v={t} />)}
      <RowActions onEdit={() => props.openForm(col, { ...r }, r.id)} onDelete={() => props.remove(col, r.id)} /></div>)}
  </>;
}

const Money = (p: any) => <>
  <Props items={[["💼 Entries", (p.data.money || []).length],
    ["📥 Replies+", (p.data.money || []).filter((m: Doc) => ["reply","call","won"].includes(m.stage)).length],
    ["🏆 Won", (p.data.money || []).filter((m: Doc) => m.stage === "won").length]]} />
  <GenericBoard {...p} col="money" columns={["sent","reply","call","won","lost"]} colOf={(r: Doc) => r.stage || "sent"}
    titleOf={(r: Doc) => r.title} subOf={(r: Doc) => r.amount ? `${r.amount} ${r.currency || "USD"}` : "No amount yet"}
    tagsOf={(r: Doc) => [r.kind]} newFields={{ title:"", stage:"sent", amount:0, currency:"USD", kind:"proposal" }}
    emptyIcon="💼" emptyText="No money entries yet. First proposal goes here." /></>;

const InboxFM = (p: any) => { const rows = p.data.inboxfm || []; const last = rows[rows.length - 1] || {};
  return <>
    <Props items={[["📬 Signups", last.signups ?? 0], ["⚡ Activated", last.activated ?? 0], ["✍️ Posts shipped", last.postsShipped ?? 0]]} />
    <div className="callout blue"><span className="ico">📬</span><div>Hear what changed. Tap what&apos;s next. Keep the final say. Numbers here are entered manually — real only.</div></div>
    <GenericBoard {...p} col="inboxfm" columns={[]} options={["gallery", "list"]} colOf={() => ""}
      titleOf={(r: Doc) => r.title} subOf={(r: Doc) => `signups ${r.signups ?? 0} · activated ${r.activated ?? 0} · posts ${r.postsShipped ?? 0}${r.note ? ` · ${r.note}` : ""}`}
      tagsOf={() => []} newFields={{ title:"", signups:0, activated:0, postsShipped:0, note:"" }}
      emptyIcon="📬" emptyText="No snapshots yet." /></>; };

const Goals = (p: any) => <>
  <Props items={[["🎯 Active", (p.data.goals || []).filter((g: Doc) => g.status === "active").length],
    ["✔️ Done", (p.data.goals || []).filter((g: Doc) => g.status === "done").length]]} />
  <GenericBoard {...p} col="goals" columns={["active","paused","done"]} colOf={(r: Doc) => r.status || "active"}
    titleOf={(r: Doc) => r.title} subOf={(r: Doc) => [r.target, r.due ? `due ${fmtDate(r.due)}` : ""].filter(Boolean).join(" · ")}
    tagsOf={(r: Doc) => [r.kind, r.project]} newFields={{ title:"", kind:"goal", status:"active", progress:0, target:"", due:"", project:"life" }}
    emptyIcon="🎯" emptyText="No goals yet. Set the 30-day targets." /></>;

function Journal(props: any) {
  const rows = filtered(props.data.journal, props.search.journal).slice()
    .sort((a: Doc, b: Doc) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
  return <>
    <Props items={[["🌙 Entries", rows.length], ["📅 Today", rows.some((j: Doc) => String(j.date).slice(0,10) === todayStr()) ? "Written" : "Pending"]]} />
    <Toolbar {...props} page="journal" options={["list", "gallery"]} newLabel="New entry"
      onNew={() => props.openForm("journal", { title:"", date: todayStr(), mood:4, energy:4, wins:"", lessons:"", tomorrow:"" })} />
    {rows.length === 0 && <Empty icon="🌙" text="No journal entries. Tonight's review is day one." />}
    {props.views.journal === "list" && rows.map((j: Doc) => <div className="note-editor" key={j.id}>
      <div className="budget-meta"><b style={{ fontSize: 18 }}>{j.title || fmtDate(j.date)}</b><span className="faint">{fmtDate(j.date)}</span>
        <span className="spacer" /><Tag v={`mood ${j.mood ?? "—"}/5`} /><Tag v={`energy ${j.energy ?? "—"}/5`} />
        <RowActions onEdit={() => props.openForm("journal", { ...j, date: String(j.date || "").slice(0,10) }, j.id)} onDelete={() => props.remove("journal", j.id)} /></div>
      {j.wins && <p><b>🏆 Wins</b><br />{j.wins}</p>}
      {j.lessons && <p><b>📖 Lessons</b><br />{j.lessons}</p>}
      {j.tomorrow && <p><b>➡️ Tomorrow</b><br />{j.tomorrow}</p>}
    </div>)}
    {props.views.journal === "gallery" && <div className="gallery">{rows.map((j: Doc) =>
      <div className="g-card" key={j.id}><div className="g-cover purple">🌙</div><div className="g-body">
        <b>{j.title || fmtDate(j.date)}</b><p>{j.wins || j.lessons || "—"}</p>
        <Tag v={fmtDate(j.date)} /> <Tag v={`mood ${j.mood ?? "—"}/5`} /></div></div>)}</div>}
  </>;
}

const Subscriptions = (p: any) => { const rows = p.data.subscriptions || [];
  const monthly = rows.filter((s: Doc) => s.status !== "cancelled")
    .reduce((a: number, s: Doc) => a + (s.cycle === "yearly" ? Number(s.amount || 0) / 12 : Number(s.amount || 0)), 0);
  return <>
    <Props items={[["🔁 Active", rows.filter((s: Doc) => s.status === "active").length],
      ["💸 Monthly burn", inr(monthly)], ["📅 Yearly burn", inr(monthly * 12)]]} />
    <GenericBoard {...p} col="subscriptions" columns={[]} options={["table", "list"]} colOf={() => ""}
      titleOf={(r: Doc) => r.title}
      subOf={(r: Doc) => `${inr(r.amount)}/${r.cycle || "monthly"}${r.nextRenewal ? ` · renews ${fmtDate(r.nextRenewal)}` : ""}`}
      tagsOf={(r: Doc) => [r.status, r.category]} newFields={{ title:"", amount:"", cycle:"monthly", nextRenewal:"", status:"active", category:"Tools" }}
      emptyIcon="🔁" emptyText="No subscriptions tracked. Add the ones quietly charging you." /></>; };

const Bookmarks = (p: any) => <>
  <GenericBoard {...p} col="bookmarks" columns={[]} options={["gallery", "list", "table"]} colOf={() => ""}
    titleOf={(r: Doc) => r.title} subOf={(r: Doc) => r.note || r.url} tagsOf={(r: Doc) => [r.tag]}
    newFields={{ title:"", url:"", tag:"", note:"" }} emptyIcon="🔖" emptyText="No bookmarks yet." />
  {(p.data.bookmarks || []).length > 0 && <Toggle title="Open links">
    {(p.data.bookmarks || []).map((b: Doc) => <p key={b.id}><a href={b.url} target="_blank" rel="noreferrer">{b.title} ↗</a> <span className="faint small">{b.url}</span></p>)}
  </Toggle>}</>;

const Contacts = (p: any) => <GenericBoard {...p} col="contacts" columns={[]} options={["table", "list", "gallery"]} colOf={() => ""}
  titleOf={(r: Doc) => r.name} subOf={(r: Doc) => [r.role, r.email, r.note].filter(Boolean).join(" · ")} tagsOf={() => []}
  newFields={{ name:"", role:"", email:"", link:"", note:"" }} emptyIcon="👥" emptyText="No people yet. Founders, clients, collaborators go here." />;

const Learning = (p: any) => <GenericBoard {...p} col="learning" columns={["todo","doing","done"]} colOf={(r: Doc) => r.status || "todo"}
  titleOf={(r: Doc) => r.title} subOf={(r: Doc) => [r.source, r.note].filter(Boolean).join(" · ")} tagsOf={(r: Doc) => [`${r.progress || 0}%`]}
  newFields={{ title:"", source:"", status:"todo", progress:0, note:"" }} emptyIcon="📚" emptyText="Nothing in the learning queue." />;

function Reminders(props: any) {
  const rows = filtered(props.data.reminders, props.search.reminders).slice()
    .sort((a: Doc, b: Doc) => String(a.due).localeCompare(String(b.due)));
  return <>
    <Props items={[["⏰ Open", rows.filter((r: Doc) => !r.done).length],
      ["🚨 Overdue", rows.filter((r: Doc) => !r.done && String(r.due).slice(0,10) < todayStr()).length]]} />
    <Toolbar {...props} page="reminders" options={["list", "table"]} newLabel="New reminder"
      onNew={() => props.openForm("reminders", { title:"", due: new Date().toISOString(), repeat:"none" })} />
    <QuickAdd placeholder="New reminder…" go={props.go} openForm={props.openForm}
      onAdd={t => props.create("reminders", { title: t, due: new Date().toISOString(), done: false, repeat: "none" })} />
    {rows.length === 0 && <Empty icon="⏰" text="No reminders. Future you says thanks." />}
    {rows.map((r: Doc) => { const overdue = !r.done && String(r.due).slice(0,10) < todayStr();
      return <div className="row" key={r.id}>
        <Check done={!!r.done} onClick={() => props.update("reminders", r.id, { done: !r.done })} />
        <span className={`grow ${r.done ? "done-text" : ""}`}>{r.title}</span>
        {overdue && <Tag v="overdue" />}{r.repeat && r.repeat !== "none" && <Tag v={`🔁 ${r.repeat}`} />}
        <span className="faint small">{fmtTime(r.due)}</span>
        <RowActions onEdit={() => props.openForm("reminders", { ...r }, r.id)} onDelete={() => props.remove("reminders", r.id)} /></div>; })}
  </>;
}

/* ---------------- Project management (GitHub) ---------------- */
function useGitHub(path: string) {
  const [state, setState] = useState<any>({ loading: true, items: [], error: "" });
  useEffect(() => {
    let live = true;
    setState((s: any) => ({ ...s, loading: true }));
    api(path).then(d => { if (live) setState({ loading: false, items: d.items || [], error: d.ok ? "" : (d.detail || d.error || "GitHub error"), cached: d.cached, rate: d.rateRemaining }); })
      .catch(e => { if (live) setState({ loading: false, items: [], error: String(e.message || e) }); });
    return () => { live = false; };
  }, [path]);
  return state;
}
const DEFAULT_REPOS = ["Mihir-Rabari/life.dev", "Mihir-Rabari/inboxfm-connect", "Mihir-Rabari/ai-gateway"];
function RepoPicker({ repo, setRepo, projects }: any) {
  const repos = useGitHub("/api/github/repos?user=Mihir-Rabari");
  const options = Array.from(new Set([...DEFAULT_REPOS, ...(projects || []).map((p: Doc) => p.repo).filter(Boolean),
    ...repos.items.map((r: Doc) => r.fullName)]));
  return <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", margin: "10px 0" }}>
    <span className="muted">🐙 Repo</span>
    <select value={repo} onChange={e => setRepo(e.target.value)}
      style={{ border: "1px solid var(--border)", borderRadius: 6, padding: "6px 9px", background: "var(--bg)", maxWidth: "100%" }}>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
    {repos.loading && <span className="faint small">loading repos…</span>}
    {repos.error && <span className="small" style={{ color: "var(--orange)" }}>⚠️ {repos.error}</span>}
    {repos.rate !== null && repos.rate !== undefined && <span className="faint small">GitHub rate left: {repos.rate}</span>}
  </div>;
}
const GhError = ({ error }: any) => error
  ? <div className="callout yellow"><span className="ico">⚠️</span><div>{error}<br />
      <span className="muted small">Public API works without a token (60 req/hr). For higher limits + issue creation, set GITHUB_TOKEN in apps/server/.env — never commit it.</span></div></div>
  : null;

function Projects(props: any) {
  const [repo, setRepo] = useState(DEFAULT_REPOS[0]);
  const issues = useGitHub(`/api/github/issues?repo=${encodeURIComponent(repo)}&state=open`);
  const prs = useGitHub(`/api/github/prs?repo=${encodeURIComponent(repo)}&state=open`);
  const rows = filtered(props.data.projects, props.search.projects);
  return <>
    <Props items={[["🗂️ Projects", rows.length], ["🐙 Selected repo", repo],
      ["🎫 Open issues", issues.loading ? "…" : issues.items.length], ["🔀 Open PRs", prs.loading ? "…" : prs.items.length]]} />
    <RepoPicker repo={repo} setRepo={setRepo} projects={props.data.projects} />
    <GhError error={issues.error || prs.error} />
    <Toolbar {...props} page="projects" options={["gallery", "list", "table"]} newLabel="New project"
      onNew={() => props.openForm("projects", { title:"", repo, status:"active", progress:0, note:"" })} />
    {rows.length === 0 && <Empty icon="🗂️" text="No projects yet. Link your first repo." />}
    {props.views.projects === "gallery" && <div className="gallery">{rows.map((p: Doc) =>
      <div className="g-card" key={p.id}><div className="g-cover blue">🗂️</div><div className="g-body">
        <b>{p.title}</b><p>{p.note}</p>
        <div className="progress" style={{ margin: "8px 0" }}><i style={{ width: `${p.progress || 0}%` }} /></div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <Tag v={p.status} /><span className="faint small">{p.progress || 0}%</span><span style={{ flex: 1 }} />
          <button className="mini-btn" title="View issues" onClick={() => { setRepo(p.repo); props.go("tickets"); }}>🎫</button>
          <button className="mini-btn" title="View PRs" onClick={() => props.go("prs")}>🔀</button>
          <RowActions onEdit={() => props.openForm("projects", { ...p }, p.id)} onDelete={() => props.remove("projects", p.id)} />
        </div>
        {p.repo && <p className="small" style={{ marginTop: 8 }}><a href={`https://github.com/${p.repo}`} target="_blank" rel="noreferrer">🐙 {p.repo} ↗</a></p>}
      </div></div>)}</div>}
    {props.views.projects !== "gallery" && rows.map((p: Doc) => <div className="row" key={p.id}>
      <span>🗂️</span><span className="grow">{p.title}<span className="sub">{p.repo} · {p.note}</span></span>
      <Tag v={p.status} /><span className="muted small">{p.progress || 0}%</span>
      <RowActions onEdit={() => props.openForm("projects", { ...p }, p.id)} onDelete={() => props.remove("projects", p.id)} /></div>)}
    <h2 className="block-h">🐙 {repo} — live from GitHub</h2>
    {issues.loading && <div className="skel" style={{ width: "60%" }} />}
    {!issues.loading && issues.items.length === 0 && !issues.error && <p className="muted">No open issues in this repo. 🎉</p>}
    {issues.items.slice(0, 8).map((i: Doc) => <div className="row" key={i.number}>
      <span>🎫</span><span className="grow"><a href={i.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{i.number} {i.title}</a>
      <span className="sub">by {i.author} · {i.comments} comments · updated {fmtDate(i.updatedAt)}</span></span>
      {(i.labels || []).map((l: string) => <Tag key={l} v={l} />)}</div>)}
    {prs.items.slice(0, 5).map((i: Doc) => <div className="row" key={i.number}>
      <span>🔀</span><span className="grow"><a href={i.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{i.number} {i.title}</a>
      <span className="sub">{i.head} → {i.base} · by {i.author}</span></span>
      <Tag v={i.draft ? "draft" : i.state} /></div>)}
  </>;
}

function Tickets(props: any) {
  const [repo, setRepo] = useState(DEFAULT_REPOS[0]);
  const [ghState, setGhState] = useState("open");
  const gh = useGitHub(`/api/github/issues?repo=${encodeURIComponent(repo)}&state=${ghState}`);
  const local = filtered(props.data.tickets, props.search.tickets);
  const pending = local.filter((t: Doc) => t.sync === "pending");
  const card = (t: Doc) => <><b>{t.title}</b>{t.body && <p>{String(t.body).slice(0, 140)}</p>}
    <div className="foot"><Tag v={t.label} /><Tag v={t.priority} />
      <Tag v={t.sync === "synced" ? "synced ✓" : t.sync === "pending" ? "⏳ pending sync" : "local"} />
      <span className="spacer" />
      <RowActions onEdit={() => props.openForm("tickets", { ...t }, t.id)} onDelete={() => props.remove("tickets", t.id)} /></div>
    {t.github?.url && <p className="small"><a href={t.github.url} target="_blank" rel="noreferrer">GitHub #{t.github.number} ↗</a></p>}</>;
  return <>
    <Props items={[["🎫 Local tickets", local.length], ["⏳ Pending sync", pending.length],
      ["🐙 GitHub issues", gh.loading ? "…" : gh.items.length], ["📦 Repo", repo]]} />
    <RepoPicker repo={repo} setRepo={setRepo} projects={props.data.projects} />
    <GhError error={gh.error} />
    {pending.length > 0 && <div className="callout yellow"><span className="ico">⏳</span><div>
      <b>{pending.length} ticket(s) pending GitHub sync.</b> They&apos;re saved locally with the exact issue payload.
      Set <code>GITHUB_TOKEN</code> in <code>apps/server/.env</code> and new tickets will create real GitHub issues.
      Note: Muse&apos;s GitHub App still can&apos;t write to life.dev until the repo is selected in its installation.</div></div>}
    <Toolbar {...props} page="tickets" options={["board", "table", "list"]} newLabel="New ticket"
      onNew={() => props.openForm("tickets", { title:"", repo, label:"", priority:"med", status:"todo", body:"" })} />
    <QuickAdd placeholder="New ticket title… (creates local + GitHub if token set)" go={props.go} openForm={props.openForm}
      onAdd={async t => { await post("/api/tickets-create", { title: t, repo, priority: "med" }); props.say("Ticket created 🎫"); await props.load(); }} />
    {props.views.tickets === "board" && <Board columns={["todo", "doing", "review", "done"]} rows={local}
      colOf={(t: Doc) => t.status || "todo"}
      onMove={(id: string, c: string) => props.update("tickets", id, { status: c }, "Moved")}
      onAdd={(c: string) => props.openForm("tickets", { title:"", repo, label:"", priority:"med", status: c, body:"" })}
      renderCard={card} />}
    {props.views.tickets !== "board" && local.map((t: Doc) => <div className="row" key={t.id}>
      <span>🎫</span><span className="grow">{t.title}<span className="sub">{t.repo} · {t.sync}</span></span>
      <Tag v={t.status} /><Tag v={t.priority} />
      <RowActions onEdit={() => props.openForm("tickets", { ...t }, t.id)} onDelete={() => props.remove("tickets", t.id)} /></div>)}
    {local.length === 0 && <Empty icon="🎫" text="No local tickets yet." />}
    <h2 className="block-h">🐙 GitHub issues — {repo}</h2>
    <div className="seg" style={{ marginBottom: 10 }}>{["open", "closed", "all"].map(s =>
      <button key={s} className={ghState === s ? "on" : ""} onClick={() => setGhState(s)}>{s}</button>)}</div>
    {gh.loading && <div className="skel" style={{ width: "55%" }} />}
    {!gh.loading && gh.items.length === 0 && !gh.error && <p className="muted">No {ghState} issues. Clean board 🎉</p>}
    {gh.items.map((i: Doc) => <div className="row" key={i.number}>
      <span>{i.state === "open" ? "🟢" : "🟣"}</span>
      <span className="grow"><a href={i.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{i.number} {i.title}</a>
        <span className="sub">by {i.author} · {i.comments} comments · {(i.assignees || []).join(", ") || "unassigned"} · updated {fmtDate(i.updatedAt)}</span></span>
      {(i.labels || []).map((l: string) => <Tag key={l} v={l} />)}<Tag v={i.state} /></div>)}
  </>;
}

function PRs(props: any) {
  const [repo, setRepo] = useState(DEFAULT_REPOS[0]);
  const [state, setState] = useState("all");
  const gh = useGitHub(`/api/github/prs?repo=${encodeURIComponent(repo)}&state=${state}`);
  const rows = filtered(gh.items, props.search.prs);
  const icon = (p: Doc) => p.state === "merged" ? "🟣" : p.draft ? "⚪" : p.state === "open" ? "🟢" : "🔴";
  return <>
    <Props items={[["🔀 PRs", gh.loading ? "…" : rows.length],
      ["🟢 Open", gh.items.filter((p: Doc) => p.state === "open" && !p.draft).length],
      ["⚪ Draft", gh.items.filter((p: Doc) => p.draft).length],
      ["🟣 Merged", gh.items.filter((p: Doc) => p.state === "merged").length]]} />
    <RepoPicker repo={repo} setRepo={setRepo} projects={props.data.projects} />
    <GhError error={gh.error} />
    <Toolbar {...props} page="prs" options={["table", "list", "board"]} />
    <div className="seg" style={{ margin: "10px 0" }}>{["all", "open", "closed"].map(s =>
      <button key={s} className={state === s ? "on" : ""} onClick={() => setState(s)}>{s}</button>)}</div>
    {gh.loading && <div>{[65, 50, 75].map((w, i) => <div key={i} className="skel" style={{ width: w + "%" }} />)}</div>}
    {!gh.loading && rows.length === 0 && !gh.error && <Empty icon="🔀" text={`No ${state} pull requests in ${repo}.`} />}
    {props.views.prs === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>PR</th><th>State</th><th>Branch</th><th>Author</th><th>Updated</th><th>Checks / review</th></tr></thead>
      <tbody>{rows.map((p: Doc) => <tr key={p.number}>
        <td>{icon(p)} <a href={p.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}><b>#{p.number}</b> {p.title}</a>
          {(p.labels || []).map((l: string) => <> <Tag key={l} v={l} /></>)}</td>
        <td><Tag v={p.draft ? "draft" : p.state} /></td>
        <td className="muted small">{p.head} → {p.base}</td><td className="muted">{p.author}</td>
        <td className="muted">{fmtDate(p.updatedAt)}</td>
        <td className="faint small">open PR ↗</td></tr>)}</tbody></table></div>}
    {props.views.prs === "list" && rows.map((p: Doc) => <div className="row" key={p.number}>
      <span>{icon(p)}</span><span className="grow"><a href={p.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{p.number} {p.title}</a>
      <span className="sub">{p.head} → {p.base} · by {p.author} · {fmtDate(p.updatedAt)}</span></span>
      <Tag v={p.draft ? "draft" : p.state} /></div>)}
    {props.views.prs === "board" && <Board columns={["open", "draft", "merged", "closed"]} rows={rows}
      colOf={(p: Doc) => p.draft ? "draft" : p.state} onMove={() => props.say("PR state lives on GitHub — open the PR to change it")}
      renderCard={(p: Doc) => <><b>{icon(p)} #{p.number} {p.title}</b><p>{p.head} → {p.base} · by {p.author}</p>
        <div className="foot"><a href={p.url} target="_blank" rel="noreferrer">Open on GitHub ↗</a></div></>} />}
    <p className="faint small" style={{ marginTop: 16 }}>Checks &amp; review state need per-PR API calls and burn the public rate limit fast; with GITHUB_TOKEN set they can be added. Open the PR for live state.</p>
  </>;
}
