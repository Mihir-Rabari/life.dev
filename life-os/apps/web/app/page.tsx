"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlarmClock, ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Bookmark, Bot, Brain, Briefcase,
  Calendar, CalendarDays, ChartColumn, Check as CheckIcon, ChevronDown, ChevronLeft, ChevronRight, CircleArrowDown,
  CircleArrowUp, CircleCheck, CircleDollarSign, Clock, Contrast, Copy, CornerDownLeft, Expand, Flame,
  FolderGit2, FolderKanban, GalleryThumbnails, GitPullRequest, Hash, Home as HomeIcon, Hourglass, IndianRupee,
  Keyboard, LayoutDashboard, LayoutGrid, Lightbulb, List, Lock, Mailbox, Maximize2,
  Menu, Moon, MoonStar, NotebookPen, Package, PartyPopper, Pause, PenLine, Pencil, Pin, Play, Plus,
  Receipt, Repeat, RotateCcw, Search, Send, Share2, Sparkles, SquareCheck, SquareKanban, SquarePen,
  Star, Sun, Table2, Target, Ticket, Timer, Trash2, TrendingUp, TriangleAlert, Trophy, Type, Users,
  Wallet, X, Zap, type LucideIcon,
} from "lucide-react";

/** One icon renderer for the whole UI: 16 nav/buttons, 18-20 headers, 14 inline. */
const Ic = ({ icon: Icon, size = 16, strokeWidth = 2, className }: {
  icon: LucideIcon; size?: number; strokeWidth?: number; className?: string;
}) => <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
const StatusDot = ({ color }: { color: string }) =>
  <span className="status-dot" style={{ background: color }} aria-hidden="true" />;

const API = process.env.NEXT_PUBLIC_API || "http://localhost:5000";
type Doc = Record<string, any>;
const COLS = ["todos","events","notes","content","habits","money","inboxfm","focus","expenses","budgets","goals","journal","bookmarks","contacts","learning","subscriptions","reminders","projects","tickets","memories","canvases"] as const;

async function api(p: string, init?: RequestInit) {
  const r = await fetch(API + p, { headers: { "content-type": "application/json" }, ...init });
  if (!r.ok) throw new Error(`${p} ${r.status}`);
  return r.json();
}
const post = (p: string, b: any) => api(p, { method: "POST", body: JSON.stringify(b) });
const patch = (p: string, b: any) => api(p, { method: "PATCH", body: JSON.stringify(b) });
const del = (p: string) => api(p, { method: "DELETE" });

const PAGES = [
  { id: "dashboard", label: "Dashboard", sub: "Your day at a glance — lock-in scoreboard, due today, habits, money." },
  { id: "ai", label: "AI Agent", sub: "Ask, plan, and turn replies into todos, expenses, posts and notes — you approve every action." },
  { id: "todos", label: "Todos", sub: "Everything to do, nothing held in your head." },
  { id: "calendar", label: "Calendar", sub: "Events, briefings and deadlines." },
  { id: "focus", label: "Focus", sub: "Pomodoro sessions, logged honestly." },
  { id: "notes", label: "Notes", sub: "Ideas, rules and things worth keeping." },
  { id: "content", label: "Content system", sub: "Idea → hook → draft → scheduled → posted. Take first, raw, drafting only." },
  { id: "habits", label: "Habits", sub: "Daily reps that compound. Streaks don't lie." },
  { id: "expenses", label: "Expenses", sub: "Every rupee tracked — spend, income, budgets, balance." },
  { id: "money", label: "Money / Upwork", sub: "Proposals, replies, calls, first paid job." },
  { id: "inboxfm", label: "InboxFM growth", sub: "Real numbers only. Activated users over vanity." },
  { id: "goals", label: "Goals & projects", sub: "Where the 30 days are going." },
  { id: "journal", label: "Journal", sub: "Daily review — wins, lessons, tomorrow." },
  { id: "subscriptions", label: "Subscriptions", sub: "Recurring costs, renewals, cancel candidates." },
  { id: "bookmarks", label: "Bookmarks", sub: "Links vault worth returning to." },
  { id: "contacts", label: "People", sub: "Contacts, founders, collaborators." },
  { id: "learning", label: "Learning", sub: "Courses and skills in progress." },
  { id: "reminders", label: "Reminders", sub: "Things that must not slip." },
  { id: "projects", label: "Projects", sub: "Local projects linked to GitHub repos — status, progress, issues, PRs." },
  { id: "tickets", label: "Tickets", sub: "Kanban of local tickets + live GitHub issues. Pending sync shown honestly." },
  { id: "prs", label: "Pull requests", sub: "Open, draft and merged PRs from GitHub." },
  { id: "canvases", label: "Canvases", sub: "Your own dashboards — widgets over todos, money, content, GitHub and more. Build by hand or ask AI." },
  { id: "memory", label: "Memory", sub: "Things your AI agent should remember. Pinned memories always go to the agent." },
] as const;
type PageId = (typeof PAGES)[number]["id"];
const PAGE_ICONS: Record<PageId, LucideIcon> = {
  dashboard: HomeIcon, ai: Sparkles, todos: SquareCheck, calendar: CalendarDays, focus: Timer,
  notes: NotebookPen, content: PenLine, habits: Flame, expenses: Wallet, money: Briefcase,
  inboxfm: Mailbox, goals: Target, journal: MoonStar, subscriptions: Repeat, bookmarks: Bookmark,
  contacts: Users, learning: BookOpen, reminders: AlarmClock, projects: FolderKanban,
  tickets: Ticket, prs: GitPullRequest, canvases: LayoutDashboard, memory: Brain,
};
/** Collection -> icon, reused by quick-add, chooser, palette and AI actions. */
const COL_ICONS: Record<string, LucideIcon> = {
  todos: SquareCheck, events: CalendarDays, notes: NotebookPen, content: PenLine, habits: Flame,
  money: Briefcase, inboxfm: Mailbox, focus: Timer, expenses: Wallet, budgets: Target,
  goals: Target, journal: MoonStar, subscriptions: Repeat, bookmarks: Bookmark, contacts: Users,
  learning: BookOpen, reminders: AlarmClock, projects: FolderKanban, tickets: Ticket,
  memories: Brain, canvases: LayoutDashboard,
};
const PRIMARY_NAV: PageId[] = ["dashboard", "ai", "canvases", "todos", "calendar", "content", "expenses", "projects"];
const NAV_GROUPS: { id: string; label: string; pages: PageId[] }[] = [
  { id: "life", label: "Life", pages: ["focus", "notes", "memory", "habits", "goals", "journal", "reminders", "learning", "bookmarks", "contacts"] },
  { id: "moneywork", label: "Money & Work", pages: ["money", "inboxfm", "subscriptions", "tickets", "prs"] },
];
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
const Tag = ({ v }: { v: any }) => v ? <span className={`tag ${typeof v === "string" ? tagClass(v) : ""}`}>{v}</span> : null;
const Empty = ({ icon, text, cta, onCta }: { icon: LucideIcon; text: string; cta?: string; onCta?: () => void }) =>
  <div className="empty"><span className="ico"><Ic icon={icon} size={34} strokeWidth={1.75} /></span><p>{text}</p>
    {cta && onCta && <button className="btn primary" onClick={onCta}><Ic icon={Plus} size={16} />{cta}</button>}</div>;
/** Prefilled defaults for every create modal (chooser / slash menu / palette / N key). */
function defaultFields(col: string): Record<string, any> {
  switch (col) {
    case "todos": return { title: "", project: "life", priority: "med", status: "todo", due: todayStr() };
    case "events": return { title: "", start: new Date().toISOString(), category: "life", note: "" };
    case "notes": return { title: "", body: "", tagsText: "" };
    case "content": return { title: "", take: "", hook: "", platform: "linkedin", stage: "idea", body: "" };
    case "habits": return { name: "" };
    case "expenses": return { title: "", amount: "", kind: "expense", category: "Food", currency: "INR", date: todayStr(), recurring: "none", note: "" };
    case "budgets": return { category: "Other", limit: "" };
    case "money": return { title: "", stage: "sent", amount: 0, currency: "USD", kind: "proposal" };
    case "inboxfm": return { title: "", signups: 0, activated: 0, postsShipped: 0, note: "" };
    case "goals": return { title: "", kind: "goal", status: "active", progress: 0, target: "", due: "", project: "life" };
    case "journal": return { title: "", date: todayStr(), mood: 4, energy: 4, wins: "", lessons: "", tomorrow: "" };
    case "subscriptions": return { title: "", amount: "", cycle: "monthly", nextRenewal: "", status: "active", category: "Tools" };
    case "bookmarks": return { title: "", url: "", tag: "", note: "" };
    case "contacts": return { name: "", role: "", email: "", link: "", note: "" };
    case "learning": return { title: "", source: "", status: "todo", progress: 0, note: "" };
    case "reminders": return { title: "", due: new Date().toISOString(), repeat: "none" };
    case "projects": return { title: "", repo: "Mihir-Rabari/life.dev", status: "active", progress: 0, note: "" };
    case "tickets": return { title: "", repo: "Mihir-Rabari/life.dev", label: "", priority: "med", status: "todo", body: "" };
    case "focus": return { label: "", minutes: 25 };
    case "memories": return { title: "", body: "", tagsText: "", pinned: false, source: "manual" };
    default: return { title: "" };
  }
}
const COL_LABEL: Record<string, string> = { todos: "Todo", events: "Event", notes: "Note", content: "Content idea",
  habits: "Habit", expenses: "Expense", budgets: "Budget", money: "Money entry", inboxfm: "InboxFM snapshot",
  goals: "Goal", journal: "Journal entry", subscriptions: "Subscription", bookmarks: "Bookmark",
  contacts: "Person", learning: "Learning item", reminders: "Reminder", projects: "Project", tickets: "Ticket", focus: "Focus session",
  memories: "Memory", canvases: "Canvas" };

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
  const [form, setForm] = useState<Record<string,any> | null>(null); // {col, id?, fields} — always a modal
  const [favorites, setFavorites] = useState<PageId[]>([]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [chooser, setChooser] = useState(false);
  const [shortcuts, setShortcuts] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ col: string; id: string } | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiStatus, setAiStatus] = useState<{ configured: boolean; model: string; models?: string[] } | null>(null);
  const [aiModel, setAiModel] = useState("sarvam-105b-conversations");
  const [aiMessages, setAiMessages] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedCanvasId, setSelectedCanvasId] = useState("");
  const [aiPrefill, setAiPrefill] = useState<{ text: string; nonce: number } | null>(null);
  const aiLoaded = useRef(false);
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
    try {
      const favs = JSON.parse(localStorage.getItem("lifeos-favorites") || "[]");
      if (Array.isArray(favs)) setFavorites(favs.filter((f: string) => PAGES.some(p => p.id === f)));
      const savedModel = localStorage.getItem("lifeos-ai-model");
      if (savedModel) setAiModel(savedModel);
      const chat = JSON.parse(localStorage.getItem("lifeos-ai-chat") || "[]");
      if (Array.isArray(chat)) setAiMessages(chat.slice(-50));
    } catch { /* corrupted storage — start fresh */ }
    aiLoaded.current = true;
  }, []);
  useEffect(() => {
    const g = NAV_GROUPS.find(g => g.pages.includes(page));
    if (g) setOpenGroups(o => (o[g.id] ? o : { ...o, [g.id]: true }));
  }, [page]);
  const toggleFavorite = (id: PageId) => setFavorites(f => {
    const next = f.includes(id) ? f.filter(x => x !== id) : [...f, id];
    try { localStorage.setItem("lifeos-favorites", JSON.stringify(next)); } catch {}
    return next;
  });
  useEffect(() => {
    if (!aiLoaded.current) return;
    try { localStorage.setItem("lifeos-ai-chat", JSON.stringify(aiMessages.slice(-50))); } catch {}
  }, [aiMessages]);
  useEffect(() => {
    if (!aiLoaded.current) return;
    try { localStorage.setItem("lifeos-ai-model", aiModel); } catch {}
  }, [aiModel]);
  const toggleTheme = () => {
    const t = theme === "dark" ? "light" : "dark";
    setTheme(t); document.documentElement.dataset.theme = t; localStorage.setItem("lifeos-theme", t);
  };
  const go = (id: PageId) => { setPage(id); setForm(null); setAiOpen(false); location.hash = id;
    if (matchMedia("(max-width: 860px)").matches) { setIsMobile(true); setSidebar(false); } scrollTo({ top: 0 }); };

  const create = async (col: string, body: any, msg = "Added") => { await post(`/api/${col}`, body); say(msg); await load(); };
  const update = async (col: string, id: string, body: any, msg = "Saved") => { await patch(`/api/${col}/${id}`, body); say(msg); await load(); };
  const remove = (col: string, id: string) => setConfirmDelete({ col, id }); // delete confirm is a modal, never confirm()
  const doRemove = async () => {
    if (!confirmDelete) return;
    try { await del(`/api/${confirmDelete.col}/${confirmDelete.id}`); say("Deleted"); setConfirmDelete(null); await load(); }
    catch { say("Delete failed — is the API running?"); }
  };
  const submitForm = async () => {
    if (!form) return;
    const { col, id, fields } = form;
    const body = { ...fields };
    for (const k of ["amount","limit","signups","activated","postsShipped","progress","mood","energy","minutes"]) if (body[k] !== undefined && body[k] !== "") body[k] = Number(body[k]);
    if (col === "tickets" && !id) {
      const r = await post("/api/tickets-create", body);
      say(r.sync === "synced" ? `GitHub issue #${r.github?.number} created` : "Ticket saved — pending GitHub sync");
      await load();
    } else if (id) await update(col, id, body); else await create(col, body);
    setForm(null);
  };
  const openForm = (col: string, fields: Record<string,any>, id?: string) => setForm({ col, fields, id });
  /** Open the AI panel with the composer prefilled + focused; user completes and sends. */
  const askAi = (text: string) => { setAiPrefill({ text, nonce: Date.now() }); setAiOpen(true); };
  const openCanvas = (id: string) => { setSelectedCanvasId(id); go("canvases"); };

  /* ----- AI Agent (server contract: GET /api/ai/status, POST /api/ai/chat) ----- */
  const refreshAiStatus = useCallback(async () => {
    try {
      const r = await fetch(API + "/api/ai/status");
      const d = await r.json().catch(() => null);
      setAiStatus(r.ok && d
        ? { configured: !!d.configured, model: d.model || "", models: Array.isArray(d.models) ? d.models.filter(Boolean) : undefined }
        : { configured: false, model: "" });
    } catch { setAiStatus({ configured: false, model: "" }); }
  }, []);
  useEffect(() => { refreshAiStatus(); }, [refreshAiStatus]);
  useEffect(() => { if (aiOpen || page === "ai") refreshAiStatus(); }, [aiOpen, page, refreshAiStatus]);
  useEffect(() => {
    const models = aiStatus?.models;
    if (models?.length && !models.includes(aiModel))
      setAiModel(models.includes(aiStatus!.model) ? aiStatus!.model : models[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiStatus]);

  const sendAi = async (text: string) => {
    const content = text.trim();
    if (!content || aiLoading || !aiStatus?.configured) return;
    const userMsg = { id: `m${Date.now()}u`, role: "user", content, actions: [] as any[] };
    const history = [...aiMessages, userMsg].slice(-50);
    setAiMessages(history); setAiLoading(true);
    try {
      const r = await fetch(API + "/api/ai/chat", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history.map(m => ({ role: m.role, content: m.content })), model: aiModel }) });
      const d = await r.json().catch(() => null);
      if (r.ok && d?.ok) {
        setAiMessages(ms => [...ms, { id: `m${Date.now()}a`, role: "assistant", content: d.reply || "(empty reply)", model: d.model || aiStatus.model,
          actions: (Array.isArray(d.actions) ? d.actions : []).map((a: any) => ({ ...a, state: "pending" })) }].slice(-50));
      } else {
        if (r.status === 503 || d?.error === "sarvam_not_configured") setAiStatus({ configured: false, model: aiStatus.model });
        setAiMessages(ms => [...ms, { id: `m${Date.now()}e`, role: "assistant", actions: [],
          content: d?.error === "sarvam_not_configured"
            ? `AI isn't set up yet.${d.setup ? `\n${d.setup}` : ""}\nSee the setup card above — add SARVAM_API_KEY and restart the server.`
            : `Something went wrong (${d?.error || r.status}).${d?.detail ? ` ${d.detail}` : ""} Try again in a bit.` }].slice(-50));
      }
    } catch {
      setAiMessages(ms => [...ms, { id: `m${Date.now()}e`, role: "assistant", actions: [],
        content: "Couldn't reach the API. Start it with: npm run dev:server — then try again." }].slice(-50));
    }
    setAiLoading(false);
  };

  const setActionState = (msgId: string, idx: number, state: string) =>
    setAiMessages(ms => ms.map(m => m.id !== msgId ? m
      : { ...m, actions: m.actions.map((a: any, i: number) => i === idx ? { ...a, state } : a) }));

  /** Best-effort: unset isDefault on other canvases before one becomes home. */
  const clearDefaultCanvases = async (exceptId?: string) => {
    const others = (data.canvases || []).filter((c: Doc) => c.isDefault && c.id !== exceptId);
    await Promise.allSettled(others.map((c: Doc) => patch(`/api/canvases/${c.id}`, { isDefault: false })));
  };

  /** Apply one AI-suggested action via existing CRUD. Never auto-applied. */
  const applyAiAction = async (msgId: string, idx: number, action: any) => {
    const p = action.payload || {};
    try {
      switch (action.type) {
        case "create_todo":
          await post("/api/todos", { title: p.title || "Untitled todo", priority: p.priority || "med",
            project: p.project || "life", due: p.due || todayStr(), status: "todo" }); break;
        case "complete_todo": {
          const todos: Doc[] = data.todos || [];
          const hit = (p.id && todos.find(t => t.id === p.id))
            || (p.titleMatch && todos.find(t => String(t.title || "").toLowerCase().includes(String(p.titleMatch).toLowerCase())));
          if (!hit) { say(`Couldn't find a todo matching "${p.titleMatch || p.id || ""}"`); return; }
          await patch(`/api/todos/${hit.id}`, { status: "done" }); break;
        }
        case "create_expense":
          await post("/api/expenses", { title: p.title || "Expense", amount: Number(p.amount || 0),
            category: p.category || "Other", kind: p.kind || "expense", date: todayStr(), currency: "INR", recurring: "none", note: "" }); break;
        case "create_content":
          await post("/api/content", { title: p.title || "Untitled idea", take: p.take || "", hook: p.hook || "",
            platform: p.platform || "linkedin", stage: "idea", body: "" }); break;
        case "create_note":
          await post("/api/notes", { title: p.title || "Untitled note", body: p.body || "", tags: [] }); break;
        case "create_reminder":
          await post("/api/reminders", { title: p.title || "Reminder", due: p.due || new Date().toISOString(), done: false, repeat: "none" }); break;
        case "create_memory":
          await post("/api/memories", { ...p, source: "agent" }); break;
        case "update_memory": {
          const { id, ...rest } = p;
          if (!id) { say("Memory update is missing an id"); return; }
          await patch(`/api/memories/${id}`, rest); break;
        }
        case "delete_memory":
          if (!p.id) { say("Memory delete is missing an id"); return; }
          await del(`/api/memories/${p.id}`); break;
        case "create_canvas": {
          if (p.isDefault) await clearDefaultCanvases();
          const created = await post("/api/canvases", p);
          if (created?.id) setSelectedCanvasId(created.id);
          go("canvases"); break;
        }
        case "update_canvas": {
          const { id, ...rest } = p;
          if (!id) { say("Canvas update is missing an id"); return; }
          if (rest.isDefault) await clearDefaultCanvases(id);
          await patch(`/api/canvases/${id}`, rest);
          setSelectedCanvasId(id); go("canvases"); break;
        }
        default: say(`Unknown action type: ${action.type}`); return;
      }
    } catch { say("Apply failed — is the API running?"); return; }
    setActionState(msgId, idx, "applied");
    say("Applied");
    await load(); // refresh collections + scoreboard
  };
  const aiProps = { status: aiStatus, messages: aiMessages, loading: aiLoading, onSend: sendAi,
    model: aiModel, onModelChange: setAiModel,
    onApply: applyAiAction, onDismiss: (msgId: string, idx: number) => setActionState(msgId, idx, "dismissed"),
    onClear: () => setAiMessages([]), prefill: aiPrefill };

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette(p => !p); return; }
      if ((e.metaKey || e.ctrlKey) && e.key === "\\") { e.preventDefault(); setSidebar(s => !s); return; }
      if (e.key === "Escape") { setPalette(false); setForm(null); setChooser(false); setShortcuts(false); setConfirmDelete(null); setAiOpen(false); return; }
      if (typing || e.metaKey || e.ctrlKey) return;
      if (e.altKey) { if (/^[1-9]$/.test(e.key)) { const p = PAGES[Number(e.key) - 1]; if (p) go(p.id); } return; }
      if (document.querySelector(".modal-overlay, .palette-scrim, .ai-panel")) return; // a dialog is open
      if (e.key.toLowerCase() === "n") { e.preventDefault(); setChooser(true); return; }
      if (e.key === "?") { e.preventDefault(); setShortcuts(true); return; }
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
    canvases: (data.canvases || []).length,
    memory: (data.memories || []).filter(m => m.pinned).length,
  };
  const wide = page === "canvases" || (["content","calendar","expenses","goals","learning","tickets","projects","prs"].includes(page) && views[page] !== "list");

  const navItem = (id: PageId) => { const pg = PAGES.find(x => x.id === id)!; const fav = favorites.includes(id);
    return <div key={id} className="nav-row">
      <button className={`nav-item ${page === id ? "on" : ""}`} onClick={() => go(id)}>
        <span className="ico"><Ic icon={PAGE_ICONS[id]} size={16} /></span><span className="nav-label">{pg.label}</span>
        {counts[id] ? <span className="count">{counts[id]}</span> : null}</button>
      <button className={`star-btn ${fav ? "on" : ""}`} title={fav ? "Remove from favorites" : "Add to favorites"}
        aria-label={`${fav ? "Unfavorite" : "Favorite"} ${pg.label}`} onClick={() => toggleFavorite(id)}><Ic icon={Star} size={14} /></button>
    </div>; };

  return <div className="app">
    {sidebar && isMobile && <div className="scrim" onClick={() => setSidebar(false)} />}
    <aside className={`sidebar ${sidebar ? "" : "closed"}`} aria-label="Sidebar">
      <button className="workspace" onClick={() => go("dashboard")}>
        <span className="ws-avatar">M</span><span className="ws-name">Mihir&apos;s Life OS</span><span className="ws-chev"><Ic icon={ChevronDown} size={14} /></span>
      </button>
      <div className="side-actions">
        <button className="quick-add-btn" onClick={() => setChooser(true)}><Ic icon={Plus} size={16} />Quick add</button>
        <button className="side-action" onClick={() => setPalette(true)}><Ic icon={Search} size={16} />Search<span className="kbd">Ctrl K</span></button>
        <button className="side-action" onClick={() => openForm("journal", defaultFields("journal"))}><Ic icon={SquarePen} size={16} />New journal entry</button>
        <button className="side-action" onClick={toggleTheme}><Ic icon={theme === "dark" ? Sun : Moon} size={16} />{theme === "dark" ? "Light mode" : "Dark mode"}</button>
      </div>
      {favorites.length > 0 && <>
        <div className="side-section"><Ic icon={Star} size={12} />&nbsp;Favorites</div>
        <nav className="nav">{favorites.map(navItem)}</nav>
      </>}
      <div className="side-section">Main</div>
      <nav className="nav">{PRIMARY_NAV.map(navItem)}</nav>
      {NAV_GROUPS.map(g => { const open = !!openGroups[g.id];
        return <div key={g.id}>
          <button className="side-section group-head" aria-expanded={open}
            onClick={() => setOpenGroups(o => ({ ...o, [g.id]: !o[g.id] }))}>
            <span className={`group-chev ${open ? "open" : ""}`}><Ic icon={ChevronRight} size={12} /></span>{g.label}
            <span className="group-n">{g.pages.length}</span></button>
          {open && <nav className="nav">{g.pages.map(navItem)}</nav>}
        </div>; })}
      <div className="side-foot">
        <span className="side-foot-head"><Ic icon={Lock} size={14} />30-day lock-in{sb ? ` · Day ${sb.lockIn.day}/30` : ""}</span>
        <div className="bar"><i style={{ width: `${sb ? (sb.lockIn.day / 30) * 100 : 0}%` }} /></div>
        20 Dec → 18 Jan · InboxFM + money
        <div className="side-hints">
          <button onClick={() => setPalette(true)}><span className="kbd">Ctrl K</span> search</button>
          <button onClick={() => setChooser(true)}><span className="kbd">N</span> new</button>
          <button onClick={() => setShortcuts(true)}><span className="kbd">?</span> shortcuts</button>
        </div>
      </div>
    </aside>

    <div className="main">
      <header className="topbar">
        <button className="icon-btn" title="Toggle sidebar (Ctrl \\)" onClick={() => setSidebar(s => !s)}><Ic icon={Menu} size={18} /></button>
        <nav className="crumbs"><span>Mihir&apos;s Life OS</span><span className="sep">/</span><b><Ic icon={PAGE_ICONS[page]} size={16} />{meta.label}</b></nav>
        <div className="spacer" />
        <span className="edited">{loading ? "Loading…" : err ? "Offline" : "All changes saved"}</span>
        <button className="share-btn" onClick={() => { navigator.clipboard?.writeText(location.href); say("Link copied"); }}><Ic icon={Share2} size={14} />Share</button>
        <button className="icon-btn" title="Toggle dark mode" onClick={toggleTheme}><Ic icon={theme === "dark" ? Sun : Moon} size={18} /></button>
        <button className="icon-btn" title="Search (Ctrl K)" onClick={() => setPalette(true)}><Ic icon={Search} size={18} /></button>
      </header>

      <main className={`page ${wide ? "wide" : ""} fade-in`} key={page}>
        <div className="page-icon"><Ic icon={PAGE_ICONS[page]} size={56} strokeWidth={1.75} /></div>
        <h1>{meta.label}</h1>
        <p className="page-sub">{meta.sub}</p>
        {err && <div className="error-banner"><Ic icon={TriangleAlert} size={18} />{err}<button onClick={() => { setLoading(true); load(); }}>Retry</button></div>}
        {loading && !sb
          ? <div>{[70, 45, 85, 55, 65].map((w, i) => <div key={i} className="skel" style={{ width: w + "%" }} />)}</div>
          : <PageBody {...{ page, data, sb, expSum, views, setViews, search, setSearch, create, update, remove, openForm, go, say, load,
              openChooser: () => setChooser(true), openAi: () => setAiOpen(true), aiProps, askAi,
              selectedCanvasId, setSelectedCanvasId, openCanvas }} />}
      </main>
    </div>

    {palette && <Palette data={data} close={() => setPalette(false)} go={go} openForm={openForm} toggleTheme={toggleTheme} />}
    {form && <EntityForm form={form} setForm={setForm} onSubmit={submitForm} />}
    {chooser && <ChooserModal close={() => setChooser(false)}
      pick={(col: string) => { setChooser(false); openForm(col, defaultFields(col)); }} />}
    {shortcuts && <ShortcutsModal close={() => setShortcuts(false)} />}
    {confirmDelete && <Modal title="Delete this item?" onClose={() => setConfirmDelete(null)}
      footer={<><button className="btn ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
        <button className="btn danger-solid" onClick={doRemove}>Delete</button></>}>
      <p className="muted" style={{ margin: 0 }}>This removes the {COL_LABEL[confirmDelete.col]?.toLowerCase() || "item"} for good. There&apos;s no undo.</p>
    </Modal>}
    <button className="ai-fab" title="Ask AI" aria-label="Open AI Agent" onClick={() => setAiOpen(true)}><Ic icon={Sparkles} size={24} strokeWidth={1.75} /></button>
    {aiOpen && <>
      <div className="ai-scrim" onClick={() => setAiOpen(false)} />
      <aside className="ai-panel" role="dialog" aria-label="AI Agent">
        <div className="ai-panel-head"><b><Ic icon={Sparkles} size={18} />AI Agent</b>
          {!aiStatus?.configured && <span className="faint small">not set up</span>}
          <span style={{ flex: 1 }} />
          <button className="mini-btn" title="Open full page" aria-label="Open full page" onClick={() => go("ai")}><Ic icon={Maximize2} size={14} /></button>
          <button className="mini-btn" title="Close" aria-label="Close AI panel" onClick={() => setAiOpen(false)}><Ic icon={X} size={16} /></button></div>
        <AiChat {...aiProps} />
      </aside>
    </>}
    {toast && <div className="toast"><Ic icon={CircleCheck} size={16} />{toast}</div>}
  </div>;
}

/* ---------------- Shared UI ---------------- */
function Toolbar({ views, page, setViews, options, search, setSearch, onNew, newLabel = "New" }: any) {
  const icons: Record<string, LucideIcon> = { list: List, table: Table2, board: SquareKanban, gallery: GalleryThumbnails, month: CalendarDays };
  return <div className="db-toolbar">
    {options.map((o: string) => <button key={o} className={`view-tab ${views[page] === o ? "on" : ""}`}
      onClick={() => setViews((v: any) => ({ ...v, [page]: o }))}>{icons[o] && <Ic icon={icons[o]} size={14} />}{o[0].toUpperCase() + o.slice(1)}</button>)}
    <div className="db-tools">
      <label className="db-search"><Ic icon={Search} size={14} /><input placeholder="Search" value={search[page] || ""}
        onChange={e => setSearch((s: any) => ({ ...s, [page]: e.target.value }))} /></label>
      {onNew && <button className="new-btn" onClick={onNew}><Ic icon={Plus} size={14} />{newLabel}<Ic icon={ChevronDown} size={14} /></button>}
    </div>
  </div>;
}
const filtered = (rows: Doc[] = [], q = "") => !q ? rows : rows.filter(r => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));

function QuickAdd({ placeholder, onAdd, go, openForm }: { placeholder: string; onAdd: (t: string) => void; go: any; openForm: any }) {
  const [v, setV] = useState(""); const [sel, setSel] = useState(0);
  const slash = v.startsWith("/");
  const items = [
    { icon: COL_ICONS.todos, label: "Todo", desc: "Add a task for today", run: () => openForm("todos", defaultFields("todos")) },
    { icon: COL_ICONS.expenses, label: "Expense", desc: "Track money out (₹)", run: () => openForm("expenses", defaultFields("expenses")) },
    { icon: COL_ICONS.content, label: "Content idea", desc: "Idea with a clear take", run: () => openForm("content", defaultFields("content")) },
    { icon: COL_ICONS.notes, label: "Note", desc: "Capture a thought", run: () => openForm("notes", defaultFields("notes")) },
    { icon: COL_ICONS.journal, label: "Journal", desc: "Daily review entry", run: () => openForm("journal", defaultFields("journal")) },
    { icon: COL_ICONS.reminders, label: "Reminder", desc: "Don't let it slip", run: () => openForm("reminders", defaultFields("reminders")) },
    { icon: COL_ICONS.events, label: "Event", desc: "Put it on the calendar", run: () => openForm("events", defaultFields("events")) },
    { icon: COL_ICONS.memories, label: "Memory", desc: "What the AI agent should remember", run: () => openForm("memories", defaultFields("memories")) },
  ].filter(i => i.label.toLowerCase().includes(v.slice(1).toLowerCase()));
  return <div className="quick-add"><span className="plus"><Ic icon={Plus} size={16} /></span>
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
        <span className="ico"><Ic icon={i.icon} size={18} /></span><span><b>{i.label}</b><span>{i.desc}</span></span></button>)}
    </div>}
  </div>;
}

function Toggle({ title, children, defaultOpen = false }: any) {
  const [open, setOpen] = useState(defaultOpen);
  return <div className={`toggle ${open ? "open" : ""}`}>
    <button onClick={() => setOpen(!open)}><span className="tri"><Ic icon={ChevronRight} size={14} /></span>{title}</button>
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
  focus: [["label","What did you focus on?","text"],["minutes","Minutes","number"]],
  memories: [["title","Title","text"],["body","Body","textarea"],["tagsText","Tags (comma separated)","text"],["pinned","Pin — always sent to the agent","checkbox"]],
};
/* ---------------- Modal (the one reusable dialog) ----------------
   Overlay blur/dim, centered dialog (bottom sheet on mobile), Esc + backdrop
   click close, X button, focuses first field, scrollable body, sticky
   header/footer, restores focus to the opener on close. */
function Modal({ title, sub, onClose, children, footer, wide }: any) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const dlg = dialogRef.current;
    const first = dlg?.querySelector<HTMLElement>("input, select, textarea, [data-autofocus]");
    (first || dlg)?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    addEventListener("keydown", onKey, true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", onKey, true); document.body.style.overflow = prevOverflow; prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className="modal-overlay" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={typeof title === "string" ? title : "Dialog"}
      className={`modal-dialog ${wide ? "wide" : ""}`}>
      <div className="modal-head">
        <div className="modal-title"><b>{title}</b>{sub && <span>{sub}</span>}</div>
        <button className="mini-btn modal-x" title="Close (Esc)" aria-label="Close" onClick={onClose}><Ic icon={X} size={16} /></button>
      </div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-foot">{footer}</div>}
    </div>
  </div>;
}

/** Generic create/edit form driven by FIELD_DEFS — always rendered as a modal. */
function EntityForm({ form, setForm, onSubmit }: any) {
  const defs = FIELD_DEFS[form.col] || [["title", "Title", "text"]] as [string,string,string,(string[])?][];
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, fields: { ...f.fields, [k]: v } }));
  const close = () => setForm(null);
  const submit = async (e: any) => {
    e.preventDefault();
    if (saving) return;
    const fields = { ...form.fields };
    if ((form.col === "notes" || form.col === "memories") && fields.tagsText !== undefined) {
      fields.tags = String(fields.tagsText).split(",").map((x: string) => x.trim()).filter(Boolean);
      delete fields.tagsText;
    }
    if (form.col === "expenses" || form.col === "subscriptions") fields.currency = "INR";
    setSaving(true); setError("");
    try { form.fields = fields; await onSubmit(); }
    catch { setError("Couldn't save — is the API running? (npm run dev:server)"); setSaving(false); }
  };
  const label = COL_LABEL[form.col] || form.col.replace(/s$/, "");
  return <Modal title={`${form.id ? "Edit" : "New"} ${label.toLowerCase()}`}
    sub={form.id ? "Changes save to the same record." : "Fill it in, hit save — done."} onClose={close}
    footer={<>
      <button type="button" className="btn ghost" onClick={close}>Cancel</button>
      <button type="submit" form="lifeos-entity-form" className="btn primary" disabled={saving}>
        {saving ? "Saving…" : form.id ? "Save changes" : `Create ${label.toLowerCase()}`}</button>
    </>}>
    <form id="lifeos-entity-form" onSubmit={submit}>
      <div className="form-grid">
        {defs.map(([k, fieldLabel, type, opts]) => <div className="field" key={k}
          style={type === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
          {type !== "checkbox" && <label htmlFor={`f-${k}`}>{fieldLabel}</label>}
          {type === "checkbox"
            ? <label className="check-field"><input id={`f-${k}`} type="checkbox" checked={!!form.fields[k]}
                onChange={e => set(k, e.target.checked)} />{k === "pinned" && <Ic icon={Pin} size={14} />}{fieldLabel}</label>
            : type === "select"
            ? <select id={`f-${k}`} value={form.fields[k] ?? opts![0]} onChange={e => set(k, e.target.value)}>
                {opts!.map(o => <option key={o} value={o}>{o}</option>)}</select>
            : type === "textarea"
              ? <textarea id={`f-${k}`} rows={3} value={form.fields[k] ?? ""} onChange={e => set(k, e.target.value)} />
              : <input id={`f-${k}`} type={type} required={k === defs[0][0]}
                  value={type === "datetime-local" ? String(form.fields[k] || "").slice(0, 16) : (form.fields[k] ?? "")}
                  onChange={e => set(k, type === "datetime-local" && e.target.value ? new Date(e.target.value).toISOString() : e.target.value)} />}
        </div>)}
      </div>
      {error && <p className="form-error"><Ic icon={TriangleAlert} size={14} />{error}</p>}
    </form>
  </Modal>;
}

function ChooserModal({ close, pick }: any) {
  const tiles: [string, string][] = [
    ["todos", "Todo"], ["expenses", "Expense"], ["content", "Content"],
    ["notes", "Note"], ["reminders", "Reminder"], ["events", "Event"],
    ["memories", "Memory"],
  ];
  return <Modal title="Quick add" sub="What do you want to add?" onClose={close}>
    <div className="chooser-grid">
      {tiles.map(([col, label], i) =>
        <button key={col} className="chooser-tile" data-autofocus={i === 0 ? true : undefined} onClick={() => pick(col)}>
          <span className="ico"><Ic icon={COL_ICONS[col]} size={28} strokeWidth={1.75} /></span>{label}</button>)}
    </div>
  </Modal>;
}

function ShortcutsModal({ close }: any) {
  const rows: [string, string][] = [
    ["Ctrl K", "Search / jump to anything"], ["N", "Quick add (new todo, expense, …)"],
    ["?", "This shortcuts list"], ["/", "Focus the quick-add box on this page"],
    ["Ctrl \\", "Show / hide sidebar"], ["Alt 1–9", "Jump to a page"], ["Esc", "Close dialog / panel"],
    ["Enter", "Send in AI chat (Shift+Enter for a new line)"],
  ];
  return <Modal title={<><Ic icon={Keyboard} size={18} />Keyboard shortcuts</>} sub="Fast hands, less clicking." onClose={close}
    footer={<button className="btn primary" onClick={close}>Done</button>}>
    <div className="shortcut-list">
      {rows.map(([k, desc]) => <div className="shortcut-row" key={k}><span className="kbd">{k}</span><span>{desc}</span></div>)}
    </div>
  </Modal>;
}

/* ---------------- AI chat (shared by AI page + slide-over panel) ---------------- */
const AI_MODELS: [string, string][] = [
  ["sarvam-105b-conversations", "Sarvam 105B Fast"],
  ["sarvam-105b", "Sarvam 105B Smart"],
  ["glm5.3", "GLM 5.3"],
  ["glm5.3-flash", "GLM 5.3 Flash"],
];
const AI_MODEL_LABEL: Record<string, string> = Object.fromEntries(AI_MODELS);
const AI_CHIPS = ["Plan my day bro", "Add Rs.200 chai expense", "Draft a post take", "Weekly review", "What should I focus today?"];
const ACTION_ICON: Record<string, LucideIcon> = { create_todo: SquareCheck, complete_todo: CircleCheck,
  create_expense: Wallet, create_content: PenLine, create_note: NotebookPen, create_reminder: AlarmClock,
  create_memory: Brain, update_memory: Brain, delete_memory: Trash2, create_canvas: LayoutDashboard,
  update_canvas: LayoutDashboard };
const payloadText = (v: any) => Array.isArray(v) ? `${v.length} item${v.length === 1 ? "" : "s"}`
  : v && typeof v === "object" ? JSON.stringify(v).slice(0, 120) : String(v);
function AiChat({ status, messages, loading, onSend, onApply, onDismiss, onClear, model, onModelChange, prefill }: any) {
  const [draft, setDraft] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!prefill) return;
    setDraft(prefill.text);
    const t = setTimeout(() => { const el = inputRef.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 60);
    return () => clearTimeout(t);
  }, [prefill]);
  const configured = !!status?.configured;
  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [messages, loading]);
  const send = (text: string) => { if (!configured || loading || !text.trim()) return; onSend(text); setDraft(""); };
  const modelIds: string[] = status?.models?.length ? status.models : AI_MODELS.map(([id]) => id);
  return <div className="ai-chat">
    <div className="ai-chat-head">
      <label className="ai-model-picker"><Ic icon={Brain} size={16} />
        <select aria-label="AI model" value={modelIds.includes(model) ? model : modelIds[0]}
          onChange={e => onModelChange(e.target.value)}>
          {modelIds.map(id => <option key={id} value={id}>{AI_MODEL_LABEL[id] || id}</option>)}
        </select>
      </label>
      <span className="faint small">{configured ? "replies need your Apply" : "pick a model, then set up the key"}</span>
    </div>
    {status && !configured && <div className="ai-setup">
      <b className="ai-setup-title"><Ic icon={Sparkles} size={16} />AI isn&apos;t set up yet — 1 minute fix:</b>
      <ol>
        <li>Get a key from <b>Sarvam Token Factory</b> (dashboard.sarvam.ai).</li>
        <li>Add it to <code>apps/server/.env</code>:<br /><code>SARVAM_API_KEY=your-key-here</code></li>
        <li>Restart the server: <code>npm run dev:server</code></li>
      </ol>
      <span className="muted small">Then reopen this panel — chat, planning and one-tap actions unlock.</span>
    </div>}
    <div className="ai-messages" ref={listRef}>
      {messages.length === 0 && <div className="ai-welcome">
        <span className="ico"><Ic icon={Sparkles} size={36} strokeWidth={1.75} /></span>
        <b>Yo, I&apos;m your Life OS agent.</b>
        <p>Ask me to plan your day, log an expense, draft a take — I&apos;ll suggest actions and you tap Apply. Nothing happens without your say.</p>
      </div>}
      {messages.map((m: any) => <div key={m.id} className={`ai-msg ${m.role}`}>
        <div className="ai-bubble">{m.content}</div>
        {(m.actions || []).map((a: any, i: number) => <div key={`${m.id}-${i}`} className={`ai-action ${a.state}`}>
          <div className="ai-action-head"><Ic icon={ACTION_ICON[a.type] || Zap} size={16} />
            <b>{a.label || a.type.replace(/_/g, " ")}</b><span className="tag">{a.type}</span></div>
          {a.payload && Object.keys(a.payload).length > 0 &&
            <div className="ai-action-payload">{Object.entries(a.payload)
              .filter(([, v]) => v !== "" && v !== null && v !== undefined)
              .map(([k, v]) => <span key={k}><b>{k}:</b> {payloadText(v)}</span>)}</div>}
          <div className="ai-action-btns">
            {a.state === "applied"
              ? <button className="btn primary" disabled><Ic icon={CheckIcon} size={16} />Applied</button>
              : a.state === "dismissed"
                ? <span className="faint small">Dismissed</span>
                : <><button className="btn primary" onClick={() => onApply(m.id, i, a)}>Apply</button>
                    <button className="btn ghost" onClick={() => onDismiss(m.id, i)}>Dismiss</button></>}
          </div>
        </div>)}
      </div>)}
      {loading && <div className="ai-msg assistant"><div className="ai-bubble ai-typing" aria-label="AI is typing"><i /><i /><i /></div></div>}
    </div>
    <div className="ai-chips">
      {AI_CHIPS.map(c => <button key={c} className="ai-chip" disabled={!configured || loading} onClick={() => send(c)}><Ic icon={Sparkles} size={12} />{c}</button>)}
    </div>
    <div className="ai-composer">
      <textarea ref={inputRef} rows={2} value={draft} disabled={!configured}
        placeholder={configured ? "Ask anything… (Enter to send, Shift+Enter for new line)" : "Set up the API key above to chat"}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(draft); } }} />
      <div className="ai-composer-btns">
        {messages.length > 0 && <button className="btn ghost" onClick={onClear} title="Clear chat history">Clear chat</button>}
        <button className="btn primary" disabled={!configured || loading || !draft.trim()} onClick={() => send(draft)}>
          {loading ? "Thinking…" : <><Ic icon={Send} size={14} />Send</>}</button>
      </div>
    </div>
  </div>;
}

function Palette({ data, close, go, openForm, toggleTheme }: any) {
  const [q, setQ] = useState(""); const [sel, setSel] = useState(0);
  const items = useMemo(() => {
    const base: any[] = [
      ...PAGES.map(p => ({ icon: PAGE_ICONS[p.id], label: p.label, desc: "Page", run: () => go(p.id) })),
      { icon: COL_ICONS.todos, label: "New todo", desc: "Action", run: () => openForm("todos", defaultFields("todos")) },
      { icon: COL_ICONS.expenses, label: "New expense", desc: "Action", run: () => openForm("expenses", defaultFields("expenses")) },
      { icon: COL_ICONS.content, label: "New content idea", desc: "Action", run: () => openForm("content", defaultFields("content")) },
      { icon: COL_ICONS.notes, label: "New note", desc: "Action", run: () => openForm("notes", defaultFields("notes")) },
      { icon: COL_ICONS.reminders, label: "New reminder", desc: "Action", run: () => openForm("reminders", defaultFields("reminders")) },
      { icon: COL_ICONS.events, label: "New event", desc: "Action", run: () => openForm("events", defaultFields("events")) },
      { icon: COL_ICONS.journal, label: "New journal entry", desc: "Action", run: () => openForm("journal", defaultFields("journal")) },
      { icon: COL_ICONS.memories, label: "New memory", desc: "Action", run: () => openForm("memories", defaultFields("memories")) },
      { icon: PAGE_ICONS.canvases, label: "Canvases", desc: "Page", run: () => go("canvases") },
      { icon: Contrast, label: "Toggle dark mode", desc: "Action", run: toggleTheme },
      ...(data.todos || []).map((t: Doc) => ({ icon: COL_ICONS.todos, label: t.title, desc: "Todo", run: () => go("todos") })),
      ...(data.notes || []).map((t: Doc) => ({ icon: COL_ICONS.notes, label: t.title, desc: "Note", run: () => go("notes") })),
      ...(data.content || []).map((t: Doc) => ({ icon: COL_ICONS.content, label: t.title, desc: `Content · ${t.stage}`, run: () => go("content") })),
      ...(data.bookmarks || []).map((t: Doc) => ({ icon: COL_ICONS.bookmarks, label: t.title, desc: "Bookmark", run: () => go("bookmarks") })),
      ...(data.projects || []).map((t: Doc) => ({ icon: COL_ICONS.projects, label: t.title, desc: `Project · ${t.repo || ""}`, run: () => go("projects") })),
      ...(data.tickets || []).map((t: Doc) => ({ icon: COL_ICONS.tickets, label: t.title, desc: `Ticket · ${t.status}`, run: () => go("tickets") })),
      ...(data.goals || []).map((t: Doc) => ({ icon: COL_ICONS.goals, label: t.title, desc: "Goal", run: () => go("goals") })),
      ...(data.memories || []).map((t: Doc) => ({ icon: COL_ICONS.memories, label: t.title, desc: "Memory", run: () => go("memory") })),
      ...(data.canvases || []).map((t: Doc) => ({ icon: COL_ICONS.canvases, label: t.title, desc: "Canvas", run: () => go("canvases") })),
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
        {items.map((i, ix) => <button key={`${i.desc}-${i.label}-${ix}`} className={`palette-item ${ix === sel ? "sel" : ""}`}
          onMouseEnter={() => setSel(ix)} onClick={() => { i.run(); close(); }}>
          <span className="ico"><Ic icon={i.icon} size={18} /></span><span><b>{i.label}</b><span>{i.desc}</span></span></button>)}
      </div>
      <div className="palette-foot"><span className="palette-hint"><span className="kbd"><Ic icon={ArrowUp} size={11} /></span><span className="kbd"><Ic icon={ArrowDown} size={11} /></span> navigate</span><span className="palette-hint"><Ic icon={CornerDownLeft} size={12} />open</span><span className="palette-hint"><span className="kbd">esc</span> close</span></div>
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
          {onAdd && <button className="plus" title={`Add to ${col}`} aria-label={`Add to ${col}`} onClick={() => onAdd(col)}><Ic icon={Plus} size={16} /></button>}</div>
        {items.map((r: Doc) => <div key={r.id} className="board-card" draggable
          onDragStart={e => e.dataTransfer.setData("text/plain", r.id)}>{renderCard(r, col)}</div>)}
        {items.length === 0 && <p className="faint small" style={{ padding: "4px 6px" }}>Drop cards here</p>}
      </div>;
    })}
  </div>;
}
const RowActions = ({ onEdit, onDelete }: any) => <span className="actions">
  {onEdit && <button className="mini-btn" title="Edit" aria-label="Edit" onClick={onEdit}><Ic icon={Pencil} size={14} /></button>}
  {onDelete && <button className="mini-btn" title="Delete" aria-label="Delete" onClick={onDelete}><Ic icon={Trash2} size={14} /></button>}
</span>;
const Check = ({ done, onClick }: any) =>
  <button className={`check ${done ? "done" : ""}`} aria-label={done ? "Mark not done" : "Mark done"} onClick={onClick}>{done && <Ic icon={CheckIcon} size={12} strokeWidth={3} />}</button>;

/* ---------------- Pages ---------------- */
function PageBody(props: any) {
  const { page } = props;
  switch (page) {
    case "dashboard": return <Dashboard {...props} />;
    case "ai": return <div className="ai-page"><AiChat {...props.aiProps} /></div>;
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
    case "canvases": return <Canvases {...props} />;
    case "memory": return <MemoryPage {...props} />;
    default: return null;
  }
}
const Props = ({ items }: { items: [ReactNode, any][] }) =>
  <div className="props">{items.map(([k, v], i) => <div className="prop" key={i}><span className="k">{k}</span><span className="v">{v}</span></div>)}</div>;
/** Prop label with a 14px inline icon: propLabel(Lock, "Lock-in") */
const propLabel = (icon: LucideIcon, label: string) => <><Ic icon={icon} size={14} />{label}</>;
const propLabelDot = (color: string, label: string) => <><StatusDot color={color} />{label}</>;

function Dashboard({ data, sb, go, update, openForm, openChooser, openAi, load, openCanvas }: any) {
  const homeCanvas = (data.canvases || []).find((c: Doc) => c.isDefault);
  if (!sb) return <Empty icon={HomeIcon} text="Start the API to see your scoreboard." cta="Retry" onCta={() => load()} />;
  const todos = data.todos || [], habits = data.habits || [];
  const toggleTodo = (t: Doc) => update("todos", t.id, { status: t.status === "done" ? "todo" : "done" });
  const toggleHabit = (h: Doc) => { const t = todayStr(); const done = (h.doneDates || []).includes(t);
    update("habits", h.id, { doneDates: done ? h.doneDates.filter((d: string) => d !== t) : [...(h.doneDates || []), t] }); };
  const prioW: Record<string, number> = { high: 0, med: 1, low: 2 };
  const top3 = todos.filter((t: Doc) => t.status !== "done").slice()
    .sort((a: Doc, b: Doc) => (prioW[a.priority] ?? 1) - (prioW[b.priority] ?? 1)
      || String(a.due || "9999").localeCompare(String(b.due || "9999"))).slice(0, 3);
  return <>
    <section className="today-focus">
      <div className="today-head">
        <h2><Ic icon={Target} size={20} />Today focus</h2>
        <span className="tag yellow"><Ic icon={Lock} size={12} />Lock-in day {sb.lockIn.day}/30</span>
        <span style={{ flex: 1 }} />
        {homeCanvas && <button className="home-canvas-chip" onClick={() => openCanvas(homeCanvas.id)}>
          <Ic icon={HomeIcon} size={14} />Home canvas: {homeCanvas.title} <b>Open <Ic icon={ArrowRight} size={14} /></b></button>}
        <button className="quick-add-btn small" onClick={openChooser}><Ic icon={Plus} size={16} />Quick add</button>
      </div>
      <div className="today-actions">
        <button className="today-btn" onClick={() => openForm("todos", defaultFields("todos"))}><Ic icon={SquareCheck} size={18} />Add todo</button>
        <button className="today-btn" onClick={() => openForm("expenses", defaultFields("expenses"))}><Ic icon={Wallet} size={18} />Add expense</button>
        <button className="today-btn ai" onClick={openAi}><Ic icon={Sparkles} size={18} />Ask AI</button>
      </div>
      <div className="today-grid">
        <div>
          <h3 className="block-h">Top 3 todos</h3>
          {top3.length === 0 && <p className="muted">All clear — nice. <button className="link-btn" onClick={() => openForm("todos", defaultFields("todos"))}><Ic icon={Plus} size={14} />Add a todo</button></p>}
          {top3.map((t: Doc) => <div className="row" key={t.id}>
            <Check done={t.status === "done"} onClick={() => toggleTodo(t)} />
            <span className="grow">{t.title}</span><Tag v={t.priority} /><Tag v={t.project} /></div>)}
        </div>
        <div>
          <h3 className="block-h">Habits today</h3>
          {habits.length === 0 && <p className="muted">No habits yet. <button className="link-btn" onClick={() => openForm("habits", defaultFields("habits"))}><Ic icon={Plus} size={14} />Add a habit</button></p>}
          {habits.map((h: Doc) => { const done = (h.doneDates || []).includes(todayStr());
            return <div className="row" key={h.id}><Check done={done} onClick={() => toggleHabit(h)} />
              <span className={`grow ${done ? "done-text" : ""}`}>{h.name}</span>
              <span className="tag orange"><Ic icon={Flame} size={12} />{streak(h.doneDates)}</span></div>; })}
        </div>
      </div>
    </section>
    <Props items={[[propLabel(Lock, "Lock-in"), `Day ${sb.lockIn.day} of 30`], [propLabel(Calendar, "Window"), "20 Dec 2026 → 18 Jan 2027"],
      [propLabel(Target, "Focus"), "InboxFM growth + making money"], [propLabel(MoonStar, "Journal today"), sb.journalToday ? "Done" : "Not yet"]]} />
    <div className="callout yellow"><span className="ico"><Ic icon={Lock} size={18} /></span><div>
      <b>Day {sb.lockIn.day}/30.</b> One InboxFM ship, one distribution rep, one money rep. Vanity metrics don&apos;t count.
      <div className="progress"><i style={{ width: `${(sb.lockIn.day / 30) * 100}%` }} /></div></div></div>
    <div className="stat-grid">
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("todos")}><span className="label"><Ic icon={SquareCheck} size={14} />Todos open</span><div className="num">{sb.todos.open}</div><span className="sub">{sb.todos.done} done</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("focus")}><span className="label"><Ic icon={Timer} size={14} />Focus today</span><div className="num">{sb.focusMinutesToday}m</div><span className="sub">logged sessions</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("expenses")}><span className="label"><Ic icon={Wallet} size={14} />Spent this month</span><div className="num">{inr(sb.expenses?.spent)}</div><span className="sub">balance {inr(sb.expenses?.balance)} · budget {inr(sb.expenses?.budgetTotal)}</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("money")}><span className="label"><Ic icon={Briefcase} size={14} />Money replies</span><div className="num">{sb.money.replies}</div><span className="sub">{sb.money.entries} entries · earned {sb.money.earned}</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("content")}><span className="label"><Ic icon={PenLine} size={14} />Content posted</span><div className="num">{sb.contentByStage.posted}</div><span className="sub">{STAGES.map(s => `${s} ${sb.contentByStage[s]}`).join(" · ")}</span></button>
      <button className="stat" style={{ textAlign: "left" }} onClick={() => go("inboxfm")}><span className="label"><Ic icon={Mailbox} size={14} />InboxFM activated</span><div className="num">{sb.inboxfm?.activated ?? 0}</div><span className="sub">signups {sb.inboxfm?.signups ?? 0} · posts {sb.inboxfm?.postsShipped ?? 0}</span></button>
    </div>
    <div className="columns">
      <section><h2 className="block-h">Due today</h2>
        {sb.todos.dueToday.length === 0 && <p className="muted">Nothing due today. <button className="link-btn" onClick={() => openForm("todos", defaultFields("todos"))}><Ic icon={Plus} size={14} />Add a todo</button></p>}
        {sb.todos.dueToday.map((t: Doc) => <div className="row" key={t.id}>
          <Check done={t.status === "done"} onClick={() => toggleTodo(t)} />
          <span className="grow">{t.title}</span><Tag v={t.project} /></div>)}
        <h2 className="block-h">Reminders due</h2>
        {(sb.remindersDue || []).length === 0 && <p className="muted">All clear. <button className="link-btn" onClick={() => openForm("reminders", defaultFields("reminders"))}><Ic icon={Plus} size={14} />Add a reminder</button></p>}
        {(sb.remindersDue || []).map((r: Doc) => <div className="row" key={r.id}><Ic icon={AlarmClock} size={16} /><span className="grow">{r.title}</span><span className="faint small">{fmtDate(r.due)}</span></div>)}
      </section>
      <section><h2 className="block-h">Habits</h2>
        {habits.map((h: Doc) => { const done = (h.doneDates || []).includes(todayStr());
          return <div className="row" key={h.id}><Check done={done} onClick={() => toggleHabit(h)} />
            <span className={`grow ${done ? "done-text" : ""}`}>{h.name}</span><span className="tag orange"><Ic icon={Flame} size={12} />{streak(h.doneDates)}</span></div>; })}
        <h2 className="block-h">Today&apos;s events</h2>
        {sb.eventsToday.length === 0 && <p className="muted">No events today. <button className="link-btn" onClick={() => openForm("events", defaultFields("events"))}><Ic icon={Plus} size={14} />Add an event</button></p>}
        {sb.eventsToday.map((e: Doc) => <div className="row" key={e.id}><span className="grow">{e.title}</span><Tag v={e.category} /></div>)}
      </section>
      <section><h2 className="block-h">Goals</h2>
        {(data.goals || []).filter((g: Doc) => g.status === "active").map((g: Doc) =>
          <div key={g.id} style={{ padding: "6px 0" }}><div className="budget-meta"><span>{g.title}</span><span className="spacer" /><span className="muted">{g.progress || 0}%</span></div>
            <div className="progress"><i style={{ width: `${g.progress || 0}%` }} /></div></div>)}
        <h2 className="block-h">Subscriptions</h2>
        <p className="muted">{inr(sb.subscriptionsMonthly)}/month in recurring subscriptions. <button style={{ color: "var(--blue)" }} onClick={() => go("subscriptions")}>Review <Ic icon={ArrowRight} size={14} /></button></p>
        <button className="btn primary" onClick={() => openForm("journal", defaultFields("journal"))}><Ic icon={MoonStar} size={16} />Write tonight&apos;s review</button>
      </section>
    </div>
    <hr className="divider" />
    <Toggle title={<><Ic icon={Keyboard} size={16} />Keyboard shortcuts</>}>
      <p><span className="kbd">Ctrl K</span> search &nbsp; <span className="kbd">N</span> quick add &nbsp;
      <span className="kbd">?</span> all shortcuts &nbsp; <span className="kbd">Ctrl \</span> sidebar &nbsp;
      <span className="kbd">/</span> quick-add box &nbsp; <span className="kbd">Alt 1–9</span> jump to page &nbsp; <span className="kbd">Esc</span> close</p>
    </Toggle>
    <Toggle title={<><Ic icon={Lock} size={16} />Lock-in rules</>}>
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
    <Props items={[[propLabel(SquareCheck, "Open"), rows.filter((t: Doc) => t.status !== "done").length], [propLabel(CircleCheck, "Done"), rows.filter((t: Doc) => t.status === "done").length]]} />
    <Toolbar {...props} page="todos" options={["list", "table", "board"]} newLabel="New todo"
      onNew={() => openForm("todos", { title: "", project: "life", priority: "med", status: "todo", due: todayStr() })} />
    <QuickAdd placeholder="New todo…  (type / for blocks)" go={go} openForm={openForm}
      onAdd={t => create("todos", { title: t, status: "todo", priority: "med", project: "life", due: new Date().toISOString() })} />
    {rows.length === 0 && <Empty icon={SquareCheck} text="No todos yet — get it out of your head." cta="Add todo" onCta={() => openForm("todos", defaultFields("todos"))} />}
    {props.views.todos === "list" && rows.map(row)}
    {props.views.todos === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th aria-label="Done"><Ic icon={CheckIcon} size={14} /></th><th>Title</th><th>Project</th><th>Priority</th><th>Status</th><th>Due</th><th></th></tr></thead>
      <tbody>{rows.map((t: Doc) => <tr key={t.id}><td><Check done={t.status === "done"} onClick={() => toggle(t)} /></td>
        <td className={t.status === "done" ? "done-text" : ""}>{t.title}</td><td><Tag v={t.project} /></td>
        <td><Tag v={t.priority} /></td><td><Tag v={t.status} /></td><td className="muted">{fmtDate(t.due)}</td>
        <td><RowActions onEdit={() => openForm("todos", { ...t, due: String(t.due || "").slice(0, 10) }, t.id)} onDelete={() => remove("todos", t.id)} /></td></tr>)}</tbody></table></div>}
    {props.views.todos === "board" && <Board columns={["todo", "doing", "done"]} rows={rows}
      colOf={(t: Doc) => t.status || "todo"} onMove={(id: string, col: string) => update("todos", id, { status: col }, "Moved")}
      onAdd={(col: string) => openForm("todos", { title: "", project: "life", priority: "med", status: col, due: todayStr() })}
      renderCard={(t: Doc) => <><b className={t.status === "done" ? "done-text" : ""}>{t.title}</b>
        <div className="foot"><Tag v={t.project} /><Tag v={t.priority} /><span className="spacer" />
        <button className="mini-btn" title="Delete" aria-label="Delete" onClick={() => remove("todos", t.id)}><Ic icon={Trash2} size={14} /></button></div></>} />}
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
    <Props items={[[propLabel(CalendarDays, "Events"), events.length], [propLabel(Calendar, "This month"), events.filter((e: Doc) => String(e.start).slice(0, 7) === `${y}-${String(m + 1).padStart(2, "0")}`).length]]} />
    <Toolbar {...props} page="calendar" options={["month", "list"]} newLabel="New event"
      onNew={() => openForm("events", { title: "", start: new Date().toISOString(), category: "life", note: "" })} />
    <QuickAdd placeholder="New event today…" go={go} openForm={openForm}
      onAdd={t => create("events", { title: t, start: new Date().toISOString(), category: "life" })} />
    {props.views.calendar === "month" && <>
      <div className="cal-head">
        <h3>{cursor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3>
        <div className="spacer" style={{ flex: 1 }} />
        <button className="tool-btn" onClick={() => setCursor(new Date(y, m - 1, 1))}><Ic icon={ChevronLeft} size={14} />Prev</button>
        <button className="tool-btn" onClick={() => { const d = new Date(); setCursor(new Date(d.getFullYear(), d.getMonth(), 1)); }}>Today</button>
        <button className="tool-btn" onClick={() => setCursor(new Date(y, m + 1, 1))}>Next<Ic icon={ChevronRight} size={14} /></button>
      </div>
      <div className="cal-grid">
        {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(d => <div key={d} className="cal-dow">{d}</div>)}
        {cells.map((d, i) => d
          ? <div key={i} className={`cal-day ${d.toLocaleDateString("en-CA") === todayStr() ? "today" : ""}`} onClick={() => addOn(d)} title="Click to add event">
              <span className="dnum">{d.getDate()}</span><span className="add-hint"><Ic icon={Plus} size={14} /></span>
              {onDay(d).slice(0, 3).map((e: Doc) => <div key={e.id} className={`cal-ev ${e.category || ""}`} title={e.title}>{e.title}</div>)}
              {onDay(d).length > 3 && <div className="faint small">+{onDay(d).length - 3} more</div>}
            </div>
          : <div key={i} className="cal-day out" />)}
      </div></>}
    {props.views.calendar === "list" && <>
      {events.length === 0 && <Empty icon={CalendarDays} text="No events yet — put the next thing on the calendar." cta="Add event" onCta={() => openForm("events", defaultFields("events"))} />}
      {events.slice().sort((a: Doc, b: Doc) => String(a.start).localeCompare(String(b.start))).map((e: Doc) =>
        <div className="row" key={e.id}><span className="grow">{e.title}<span className="sub">{fmtTime(e.start)}{e.note ? ` · ${e.note}` : ""}</span></span>
          <Tag v={e.category} />
          <RowActions onEdit={() => openForm("events", { ...e }, e.id)} onDelete={() => remove("events", e.id)} /></div>)}
    </>}
  </>;
}

function FocusPage({ data, create, openForm }: any) {
  const [mins, setMins] = useState(25); const [left, setLeft] = useState(25 * 60);
  const [run, setRun] = useState(false); const [label, setLabel] = useState("");
  const sessions: Doc[] = data.focus || [];
  const log = useCallback((m: number) => { if (m > 0) create("focus", { minutes: m, label: label || "focus" }, `Logged ${m}m focus`); }, [label]);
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
    <Props items={[[propLabel(Timer, "Today"), `${todayMins}m`], [propLabel(TrendingUp, "Sessions"), sessions.length],
      [propLabel(Clock, "Total"), `${sessions.reduce((a, s) => a + Number(s.minutes || 0), 0)}m`]]} />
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
        <Ic icon={Target} size={16} /><input value={label} onChange={e => setLabel(e.target.value)} placeholder="What are you focusing on?" /></div>
      <div className="focus-controls">
        <button className="big-btn" onClick={() => setRun(!run)}><Ic icon={run ? Pause : Play} size={16} />{run ? "Pause" : left < mins * 60 ? "Resume" : "Start focus"}</button>
        <button className="btn ghost" onClick={() => { setRun(false); setLeft(mins * 60); }}><Ic icon={RotateCcw} size={14} />Reset</button>
        <button className="btn ghost" onClick={() => log(Math.max(1, Math.round((mins * 60 - left) / 60)))}>Log elapsed</button>
        <button className="btn ghost" onClick={() => openForm("focus", { label, minutes: mins })}>Log manually</button>
      </div>
    </div>
    <h2 className="block-h">Sessions</h2>
    {sessions.length === 0 && <Empty icon={Timer} text="No sessions logged yet. Start your first pomodoro above." cta="Log a session" onCta={() => openForm("focus", defaultFields("focus"))} />}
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
    <Props items={[[propLabel(NotebookPen, "Notes"), rows.length], [propLabel(Pin, "Pinned"), rows.filter((n: Doc) => n.pinned).length]]} />
    <Toolbar {...props} page="notes" options={["gallery", "list", "table"]} newLabel="New note"
      onNew={() => openForm("notes", { title: "", body: "", tagsText: "" })} />
    <QuickAdd placeholder="New note title…" go={go} openForm={openForm}
      onAdd={t => create("notes", { title: t, body: "", tags: [] })} />
    {rows.length === 0 && <Empty icon={NotebookPen} text="No notes yet — capture the first thought." cta="Add note" onCta={() => openForm("notes", defaultFields("notes"))} />}
    {props.views.notes === "gallery" && <div className="gallery">{rows.map((n: Doc, i: number) =>
      <div className="g-card" key={n.id}><div className={`g-cover ${covers[i % covers.length]}`}><Ic icon={n.pinned ? Pin : NotebookPen} size={40} strokeWidth={1.75} /></div>
        <div className="g-body"><b>{n.title}</b><p>{n.body || "Empty note"}</p>
          <div className="foot" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(n.tags || []).map((t: string, ti: number) => <Tag key={`${t}-${ti}`} v={t} />)}<span style={{ flex: 1 }} />
            <button className={`mini-btn ${n.pinned ? "pin-on" : ""}`} title={n.pinned ? "Unpin" : "Pin"} aria-label={n.pinned ? "Unpin note" : "Pin note"} onClick={() => update("notes", n.id, { pinned: !n.pinned })}><Ic icon={Pin} size={14} /></button>
            <RowActions onEdit={() => openForm("notes", { ...n, tagsText: (n.tags || []).join(", ") }, n.id)} onDelete={() => remove("notes", n.id)} />
          </div></div></div>)}</div>}
    {props.views.notes === "list" && rows.map((n: Doc) => <div className="row" key={n.id}>
      <Ic icon={n.pinned ? Pin : NotebookPen} size={16} />
      <span className="grow">{n.title}<span className="sub">{n.body}</span></span>
      {(n.tags || []).map((t: string, ti: number) => <Tag key={`${t}-${ti}`} v={t} />)}
      <RowActions onEdit={() => openForm("notes", { ...n, tagsText: (n.tags || []).join(", ") }, n.id)} onDelete={() => remove("notes", n.id)} /></div>)}
    {props.views.notes === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>Title</th><th>Body</th><th>Tags</th><th>Created</th><th></th></tr></thead>
      <tbody>{rows.map((n: Doc) => <tr key={n.id}><td><b className="inline-title">{n.pinned && <Ic icon={Pin} size={14} />}{n.title}</b></td>
        <td className="muted">{String(n.body || "").slice(0, 80)}</td>
        <td>{(n.tags || []).map((t: string, ti: number) => <Tag key={`${t}-${ti}`} v={t} />)}</td><td className="muted">{fmtDate(n.createdAt)}</td>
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
      <button className="mini-btn" title="Move back" aria-label="Move back" onClick={() => move(c, -1)}><Ic icon={ChevronLeft} size={14} /></button>
      <button className="mini-btn" title="Move next" aria-label="Move next" onClick={() => move(c, 1)}><Ic icon={ChevronRight} size={14} /></button>
      <RowActions onEdit={() => openForm("content", { ...c }, c.id)} onDelete={() => remove("content", c.id)} /></div></>;
  return <>
    <Props items={STAGES.map(s => [s[0].toUpperCase() + s.slice(1), rows.filter((c: Doc) => c.stage === s).length] as [string, any])} />
    <div className="callout"><span className="ico"><Ic icon={Lightbulb} size={18} /></span><div>Take first, raw, unfiltered. Drafting only — Mihir posts. No invented stories, no motivational fluff.</div></div>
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
      <div className="g-card" key={c.id}><div className="g-cover pink"><Ic icon={PenLine} size={40} strokeWidth={1.75} /></div><div className="g-body">{card(c)}</div></div>)}</div>}
    {rows.length === 0 && <Empty icon={PenLine} text="No content yet — drop the first idea, take first." cta="Add content idea" onCta={() => openForm("content", defaultFields("content"))} />}
  </>;
}

function Habits(props: any) {
  const { data, create, update, remove, openForm, go } = props;
  const rows = filtered(data.habits, props.search.habits);
  const toggle = (h: Doc) => { const t = todayStr(); const done = (h.doneDates || []).includes(t);
    update("habits", h.id, { doneDates: done ? h.doneDates.filter((d: string) => d !== t) : [...(h.doneDates || []), t] }); };
  const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d.toLocaleDateString("en-CA"); });
  return <>
    <Props items={[[propLabel(Flame, "Habits"), rows.length], [propLabel(SquareCheck, "Done today"), rows.filter((h: Doc) => (h.doneDates || []).includes(todayStr())).length]]} />
    <Toolbar {...props} page="habits" options={["list", "table"]} newLabel="New habit"
      onNew={() => openForm("habits", { name: "" })} />
    <QuickAdd placeholder="New habit…" go={go} openForm={openForm} onAdd={t => create("habits", { name: t, doneDates: [] })} />
    {rows.length === 0 && <Empty icon={Flame} text="No habits yet — pick one daily rep." cta="Add habit" onCta={() => openForm("habits", defaultFields("habits"))} />}
    {props.views.habits === "list" && rows.map((h: Doc) => { const done = (h.doneDates || []).includes(todayStr());
      return <div className="row" key={h.id}><Check done={done} onClick={() => toggle(h)} />
        <span className={`grow ${done ? "done-text" : ""}`}>{h.name}</span>
        <span className="habit-dots">{last7.map(d => <span key={d} title={d} className={`habit-dot ${(h.doneDates || []).includes(d) ? "on" : ""}`} />)}</span>
        <span className="tag orange"><Ic icon={Flame} size={12} />{streak(h.doneDates)} day streak</span>
        <RowActions onEdit={() => openForm("habits", { name: h.name }, h.id)} onDelete={() => remove("habits", h.id)} /></div>; })}
    {props.views.habits === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th aria-label="Done"><Ic icon={CheckIcon} size={14} /></th><th>Habit</th><th>Streak</th><th>Total days</th><th></th></tr></thead>
      <tbody>{rows.map((h: Doc) => <tr key={h.id}><td><Check done={(h.doneDates || []).includes(todayStr())} onClick={() => toggle(h)} /></td>
        <td>{h.name}</td><td><span className="inline-title"><Ic icon={Flame} size={14} />{streak(h.doneDates)}</span></td><td>{(h.doneDates || []).length}</td>
        <td><RowActions onEdit={() => openForm("habits", { name: h.name }, h.id)} onDelete={() => remove("habits", h.id)} /></td></tr>)}</tbody></table></div>}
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
    <Props items={[[propLabel(Wallet, "Month"), month], [propLabel(Receipt, "Entries"), rows.length], [propLabel(Repeat, "Recurring"), recurring.length], [propLabel(IndianRupee, "Currency"), "INR (₹)"]]} />
    <div className="stat-grid">
      <div className="stat"><span className="label"><Ic icon={CircleDollarSign} size={14} />Balance (month)</span><div className="num">{inr(income - spent)}</div><span className="sub">all-time {inr(expSum?.allTimeBalance)}</span></div>
      <div className="stat"><span className="label"><Ic icon={CircleArrowDown} size={14} />Income</span><div className="num" style={{ color: "var(--green)" }}>{inr(income)}</div><span className="sub">this month</span></div>
      <div className="stat"><span className="label"><Ic icon={CircleArrowUp} size={14} />Spent</span><div className="num">{inr(spent)}</div><span className="sub">of {inr(budgetTotal)} budget</span>
        <div className="progress"><i style={{ width: `${budgetTotal ? Math.min(100, spent / budgetTotal * 100) : 0}%`, background: spent > budgetTotal && budgetTotal ? "var(--red)" : "var(--blue)" }} /></div></div>
      <div className="stat"><span className="label"><Ic icon={Target} size={14} />Budget left</span><div className="num">{inr(budgetTotal - spent)}</div><span className="sub">{budgetTotal ? Math.round(spent / budgetTotal * 100) : 0}% used</span></div>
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
      <button className="btn ghost" onClick={() => newExp("income")}><Ic icon={Plus} size={14} />Income</button>
    </div>
    <QuickAdd placeholder="Quick expense title… (amount in form via New)" go={go} openForm={openForm}
      onAdd={t => openForm("expenses", { title: t, amount: "", kind: "expense", category: "Food", currency: "INR", date: todayStr(), recurring: "none", note: "" })} />
    {rows.length === 0 && <Empty icon={Wallet} text="No entries this month — chai counts." cta="Add expense" onCta={() => newExp()} />}
    {props.views.expenses === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Recurring</th><th style={{ textAlign: "right" }}>Amount</th><th></th></tr></thead>
      <tbody>{rows.map(e => <tr key={e.id}><td><b>{e.title}</b>{e.note ? <span className="sub muted" style={{ display: "block", fontSize: 12.5 }}>{e.note}</span> : null}</td>
        <td><span className="tag" style={{ background: "var(--gray-bg)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: CAT_COLORS[e.category] || "#787774", display: "inline-block" }} />{e.category}</span></td>
        <td className="muted">{fmtDate(e.date || e.createdAt)}</td>
        <td>{e.recurring && e.recurring !== "none" ? <Tag v={e.recurring} /> : <span className="faint">—</span>}</td>
        <td style={{ textAlign: "right" }} className={e.kind === "income" ? "amount-pos" : "amount-neg"}>{e.kind === "income" ? "+" : "−"}{inr(e.amount)}</td>
        <td><RowActions onEdit={() => openForm("expenses", { ...e, date: String(e.date || e.createdAt).slice(0, 10) }, e.id)} onDelete={() => remove("expenses", e.id)} /></td></tr>)}</tbody></table></div>}
    {props.views.expenses === "list" && rows.map(e => <div className="row" key={e.id}>
      <Ic icon={e.kind === "income" ? CircleArrowDown : CircleArrowUp} size={16} />
      <span className="grow">{e.title}<span className="sub">{e.category} · {fmtDate(e.date || e.createdAt)}{e.recurring && e.recurring !== "none" && <> · <Ic icon={Repeat} size={12} /> {e.recurring}</>}</span></span>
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
        <button className="tool-btn" style={{ marginTop: 8 }} onClick={() => openForm("budgets", { category: "Other", limit: "" })}><Ic icon={Plus} size={14} />Add budget</button>
        <h2 className="block-h">Recurring</h2>
        {recurring.length === 0 && <p className="muted">No recurring expenses marked yet.</p>}
        {recurring.map(e => <div className="row" key={e.id}><Ic icon={Repeat} size={16} />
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
    {rows.length === 0 && <Empty icon={emptyIcon} text={emptyText} cta={`Add ${(COL_LABEL[col] || col).toLowerCase()}`} onCta={() => props.openForm(col, { ...newFields })} />}
    {view === "board" && rows.length > 0 && <Board columns={columns} rows={rows} colOf={colOf}
      onMove={(id: string, c: string) => props.update(col, id, { status: c, stage: c }, "Moved")}
      onAdd={(c: string) => props.openForm(col, { ...newFields, status: c, stage: c })} renderCard={card} />}
    {view === "gallery" && <div className="gallery">{rows.map((r: Doc) =>
      <div className="g-card" key={r.id}><div className="g-cover"><Ic icon={emptyIcon} size={40} strokeWidth={1.75} /></div><div className="g-body">{card(r)}</div></div>)}</div>}
    {(view === "list" || view === "table") && rows.map((r: Doc) => <div className="row" key={r.id}>
      <span className="grow">{titleOf(r)}{subOf?.(r) && <span className="sub">{subOf(r)}</span>}</span>
      {(tagsOf?.(r) || []).map((t: any, i: number) => <Tag key={i} v={t} />)}
      <RowActions onEdit={() => props.openForm(col, { ...r }, r.id)} onDelete={() => props.remove(col, r.id)} /></div>)}
  </>;
}

const Money = (p: any) => <>
  <Props items={[[propLabel(Briefcase, "Entries"), (p.data.money || []).length],
    [propLabel(CircleArrowDown, "Replies+"), (p.data.money || []).filter((m: Doc) => ["reply","call","won"].includes(m.stage)).length],
    [propLabel(Trophy, "Won"), (p.data.money || []).filter((m: Doc) => m.stage === "won").length]]} />
  <GenericBoard {...p} col="money" columns={["sent","reply","call","won","lost"]} colOf={(r: Doc) => r.stage || "sent"}
    titleOf={(r: Doc) => r.title} subOf={(r: Doc) => r.amount ? `${r.amount} ${r.currency || "USD"}` : "No amount yet"}
    tagsOf={(r: Doc) => [r.kind]} newFields={{ title:"", stage:"sent", amount:0, currency:"USD", kind:"proposal" }}
    emptyIcon={Briefcase} emptyText="No money entries yet. First proposal goes here." /></>;

const InboxFM = (p: any) => { const rows = p.data.inboxfm || []; const last = rows[rows.length - 1] || {};
  return <>
    <Props items={[[propLabel(Mailbox, "Signups"), last.signups ?? 0], [propLabel(Zap, "Activated"), last.activated ?? 0], [propLabel(PenLine, "Posts shipped"), last.postsShipped ?? 0]]} />
    <div className="callout blue"><span className="ico"><Ic icon={Mailbox} size={18} /></span><div>Hear what changed. Tap what&apos;s next. Keep the final say. Numbers here are entered manually — real only.</div></div>
    <GenericBoard {...p} col="inboxfm" columns={[]} options={["gallery", "list"]} colOf={() => ""}
      titleOf={(r: Doc) => r.title} subOf={(r: Doc) => `signups ${r.signups ?? 0} · activated ${r.activated ?? 0} · posts ${r.postsShipped ?? 0}${r.note ? ` · ${r.note}` : ""}`}
      tagsOf={() => []} newFields={{ title:"", signups:0, activated:0, postsShipped:0, note:"" }}
      emptyIcon={Mailbox} emptyText="No snapshots yet." /></>; };

const Goals = (p: any) => <>
  <Props items={[[propLabel(Target, "Active"), (p.data.goals || []).filter((g: Doc) => g.status === "active").length],
    [propLabel(CircleCheck, "Done"), (p.data.goals || []).filter((g: Doc) => g.status === "done").length]]} />
  <GenericBoard {...p} col="goals" columns={["active","paused","done"]} colOf={(r: Doc) => r.status || "active"}
    titleOf={(r: Doc) => r.title} subOf={(r: Doc) => [r.target, r.due ? `due ${fmtDate(r.due)}` : ""].filter(Boolean).join(" · ")}
    tagsOf={(r: Doc) => [r.kind, r.project]} newFields={{ title:"", kind:"goal", status:"active", progress:0, target:"", due:"", project:"life" }}
    emptyIcon={Target} emptyText="No goals yet. Set the 30-day targets." /></>;

function Journal(props: any) {
  const rows = filtered(props.data.journal, props.search.journal).slice()
    .sort((a: Doc, b: Doc) => String(b.date || b.createdAt).localeCompare(String(a.date || a.createdAt)));
  return <>
    <Props items={[[propLabel(MoonStar, "Entries"), rows.length], [propLabel(Calendar, "Today"), rows.some((j: Doc) => String(j.date).slice(0,10) === todayStr()) ? "Written" : "Pending"]]} />
    <Toolbar {...props} page="journal" options={["list", "gallery"]} newLabel="New entry"
      onNew={() => props.openForm("journal", { title:"", date: todayStr(), mood:4, energy:4, wins:"", lessons:"", tomorrow:"" })} />
    {rows.length === 0 && <Empty icon={MoonStar} text="No journal entries — tonight's review is day one." cta="Write entry" onCta={() => props.openForm("journal", defaultFields("journal"))} />}
    {props.views.journal === "list" && rows.map((j: Doc) => <div className="note-editor" key={j.id}>
      <div className="budget-meta"><b style={{ fontSize: 18 }}>{j.title || fmtDate(j.date)}</b><span className="faint">{fmtDate(j.date)}</span>
        <span className="spacer" /><Tag v={`mood ${j.mood ?? "—"}/5`} /><Tag v={`energy ${j.energy ?? "—"}/5`} />
        <RowActions onEdit={() => props.openForm("journal", { ...j, date: String(j.date || "").slice(0,10) }, j.id)} onDelete={() => props.remove("journal", j.id)} /></div>
      {j.wins && <p><b className="inline-title"><Ic icon={Trophy} size={14} />Wins</b><br />{j.wins}</p>}
      {j.lessons && <p><b className="inline-title"><Ic icon={BookOpen} size={14} />Lessons</b><br />{j.lessons}</p>}
      {j.tomorrow && <p><b className="inline-title"><Ic icon={ArrowRight} size={14} />Tomorrow</b><br />{j.tomorrow}</p>}
    </div>)}
    {props.views.journal === "gallery" && <div className="gallery">{rows.map((j: Doc) =>
      <div className="g-card" key={j.id}><div className="g-cover purple"><Ic icon={MoonStar} size={40} strokeWidth={1.75} /></div><div className="g-body">
        <b>{j.title || fmtDate(j.date)}</b><p>{j.wins || j.lessons || "—"}</p>
        <Tag v={fmtDate(j.date)} /> <Tag v={`mood ${j.mood ?? "—"}/5`} /></div></div>)}</div>}
  </>;
}

const Subscriptions = (p: any) => { const rows = p.data.subscriptions || [];
  const monthly = rows.filter((s: Doc) => s.status !== "cancelled")
    .reduce((a: number, s: Doc) => a + (s.cycle === "yearly" ? Number(s.amount || 0) / 12 : Number(s.amount || 0)), 0);
  return <>
    <Props items={[[propLabel(Repeat, "Active"), rows.filter((s: Doc) => s.status === "active").length],
      [propLabel(Wallet, "Monthly burn"), inr(monthly)], [propLabel(Calendar, "Yearly burn"), inr(monthly * 12)]]} />
    <GenericBoard {...p} col="subscriptions" columns={[]} options={["table", "list"]} colOf={() => ""}
      titleOf={(r: Doc) => r.title}
      subOf={(r: Doc) => `${inr(r.amount)}/${r.cycle || "monthly"}${r.nextRenewal ? ` · renews ${fmtDate(r.nextRenewal)}` : ""}`}
      tagsOf={(r: Doc) => [r.status, r.category]} newFields={{ title:"", amount:"", cycle:"monthly", nextRenewal:"", status:"active", category:"Tools" }}
      emptyIcon={Repeat} emptyText="No subscriptions tracked. Add the ones quietly charging you." /></>; };

const Bookmarks = (p: any) => <>
  <GenericBoard {...p} col="bookmarks" columns={[]} options={["gallery", "list", "table"]} colOf={() => ""}
    titleOf={(r: Doc) => r.title} subOf={(r: Doc) => r.note || r.url} tagsOf={(r: Doc) => [r.tag]}
    newFields={{ title:"", url:"", tag:"", note:"" }} emptyIcon={Bookmark} emptyText="No bookmarks yet." />
  {(p.data.bookmarks || []).length > 0 && <Toggle title="Open links">
    {(p.data.bookmarks || []).map((b: Doc) => <p key={b.id}><a href={b.url} target="_blank" rel="noreferrer">{b.title} <Ic icon={ArrowUpRight} size={12} /></a> <span className="faint small">{b.url}</span></p>)}
  </Toggle>}</>;

const Contacts = (p: any) => <GenericBoard {...p} col="contacts" columns={[]} options={["table", "list", "gallery"]} colOf={() => ""}
  titleOf={(r: Doc) => r.name} subOf={(r: Doc) => [r.role, r.email, r.note].filter(Boolean).join(" · ")} tagsOf={() => []}
  newFields={{ name:"", role:"", email:"", link:"", note:"" }} emptyIcon={Users} emptyText="No people yet. Founders, clients, collaborators go here." />;

const Learning = (p: any) => <GenericBoard {...p} col="learning" columns={["todo","doing","done"]} colOf={(r: Doc) => r.status || "todo"}
  titleOf={(r: Doc) => r.title} subOf={(r: Doc) => [r.source, r.note].filter(Boolean).join(" · ")} tagsOf={(r: Doc) => [`${r.progress || 0}%`]}
  newFields={{ title:"", source:"", status:"todo", progress:0, note:"" }} emptyIcon={BookOpen} emptyText="Nothing in the learning queue." />;

function Reminders(props: any) {
  const rows = filtered(props.data.reminders, props.search.reminders).slice()
    .sort((a: Doc, b: Doc) => String(a.due).localeCompare(String(b.due)));
  return <>
    <Props items={[[propLabel(AlarmClock, "Open"), rows.filter((r: Doc) => !r.done).length],
      [propLabel(TriangleAlert, "Overdue"), rows.filter((r: Doc) => !r.done && String(r.due).slice(0,10) < todayStr()).length]]} />
    <Toolbar {...props} page="reminders" options={["list", "table"]} newLabel="New reminder"
      onNew={() => props.openForm("reminders", { title:"", due: new Date().toISOString(), repeat:"none" })} />
    <QuickAdd placeholder="New reminder…" go={props.go} openForm={props.openForm}
      onAdd={t => props.create("reminders", { title: t, due: new Date().toISOString(), done: false, repeat: "none" })} />
    {rows.length === 0 && <Empty icon={AlarmClock} text="No reminders — future you says thanks." cta="Add reminder" onCta={() => props.openForm("reminders", defaultFields("reminders"))} />}
    {rows.map((r: Doc) => { const overdue = !r.done && String(r.due).slice(0,10) < todayStr();
      return <div className="row" key={r.id}>
        <Check done={!!r.done} onClick={() => props.update("reminders", r.id, { done: !r.done })} />
        <span className={`grow ${r.done ? "done-text" : ""}`}>{r.title}</span>
        {overdue && <Tag v="overdue" />}{r.repeat && r.repeat !== "none" && <Tag v={<><Ic icon={Repeat} size={12} />{r.repeat}</>} />}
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
    <span className="muted inline-title"><Ic icon={FolderGit2} size={16} />Repo</span>
    <select value={repo} onChange={e => setRepo(e.target.value)}
      style={{ border: "1px solid var(--border)", borderRadius: 6, padding: "6px 9px", background: "var(--bg)", maxWidth: "100%" }}>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
    {repos.loading && <span className="faint small">loading repos…</span>}
    {repos.error && <span className="small inline-title" style={{ color: "var(--orange)" }}><Ic icon={TriangleAlert} size={14} />{repos.error}</span>}
    {repos.rate !== null && repos.rate !== undefined && <span className="faint small">GitHub rate left: {repos.rate}</span>}
  </div>;
}
const GhError = ({ error }: any) => error
  ? <div className="callout yellow"><span className="ico"><Ic icon={TriangleAlert} size={18} /></span><div>{error}<br />
      <span className="muted small">Public API works without a token (60 req/hr). For higher limits + issue creation, set GITHUB_TOKEN in apps/server/.env — never commit it.</span></div></div>
  : null;

function Projects(props: any) {
  const [repo, setRepo] = useState(DEFAULT_REPOS[0]);
  const issues = useGitHub(`/api/github/issues?repo=${encodeURIComponent(repo)}&state=open`);
  const prs = useGitHub(`/api/github/prs?repo=${encodeURIComponent(repo)}&state=open`);
  const rows = filtered(props.data.projects, props.search.projects);
  return <>
    <Props items={[[propLabel(FolderKanban, "Projects"), rows.length], [propLabel(FolderGit2, "Selected repo"), repo],
      [propLabel(Ticket, "Open issues"), issues.loading ? "…" : issues.items.length], [propLabel(GitPullRequest, "Open PRs"), prs.loading ? "…" : prs.items.length]]} />
    <RepoPicker repo={repo} setRepo={setRepo} projects={props.data.projects} />
    <GhError error={issues.error || prs.error} />
    <Toolbar {...props} page="projects" options={["gallery", "list", "table"]} newLabel="New project"
      onNew={() => props.openForm("projects", { title:"", repo, status:"active", progress:0, note:"" })} />
    {rows.length === 0 && <Empty icon={FolderKanban} text="No projects yet — link your first repo." cta="Add project" onCta={() => props.openForm("projects", { ...defaultFields("projects"), repo })} />}
    {props.views.projects === "gallery" && <div className="gallery">{rows.map((p: Doc) =>
      <div className="g-card" key={p.id}><div className="g-cover blue"><Ic icon={FolderKanban} size={40} strokeWidth={1.75} /></div><div className="g-body">
        <b>{p.title}</b><p>{p.note}</p>
        <div className="progress" style={{ margin: "8px 0" }}><i style={{ width: `${p.progress || 0}%` }} /></div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <Tag v={p.status} /><span className="faint small">{p.progress || 0}%</span><span style={{ flex: 1 }} />
          <button className="mini-btn" title="View issues" aria-label="View issues" onClick={() => { setRepo(p.repo); props.go("tickets"); }}><Ic icon={Ticket} size={14} /></button>
          <button className="mini-btn" title="View PRs" aria-label="View PRs" onClick={() => props.go("prs")}><Ic icon={GitPullRequest} size={14} /></button>
          <RowActions onEdit={() => props.openForm("projects", { ...p }, p.id)} onDelete={() => props.remove("projects", p.id)} />
        </div>
        {p.repo && <p className="small" style={{ marginTop: 8 }}><a href={`https://github.com/${p.repo}`} target="_blank" rel="noreferrer" className="inline-title"><Ic icon={FolderGit2} size={14} />{p.repo}<Ic icon={ArrowUpRight} size={12} /></a></p>}
      </div></div>)}</div>}
    {props.views.projects !== "gallery" && rows.map((p: Doc) => <div className="row" key={p.id}>
      <Ic icon={FolderKanban} size={16} /><span className="grow">{p.title}<span className="sub">{p.repo} · {p.note}</span></span>
      <Tag v={p.status} /><span className="muted small">{p.progress || 0}%</span>
      <RowActions onEdit={() => props.openForm("projects", { ...p }, p.id)} onDelete={() => props.remove("projects", p.id)} /></div>)}
    <h2 className="block-h"><Ic icon={FolderGit2} size={20} />{repo} — live from GitHub</h2>
    {issues.loading && <div className="skel" style={{ width: "60%" }} />}
    {!issues.loading && issues.items.length === 0 && !issues.error && <p className="muted inline-title">No open issues in this repo.<Ic icon={PartyPopper} size={16} /></p>}
    {issues.items.slice(0, 8).map((i: Doc) => <div className="row" key={i.number}>
      <Ic icon={Ticket} size={16} /><span className="grow"><a href={i.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{i.number} {i.title}</a>
      <span className="sub">by {i.author} · {i.comments} comments · updated {fmtDate(i.updatedAt)}</span></span>
      {(i.labels || []).map((l: string, li: number) => <Tag key={`${l}-${li}`} v={l} />)}</div>)}
    {prs.items.slice(0, 5).map((i: Doc) => <div className="row" key={i.number}>
      <Ic icon={GitPullRequest} size={16} /><span className="grow"><a href={i.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{i.number} {i.title}</a>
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
      <Tag v={t.sync === "synced" ? <><Ic icon={CheckIcon} size={12} />synced</> : t.sync === "pending" ? <><Ic icon={Hourglass} size={12} />pending sync</> : "local"} />
      <span className="spacer" />
      <RowActions onEdit={() => props.openForm("tickets", { ...t }, t.id)} onDelete={() => props.remove("tickets", t.id)} /></div>
    {t.github?.url && <p className="small"><a href={t.github.url} target="_blank" rel="noreferrer" className="inline-title">GitHub #{t.github.number}<Ic icon={ArrowUpRight} size={12} /></a></p>}</>;
  return <>
    <Props items={[[propLabel(Ticket, "Local tickets"), local.length], [propLabel(Hourglass, "Pending sync"), pending.length],
      [propLabel(FolderGit2, "GitHub issues"), gh.loading ? "…" : gh.items.length], [propLabel(Package, "Repo"), repo]]} />
    <RepoPicker repo={repo} setRepo={setRepo} projects={props.data.projects} />
    <GhError error={gh.error} />
    {pending.length > 0 && <div className="callout yellow"><span className="ico"><Ic icon={Hourglass} size={18} /></span><div>
      <b>{pending.length} ticket(s) pending GitHub sync.</b> They&apos;re saved locally with the exact issue payload.
      Set <code>GITHUB_TOKEN</code> in <code>apps/server/.env</code> and new tickets will create real GitHub issues.
      Note: Muse&apos;s GitHub App still can&apos;t write to life.dev until the repo is selected in its installation.</div></div>}
    <Toolbar {...props} page="tickets" options={["board", "table", "list"]} newLabel="New ticket"
      onNew={() => props.openForm("tickets", { title:"", repo, label:"", priority:"med", status:"todo", body:"" })} />
    <QuickAdd placeholder="New ticket title… (creates local + GitHub if token set)" go={props.go} openForm={props.openForm}
      onAdd={async t => { await post("/api/tickets-create", { title: t, repo, priority: "med" }); props.say("Ticket created"); await props.load(); }} />
    {props.views.tickets === "board" && <Board columns={["todo", "doing", "review", "done"]} rows={local}
      colOf={(t: Doc) => t.status || "todo"}
      onMove={(id: string, c: string) => props.update("tickets", id, { status: c }, "Moved")}
      onAdd={(c: string) => props.openForm("tickets", { title:"", repo, label:"", priority:"med", status: c, body:"" })}
      renderCard={card} />}
    {props.views.tickets !== "board" && local.map((t: Doc) => <div className="row" key={t.id}>
      <Ic icon={Ticket} size={16} /><span className="grow">{t.title}<span className="sub">{t.repo} · {t.sync}</span></span>
      <Tag v={t.status} /><Tag v={t.priority} />
      <RowActions onEdit={() => props.openForm("tickets", { ...t }, t.id)} onDelete={() => props.remove("tickets", t.id)} /></div>)}
    {local.length === 0 && <Empty icon={Ticket} text="No local tickets yet — file the first one." cta="Add ticket" onCta={() => props.openForm("tickets", { ...defaultFields("tickets"), repo })} />}
    <h2 className="block-h"><Ic icon={FolderGit2} size={20} />GitHub issues — {repo}</h2>
    <div className="seg" style={{ marginBottom: 10 }}>{["open", "closed", "all"].map(s =>
      <button key={s} className={ghState === s ? "on" : ""} onClick={() => setGhState(s)}>{s}</button>)}</div>
    {gh.loading && <div className="skel" style={{ width: "55%" }} />}
    {!gh.loading && gh.items.length === 0 && !gh.error && <p className="muted inline-title">No {ghState} issues. Clean board<Ic icon={PartyPopper} size={16} /></p>}
    {gh.items.map((i: Doc) => <div className="row" key={i.number}>
      <StatusDot color={i.state === "open" ? "var(--green)" : "var(--purple)"} />
      <span className="grow"><a href={i.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{i.number} {i.title}</a>
        <span className="sub">by {i.author} · {i.comments} comments · {(i.assignees || []).join(", ") || "unassigned"} · updated {fmtDate(i.updatedAt)}</span></span>
      {(i.labels || []).map((l: string, li: number) => <Tag key={`${l}-${li}`} v={l} />)}<Tag v={i.state} /></div>)}
  </>;
}

function PRs(props: any) {
  const [repo, setRepo] = useState(DEFAULT_REPOS[0]);
  const [state, setState] = useState("all");
  const gh = useGitHub(`/api/github/prs?repo=${encodeURIComponent(repo)}&state=${state}`);
  const rows = filtered(gh.items, props.search.prs);
  const icon = (p: Doc) => <StatusDot color={p.state === "merged" ? "var(--purple)" : p.draft ? "var(--faint)" : p.state === "open" ? "var(--green)" : "var(--red)"} />;
  return <>
    <Props items={[[propLabel(GitPullRequest, "PRs"), gh.loading ? "…" : rows.length],
      [propLabelDot("var(--green)", "Open"), gh.items.filter((p: Doc) => p.state === "open" && !p.draft).length],
      [propLabelDot("var(--faint)", "Draft"), gh.items.filter((p: Doc) => p.draft).length],
      [propLabelDot("var(--purple)", "Merged"), gh.items.filter((p: Doc) => p.state === "merged").length]]} />
    <RepoPicker repo={repo} setRepo={setRepo} projects={props.data.projects} />
    <GhError error={gh.error} />
    <Toolbar {...props} page="prs" options={["table", "list", "board"]} />
    <div className="seg" style={{ margin: "10px 0" }}>{["all", "open", "closed"].map(s =>
      <button key={s} className={state === s ? "on" : ""} onClick={() => setState(s)}>{s}</button>)}</div>
    {gh.loading && <div>{[65, 50, 75].map((w, i) => <div key={i} className="skel" style={{ width: w + "%" }} />)}</div>}
    {!gh.loading && rows.length === 0 && !gh.error && <Empty icon={GitPullRequest} text={`No ${state} pull requests in ${repo}.`} cta="Add ticket" onCta={() => props.openForm("tickets", { ...defaultFields("tickets"), repo })} />}
    {props.views.prs === "table" && rows.length > 0 && <div className="table-wrap"><table className="db">
      <thead><tr><th>PR</th><th>State</th><th>Branch</th><th>Author</th><th>Updated</th><th>Checks / review</th></tr></thead>
      <tbody>{rows.map((p: Doc) => <tr key={p.number}>
        <td><span className="inline-title">{icon(p)}<a href={p.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}><b>#{p.number}</b> {p.title}</a></span>
          {(p.labels || []).map((l: string, li: number) => <span key={`${l}-${li}`}> <Tag v={l} /></span>)}</td>
        <td><Tag v={p.draft ? "draft" : p.state} /></td>
        <td className="muted small">{p.head} → {p.base}</td><td className="muted">{p.author}</td>
        <td className="muted">{fmtDate(p.updatedAt)}</td>
        <td className="faint small"><span className="inline-title">open PR<Ic icon={ArrowUpRight} size={12} /></span></td></tr>)}</tbody></table></div>}
    {props.views.prs === "list" && rows.map((p: Doc) => <div className="row" key={p.number}>
      {icon(p)}<span className="grow"><a href={p.url} target="_blank" rel="noreferrer" style={{ color: "var(--text)" }}>#{p.number} {p.title}</a>
      <span className="sub">{p.head} → {p.base} · by {p.author} · {fmtDate(p.updatedAt)}</span></span>
      <Tag v={p.draft ? "draft" : p.state} /></div>)}
    {props.views.prs === "board" && <Board columns={["open", "draft", "merged", "closed"]} rows={rows}
      colOf={(p: Doc) => p.draft ? "draft" : p.state} onMove={() => props.say("PR state lives on GitHub — open the PR to change it")}
      renderCard={(p: Doc) => <><b className="inline-title">{icon(p)}#{p.number} {p.title}</b><p>{p.head} → {p.base} · by {p.author}</p>
        <div className="foot"><a href={p.url} target="_blank" rel="noreferrer" className="inline-title">Open on GitHub<Ic icon={ArrowUpRight} size={12} /></a></div></>} />}
    <p className="faint small" style={{ marginTop: 16 }}>Checks &amp; review state need per-PR API calls and burn the public rate limit fast; with GITHUB_TOKEN set they can be added. Open the PR for live state.</p>
  </>;
}

/* ---------------- Memory ---------------- */
function MemoryPage(props: any) {
  const { data, update, remove, openForm, askAi } = props;
  const [q, setQ] = useState("");
  const all: Doc[] = data.memories || [];
  const needle = q.trim().toLowerCase();
  const rows = !needle ? all : all.filter(m =>
    [m.title, m.body, ...(Array.isArray(m.tags) ? m.tags : [])].join(" ").toLowerCase().includes(needle));
  const pinned = rows.filter(m => m.pinned);
  const rest = rows.filter(m => !m.pinned);
  const newMemory = () => openForm("memories", defaultFields("memories"));
  const editMemory = (m: Doc) => openForm("memories",
    { title: m.title || "", body: m.body || "", tagsText: (m.tags || []).join(", "), pinned: !!m.pinned, source: m.source || "manual" }, m.id);
  const card = (m: Doc) => <div className={`memory-card ${m.pinned ? "pinned" : ""}`} key={m.id}>
    <div className="memory-head">
      <b>{m.title || "Untitled memory"}</b>
      {m.pinned && <span className="tag yellow"><Ic icon={Pin} size={12} />pinned</span>}
      <span className={`tag ${m.source === "agent" ? "purple" : "blue"}`}>{m.source === "agent" ? <><Ic icon={Bot} size={12} />agent</> : <><Ic icon={PenLine} size={12} />manual</>}</span>
      <span style={{ flex: 1 }} />
      <button className={`mini-btn ${m.pinned ? "pin-on" : ""}`} title={m.pinned ? "Unpin" : "Pin — always sent to the agent"}
        aria-label={`${m.pinned ? "Unpin" : "Pin"} ${m.title}`}
        onClick={() => update("memories", m.id, { pinned: !m.pinned }, m.pinned ? "Unpinned" : "Pinned")}><Ic icon={Pin} size={14} /></button>
      <RowActions onEdit={() => editMemory(m)} onDelete={() => remove("memories", m.id)} />
    </div>
    {m.body && <p className="memory-body">{m.body}</p>}
    {(m.tags || []).length > 0 && <div className="memory-tags">
      {(m.tags || []).map((t: string, ti: number) => <Tag key={`${t}-${ti}`} v={t} />)}</div>}
  </div>;
  return <>
    <div className="callout"><span className="ico"><Ic icon={Brain} size={18} /></span><div>
      Things your AI agent should remember. Pinned memories always go to the agent.
      <span className="muted"> Add facts, preferences and rules here — the agent reads them before answering.</span></div></div>
    <Props items={[[propLabel(Brain, "Memories"), all.length], [propLabel(Pin, "Pinned"), all.filter(m => m.pinned).length],
      [propLabel(Bot, "From agent"), all.filter(m => m.source === "agent").length]]} />
    <div className="memory-bar">
      <label className="db-search memory-search"><Ic icon={Search} size={14} /><input placeholder="Search title, body or tags…" value={q}
        aria-label="Search memories" onChange={e => setQ(e.target.value)} /></label>
      <span style={{ flex: 1 }} />
      <button className="btn ghost" onClick={() => askAi("Remember that ")}><Ic icon={Sparkles} size={16} />Ask AI to remember</button>
      <button className="new-btn" onClick={newMemory}><Ic icon={Plus} size={14} />Add memory</button>
    </div>
    {all.length === 0 && <Empty icon={Brain} text="No memories yet — teach your agent the first thing."
      cta="Add memory" onCta={newMemory} />}
    {all.length > 0 && rows.length === 0 && <Empty icon={Search} text={`No memories match “${q}”.`}
      cta="Clear search" onCta={() => setQ("")} />}
    {pinned.length > 0 && <>
      <h2 className="block-h"><Ic icon={Pin} size={20} />Pinned — always with the agent</h2>
      <div className="memory-grid">{pinned.map(card)}</div>
    </>}
    {rest.length > 0 && <>
      <h2 className="block-h">{pinned.length > 0 ? "All memories" : "Memories"}</h2>
      <div className="memory-grid">{rest.map(card)}</div>
    </>}
  </>;
}

/* ---------------- Canvases ----------------
   Widgets render ONLY from already-loaded collections / scoreboard, plus
   GitHub issues/PRs fetched per-repo. No arbitrary URLs, no code. */
const WIDGET_TYPES: [string, string, LucideIcon][] = [
  ["stat", "Stat", Hash], ["list", "List", List], ["chart", "Chart", ChartColumn], ["table", "Table", Table2],
  ["text", "Text", Type], ["progress", "Progress", Target], ["calendar", "Calendar", CalendarDays],
];
const WIDGET_SOURCES: [string, string, LucideIcon][] = [
  ["todos", "Todos", SquareCheck], ["expenses", "Expenses", Wallet], ["content", "Content", PenLine],
  ["goals", "Goals", Target], ["habits", "Habits", Flame], ["notes", "Notes", NotebookPen],
  ["money", "Money / Upwork", Briefcase], ["inboxfm", "InboxFM", Mailbox],
  ["projects", "Projects", FolderKanban], ["memories", "Memories", Brain], ["scoreboard", "Scoreboard", Trophy],
  ["github_issues", "GitHub issues", Ticket], ["github_prs", "GitHub PRs", GitPullRequest],
];
const WIDGET_SOURCE_LABEL: Record<string, string> =
  Object.fromEntries(WIDGET_SOURCES.map(([v, l]) => [v, l]));
const WIDGET_SOURCE_ICON: Record<string, LucideIcon> =
  Object.fromEntries(WIDGET_SOURCES.map(([v, , icon]) => [v, icon]));
const WIDGET_TYPE_ICON: Record<string, LucideIcon> =
  Object.fromEntries(WIDGET_TYPES.map(([v, , icon]) => [v, icon]));
const SOURCE_PAGE: Record<string, PageId> = {
  todos: "todos", expenses: "expenses", content: "content", goals: "goals", habits: "habits",
  notes: "notes", money: "money", inboxfm: "inboxfm", projects: "projects", memories: "memory",
  github_issues: "tickets", github_prs: "prs",
};
const TABLE_DEFAULTS: Record<string, string[]> = {
  todos: ["title", "status", "priority", "due"], expenses: ["title", "category", "date", "amount"],
  content: ["title", "platform", "stage"], goals: ["title", "status", "progress", "due"],
  habits: ["name"], notes: ["title", "tags"], money: ["title", "stage", "amount", "currency"],
  inboxfm: ["title", "signups", "activated", "postsShipped"], projects: ["title", "repo", "status", "progress"],
  memories: ["title", "source", "pinned"], github_issues: ["number", "title", "state", "author"],
  github_prs: ["number", "title", "state", "author"], scoreboard: ["title"],
};
const GROUP_DEFAULTS: Record<string, string> = {
  todos: "status", expenses: "category", content: "stage", goals: "status", habits: "name",
  notes: "tags", money: "stage", inboxfm: "title", projects: "status", memories: "source",
  github_issues: "state", github_prs: "state",
};
const widgetUid = () => `w${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const getPath = (obj: any, path?: string) =>
  !path ? undefined : String(path).split(".").reduce((o: any, k: string) => (o == null ? undefined : o[k]), obj);
function formatVal(v: any): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "yes" : "no";
  if (Array.isArray(v)) return v.join(", ") || "—";
  if (typeof v === "object") return JSON.stringify(v).slice(0, 60);
  if (typeof v === "number") return v.toLocaleString("en-IN");
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return fmtDate(s);
  return s;
}
const rowTitle = (r: Doc) => r.title || r.name || r.label || (r.number ? `#${r.number}` : "Untitled");
function rowMeta(r: Doc, source: string): string {
  const bits: string[] = [];
  if (source === "github_issues" || source === "github_prs") {
    if (r.number) bits.push(`#${r.number}`);
    if (r.state) bits.push(r.draft ? "draft" : r.state);
    if (r.author) bits.push(`by ${r.author}`);
    if (r.updatedAt) bits.push(fmtDate(r.updatedAt));
    return bits.join(" · ");
  }
  for (const k of ["status", "stage", "category", "priority", "platform", "project", "source", "kind"])
    if (r[k]) bits.push(String(r[k]));
  if (r.amount !== undefined && r.amount !== null && r.amount !== "")
    bits.push(source === "expenses" ? inr(r.amount) : `${r.amount}${r.currency ? ` ${r.currency}` : ""}`);
  if (r.progress !== undefined && r.progress !== null) bits.push(`${r.progress}%`);
  const when = r.due || r.date || r.nextRenewal || r.createdAt;
  if (when) bits.push(fmtDate(when));
  if (r.pinned) bits.push("pinned");
  return bits.join(" · ");
}
/** filterField/filterValue equality ("not:x" means != x) + sortField asc/desc. */
function applyFilterSort(rows: Doc[], config: any = {}): Doc[] {
  let out = rows.slice();
  const { filterField, filterValue, sortField, sortDir } = config || {};
  if (filterField && filterValue !== undefined && filterValue !== null && filterValue !== "") {
    const raw = String(filterValue);
    const negate = raw.startsWith("not:");
    const want = negate ? raw.slice(4) : raw;
    out = out.filter(r => {
      const got = getPath(r, filterField);
      const eq = String(got ?? "").toLowerCase() === want.toLowerCase();
      return negate ? !eq : eq;
    });
  }
  if (sortField) {
    const dir = sortDir === "desc" ? -1 : 1;
    out.sort((a, b) => {
      const va = getPath(a, sortField), vb = getPath(b, sortField);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va ?? "").localeCompare(String(vb ?? "")) * dir;
    });
  }
  return out;
}
/** Tiny safe markdown-lite: headings, bold, lists, line breaks. No raw HTML. */
function mdInline(text: string, keyPrefix: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4
      ? <b key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</b>
      : <span key={`${keyPrefix}-${i}`}>{part}</span>);
}
function MarkdownLite({ text }: { text: string }) {
  const blocks: any[] = [];
  let list: string[] = [];
  const flush = (key: string) => {
    if (list.length) { blocks.push(<ul className="md-list" key={key}>{list.map((li, i) => <li key={i}>{mdInline(li, `${key}-${i}`)}</li>)}</ul>); list = []; }
  };
  String(text || "").split("\n").forEach((line, i) => {
    const t = line.trim();
    if (/^[-*]\s+/.test(t)) { list.push(t.replace(/^[-*]\s+/, "")); return; }
    flush(`ul-${i}`);
    if (!t) return;
    if (t.startsWith("### ")) blocks.push(<h5 className="md-h" key={i}>{mdInline(t.slice(4), `h${i}`)}</h5>);
    else if (t.startsWith("## ")) blocks.push(<h4 className="md-h" key={i}>{mdInline(t.slice(3), `h${i}`)}</h4>);
    else if (t.startsWith("# ")) blocks.push(<h3 className="md-h" key={i}>{mdInline(t.slice(2), `h${i}`)}</h3>);
    else blocks.push(<p className="md-p" key={i}>{mdInline(t, `p${i}`)}</p>);
  });
  flush("ul-end");
  return <div className="md-lite">{blocks.length ? blocks : <p className="muted">Empty text widget — edit it to add words.</p>}</div>;
}

function canvasTemplate(name: string): Doc[] {
  const w = (type: string, title: string, source: string, size: string, config: any = {}) =>
    ({ id: widgetUid(), type, title, source, size, config });
  switch (name) {
    case "lockin": return [
      w("stat", "Lock-in day", "scoreboard", "sm", { field: "lockIn.day", labelField: "of 30 days" }),
      w("stat", "Todos open", "todos", "sm", { aggregate: "count", filterField: "status", filterValue: "not:done" }),
      w("stat", "Spent this month", "scoreboard", "sm", { field: "expenses.spent", labelField: "₹ this month" }),
      w("stat", "InboxFM activated", "scoreboard", "sm", { field: "inboxfm.activated", labelField: "activated users" }),
      w("list", "Next todos", "todos", "md", { limit: 5, filterField: "status", filterValue: "not:done", sortField: "due", sortDir: "asc" }),
      w("progress", "Goals progress", "goals", "md", { field: "progress", filterField: "status", filterValue: "active" }),
      w("chart", "Spend by category", "expenses", "md", { groupBy: "category", aggregate: "sum", valueField: "amount", chartType: "bar", filterField: "kind", filterValue: "expense" }),
      w("list", "Content pipeline", "content", "md", { limit: 5, filterField: "stage", filterValue: "not:posted" }),
    ];
    case "money": return [
      w("stat", "Spent (all time)", "expenses", "sm", { aggregate: "sum", valueField: "amount", filterField: "kind", filterValue: "expense" }),
      w("stat", "Income (all time)", "expenses", "sm", { aggregate: "sum", valueField: "amount", filterField: "kind", filterValue: "income" }),
      w("stat", "Proposals sent", "money", "sm", { aggregate: "count" }),
      w("stat", "Posts shipped", "content", "sm", { aggregate: "count", filterField: "stage", filterValue: "posted" }),
      w("chart", "Spend by category", "expenses", "md", { groupBy: "category", aggregate: "sum", valueField: "amount", chartType: "bar", filterField: "kind", filterValue: "expense" }),
      w("chart", "Content by stage", "content", "md", { groupBy: "stage", aggregate: "count", chartType: "bar" }),
      w("list", "Money pipeline", "money", "md", { limit: 6, sortField: "createdAt", sortDir: "desc" }),
      w("table", "Recent expenses", "expenses", "lg", { limit: 8, sortField: "date", sortDir: "desc" }),
    ];
    case "simple": return [
      w("text", "Notes to self", "", "md", { text: "# Focus\nOne **InboxFM** ship, one distribution rep, one money rep.\n- Keep it real\n- Ship, then polish" }),
      w("list", "Open todos", "todos", "md", { limit: 8, filterField: "status", filterValue: "not:done", sortField: "due", sortDir: "asc" }),
    ];
    default: return [];
  }
}

function Canvases(props: any) {
  const { data, sb, go, say, load, askAi, selectedCanvasId, setSelectedCanvasId } = props;
  const canvases: Doc[] = data.canvases || [];
  const canvas = canvases.find(c => c.id === selectedCanvasId)
    || canvases.find(c => c.isDefault) || canvases[0] || null;
  const [canvasForm, setCanvasForm] = useState<any>(null); // {mode:"new"|"edit", id?, title, description, template, isDefault}
  const [widgetForm, setWidgetForm] = useState<any>(null); // {widgetId?, fields}
  const [confirmDelete, setConfirmDelete] = useState<Doc | null>(null);
  const [ghCache, setGhCache] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);

  const widgets: Doc[] = Array.isArray(canvas?.widgets) ? canvas.widgets : [];

  /* GitHub widget data: fetch per source+repo on canvas view, cached in state. */
  useEffect(() => {
    const needed = new Map<string, { source: string; repo: string }>();
    for (const w of widgets) {
      if (w.source === "github_issues" || w.source === "github_prs") {
        const repo = w.config?.repo || "Mihir-Rabari/life.dev";
        needed.set(`${w.source}:${repo}`, { source: w.source, repo });
      }
    }
    for (const [key, { source, repo }] of needed) {
      if (ghCache[key]) continue;
      setGhCache(c => ({ ...c, [key]: { loading: true, items: [] } }));
      const path = source === "github_issues"
        ? `/api/github/issues?repo=${encodeURIComponent(repo)}`
        : `/api/github/prs?repo=${encodeURIComponent(repo)}`;
      api(path)
        .then(d => setGhCache(c => ({ ...c, [key]: { loading: false, items: d.items || [], error: d.ok === false ? (d.detail || d.error || "GitHub error") : "" } })))
        .catch(e => setGhCache(c => ({ ...c, [key]: { loading: false, items: [], error: String(e.message || e) } })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvas?.id, JSON.stringify(widgets.map(w => [w.source, w.config?.repo]))]);

  const clearDefaults = async (exceptId?: string) => {
    const others = canvases.filter(c => c.isDefault && c.id !== exceptId);
    await Promise.allSettled(others.map(c => patch(`/api/canvases/${c.id}`, { isDefault: false })));
  };
  const saveCanvasForm = async () => {
    if (!canvasForm || busy) return;
    setBusy(true);
    try {
      if (canvasForm.mode === "new") {
        if (canvasForm.isDefault) await clearDefaults();
        const created = await post("/api/canvases", {
          title: canvasForm.title.trim() || "Untitled canvas",
          description: canvasForm.description || "",
          isDefault: !!canvasForm.isDefault,
          widgets: canvasTemplate(canvasForm.template || "blank"),
        });
        if (created?.id) setSelectedCanvasId(created.id);
        say("Canvas created");
      } else {
        if (canvasForm.isDefault) await clearDefaults(canvasForm.id);
        await patch(`/api/canvases/${canvasForm.id}`, {
          title: canvasForm.title.trim() || "Untitled canvas",
          description: canvasForm.description || "",
          isDefault: !!canvasForm.isDefault,
        });
        say("Canvas saved");
      }
      setCanvasForm(null); await load();
    } catch { say("Couldn't save canvas — is the API running?"); }
    setBusy(false);
  };
  const duplicateCanvas = async () => {
    if (!canvas || busy) return;
    setBusy(true);
    try {
      const copy = await post("/api/canvases", {
        title: `${canvas.title || "Canvas"} copy`, description: canvas.description || "", isDefault: false,
        widgets: widgets.map(w => ({ ...w, id: widgetUid(), config: { ...(w.config || {}) } })),
      });
      if (copy?.id) setSelectedCanvasId(copy.id);
      say("Canvas duplicated"); await load();
    } catch { say("Duplicate failed — is the API running?"); }
    setBusy(false);
  };
  const toggleHome = async () => {
    if (!canvas || busy) return;
    setBusy(true);
    try {
      if (!canvas.isDefault) await clearDefaults(canvas.id);
      await patch(`/api/canvases/${canvas.id}`, { isDefault: !canvas.isDefault });
      say(canvas.isDefault ? "Home canvas unset" : `“${canvas.title}” is your home canvas`);
      await load();
    } catch { say("Couldn't update home canvas — is the API running?"); }
    setBusy(false);
  };
  const deleteCanvas = async () => {
    if (!confirmDelete) return;
    try {
      await del(`/api/canvases/${confirmDelete.id}`);
      if (selectedCanvasId === confirmDelete.id) setSelectedCanvasId("");
      setConfirmDelete(null); say("Canvas deleted"); await load();
    } catch { say("Delete failed — is the API running?"); }
  };
  const patchWidgets = async (next: Doc[], msg = "Canvas updated") => {
    if (!canvas) return;
    try { await patch(`/api/canvases/${canvas.id}`, { widgets: next }); say(msg); await load(); }
    catch { say("Couldn't save widgets — is the API running?"); }
  };
  const moveWidget = (i: number, dir: number) => {
    const j = i + dir;
    if (j < 0 || j >= widgets.length) return;
    const next = widgets.slice(); [next[i], next[j]] = [next[j], next[i]];
    patchWidgets(next, "Widget moved");
  };
  const resizeWidget = (i: number) => {
    const order = ["sm", "md", "lg"];
    const nextSize = order[(order.indexOf(widgets[i].size || "md") + 1) % order.length];
    patchWidgets(widgets.map((w, ix) => ix === i ? { ...w, size: nextSize } : w), `Widget size: ${nextSize}`);
  };
  const removeWidget = (i: number) => patchWidgets(widgets.filter((_, ix) => ix !== i), "Widget removed");

  const openWidgetForm = (w?: Doc) => setWidgetForm({
    widgetId: w?.id,
    fields: {
      type: w?.type || "list", title: w?.title || "", source: w?.source || "todos", size: w?.size || "md",
      aggregate: w?.config?.aggregate || "count", valueField: w?.config?.valueField || "",
      groupBy: w?.config?.groupBy || "", chartType: w?.config?.chartType || "bar",
      limit: w?.config?.limit ?? "", filterField: w?.config?.filterField || "",
      filterValue: w?.config?.filterValue ?? "", sortField: w?.config?.sortField || "",
      sortDir: w?.config?.sortDir || "asc", field: w?.config?.field || "",
      labelField: w?.config?.labelField || "", text: w?.config?.text || "",
      target: w?.config?.target ?? "", repo: w?.config?.repo || "",
    },
  });
  const saveWidgetForm = async () => {
    if (!widgetForm || !canvas || busy) return;
    const f = widgetForm.fields;
    const config: any = {};
    for (const k of ["aggregate", "valueField", "groupBy", "chartType", "filterField", "filterValue",
      "sortField", "sortDir", "field", "labelField", "text", "repo"])
      if (f[k] !== "" && f[k] !== undefined && f[k] !== null) config[k] = f[k];
    if (f.limit !== "" && f.limit !== undefined) config.limit = Number(f.limit);
    if (f.target !== "" && f.target !== undefined) config.target = Number(f.target);
    const widget: Doc = {
      id: widgetForm.widgetId || widgetUid(), type: f.type,
      title: f.title.trim() || WIDGET_TYPES.find(([t]) => t === f.type)?.[1] || "Widget",
      source: f.type === "text" ? "" : f.source, size: f.size, config,
    };
    const next = widgetForm.widgetId
      ? widgets.map(w => w.id === widgetForm.widgetId ? widget : w)
      : [...widgets, widget];
    setBusy(true);
    await patchWidgets(next, widgetForm.widgetId ? "Widget saved" : "Widget added");
    setBusy(false); setWidgetForm(null);
  };

  const askAiBuild = () => askAi("Make a canvas showing ");

  return <>
    <div className="canvas-picker" role="tablist" aria-label="Your canvases">
      {canvases.map(c => <button key={c.id} role="tab" aria-selected={canvas?.id === c.id}
        className={`canvas-chip ${canvas?.id === c.id ? "on" : ""}`}
        onClick={() => setSelectedCanvasId(c.id)}>
        <Ic icon={c.isDefault ? HomeIcon : LayoutDashboard} size={14} />{c.title || "Untitled"}</button>)}
      <button className="canvas-chip add" onClick={() => setCanvasForm({ mode: "new", title: "", description: "", template: "blank", isDefault: canvases.length === 0 })}>
        <Ic icon={Plus} size={14} />New canvas</button>
      <button className="canvas-chip ai" onClick={askAiBuild}><Ic icon={Sparkles} size={14} />Ask AI to build</button>
    </div>

    {!canvas && <Empty icon={LayoutDashboard} text="No canvases yet — build your first dashboard, or let AI draft one for you."
      cta="New canvas" onCta={() => setCanvasForm({ mode: "new", title: "", description: "", template: "lockin", isDefault: true })} />}
    {!canvas && <div style={{ textAlign: "center", marginTop: -14 }}>
      <button className="btn ghost" onClick={askAiBuild}><Ic icon={Sparkles} size={16} />Ask AI to build one</button></div>}

    {canvas && <>
      <div className="canvas-head">
        <div className="canvas-head-main">
          <h2>{canvas.title || "Untitled canvas"}{canvas.isDefault && <span className="tag yellow" style={{ marginLeft: 8 }}><Ic icon={HomeIcon} size={12} />home</span>}</h2>
          {canvas.description && <p className="muted">{canvas.description}</p>}
        </div>
        <div className="canvas-actions">
          <button className="new-btn" onClick={() => openWidgetForm()}><Ic icon={Plus} size={14} />Add widget</button>
          <button className="btn ghost" onClick={askAiBuild}><Ic icon={Sparkles} size={16} />Ask AI</button>
          <button className="btn ghost" onClick={toggleHome}><Ic icon={Star} size={16} className={canvas.isDefault ? "icon-filled" : undefined} />{canvas.isDefault ? "Home" : "Set as home"}</button>
          <button className="btn ghost" onClick={() => setCanvasForm({ mode: "edit", id: canvas.id, title: canvas.title || "", description: canvas.description || "", template: "blank", isDefault: !!canvas.isDefault })}><Ic icon={Pencil} size={16} />Edit</button>
          <button className="btn ghost" onClick={duplicateCanvas}><Ic icon={Copy} size={16} />Duplicate</button>
          <button className="btn danger" onClick={() => setConfirmDelete(canvas)}><Ic icon={Trash2} size={16} />Delete</button>
        </div>
      </div>

      {widgets.length === 0
        ? <div className="empty canvas-empty"><span className="ico"><Ic icon={LayoutGrid} size={34} strokeWidth={1.75} /></span>
            <p>This canvas is blank. Add a widget, or describe what you want and let AI build it.</p>
            <div className="canvas-empty-btns">
              <button className="btn primary" onClick={() => openWidgetForm()}><Ic icon={Plus} size={16} />Add widget</button>
              <button className="btn ghost" onClick={askAiBuild}><Ic icon={Sparkles} size={16} />Ask AI to build</button>
            </div></div>
        : <div className="canvas-grid">
            {widgets.map((w, i) => <WidgetCard key={w.id || `w-${i}`} widget={w} index={i} total={widgets.length}
              data={data} sb={sb} ghCache={ghCache} go={go}
              onMove={moveWidget} onResize={resizeWidget} onRemove={removeWidget}
              onEdit={() => openWidgetForm(w)} />)}
          </div>}
    </>}

    {canvasForm && <Modal title={canvasForm.mode === "new" ? "New canvas" : "Edit canvas"}
      sub={canvasForm.mode === "new" ? "Start blank, or steal a template and tweak it." : "Rename it, or make it your home canvas."}
      onClose={() => setCanvasForm(null)}
      footer={<><button className="btn ghost" onClick={() => setCanvasForm(null)}>Cancel</button>
        <button className="btn primary" disabled={busy} onClick={saveCanvasForm}>
          {busy ? "Saving…" : canvasForm.mode === "new" ? "Create canvas" : "Save changes"}</button></>}>
      <div className="form-grid">
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="cv-title">Title</label>
          <input id="cv-title" value={canvasForm.title} placeholder="Lock-in HQ"
            onChange={e => setCanvasForm({ ...canvasForm, title: e.target.value })} /></div>
        <div className="field" style={{ gridColumn: "1 / -1" }}>
          <label htmlFor="cv-desc">Description</label>
          <textarea id="cv-desc" rows={2} value={canvasForm.description} placeholder="What is this canvas for?"
            onChange={e => setCanvasForm({ ...canvasForm, description: e.target.value })} /></div>
        {canvasForm.mode === "new" && <div className="field">
          <label htmlFor="cv-template">Start from</label>
          <select id="cv-template" value={canvasForm.template}
            onChange={e => setCanvasForm({ ...canvasForm, template: e.target.value })}>
            <option value="blank">Blank</option>
            <option value="lockin">Lock-in HQ</option>
            <option value="money">Money + Content</option>
            <option value="simple">Simple list</option>
          </select></div>}
        <div className="field">
          <label className="check-field"><input type="checkbox" checked={!!canvasForm.isDefault}
            onChange={e => setCanvasForm({ ...canvasForm, isDefault: e.target.checked })} />
            <Ic icon={HomeIcon} size={14} />Home canvas (linked from Dashboard)</label></div>
      </div>
    </Modal>}

    {widgetForm && <WidgetEditor form={widgetForm} setForm={setWidgetForm} onSave={saveWidgetForm} busy={busy} />}

    {confirmDelete && <Modal title="Delete this canvas?" onClose={() => setConfirmDelete(null)}
      footer={<><button className="btn ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
        <button className="btn danger-solid" onClick={deleteCanvas}>Delete canvas</button></>}>
      <p className="muted" style={{ margin: 0 }}>“{confirmDelete.title}” and its {(confirmDelete.widgets || []).length} widget(s) go away.
        Your todos, expenses and other data stay untouched.</p>
    </Modal>}
  </>;
}

function WidgetEditor({ form, setForm, onSave, busy }: any) {
  const f = form.fields;
  const set = (k: string, v: any) => setForm((prev: any) => ({ ...prev, fields: { ...prev.fields, [k]: v } }));
  const isText = f.type === "text";
  const isGithub = f.source === "github_issues" || f.source === "github_prs";
  const showAggregate = ["stat", "chart", "progress"].includes(f.type) && f.source !== "scoreboard";
  const showGroup = f.type === "chart";
  const showListCfg = ["list", "table", "chart", "stat", "progress", "calendar"].includes(f.type) && f.source !== "scoreboard";
  const field = (k: string, label: string, placeholder = "", type = "text") =>
    <div className="field" key={k}><label htmlFor={`wf-${k}`}>{label}</label>
      <input id={`wf-${k}`} type={type} value={f[k] ?? ""} placeholder={placeholder}
        onChange={e => set(k, e.target.value)} /></div>;
  const select = (k: string, label: string, opts: [string, string, LucideIcon?][]) => {
    const currentIcon = opts.find(([v]) => v === f[k])?.[2];
    return <div className="field" key={k}>
      <label htmlFor={`wf-${k}`}>{currentIcon && <Ic icon={currentIcon} size={14} />}{label}</label>
      <select id={`wf-${k}`} value={f[k]} onChange={e => set(k, e.target.value)}>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>;
  };
  return <Modal wide title={form.widgetId ? "Edit widget" : "Add widget"}
    sub="Widgets read your existing data — no code, no external URLs." onClose={() => setForm(null)}
    footer={<><button className="btn ghost" onClick={() => setForm(null)}>Cancel</button>
      <button className="btn primary" disabled={busy} onClick={onSave}>{busy ? "Saving…" : form.widgetId ? "Save widget" : "Add widget"}</button></>}>
    <div className="form-grid">
      {select("type", "Widget type", WIDGET_TYPES)}
      {field("title", "Title", "e.g. Todos open")}
      {!isText && select("source", "Source", WIDGET_SOURCES)}
      {select("size", "Size", [["sm", "Small (1 col)"], ["md", "Medium (2 col)"], ["lg", "Large (full width)"]])}
      {isGithub && !isText && field("repo", "GitHub repo (owner/name)", "Mihir-Rabari/life.dev")}
      {showAggregate && select("aggregate", "Aggregate", [["count", "Count rows"], ["sum", "Sum a field"]])}
      {showAggregate && f.aggregate === "sum" && field("valueField", "Value field to sum", "amount")}
      {showGroup && field("groupBy", "Group by field", GROUP_DEFAULTS[f.source] || "status")}
      {showGroup && select("chartType", "Chart type", [["bar", "Bar"], ["line", "Line"]])}
      {f.type === "stat" && f.source === "scoreboard" && field("field", "Scoreboard field path", "lockIn.day")}
      {f.type === "stat" && field("labelField", "Caption under number", "of 30 days")}
      {f.type === "progress" && field("field", "Progress field (blank = done/total)", "progress")}
      {f.type === "progress" && field("target", "Target (optional, overrides %)", "30", "number")}
      {f.type === "table" && field("field", "Columns (comma separated, blank = defaults)", (TABLE_DEFAULTS[f.source] || []).join(", "))}
      {f.type === "calendar" && field("field", "Date field (blank = auto)", "due")}
      {showListCfg && ["list", "table", "calendar"].includes(f.type) && field("limit", "Limit", f.type === "table" ? "8" : "5", "number")}
      {showListCfg && field("filterField", "Filter field", "status")}
      {showListCfg && field("filterValue", "Filter value (not:x = exclude)", "not:done")}
      {showListCfg && field("sortField", "Sort field", "due")}
      {showListCfg && select("sortDir", "Sort direction", [["asc", "Ascending"], ["desc", "Descending"]])}
      {isText && <div className="field" style={{ gridColumn: "1 / -1" }}>
        <label htmlFor="wf-text">Text (markdown-lite: # headings, **bold**, - lists)</label>
        <textarea id="wf-text" rows={6} value={f.text}
          placeholder={"# Focus\nOne **ship** today.\n- InboxFM\n- Money rep"}
          onChange={e => set("text", e.target.value)} /></div>}
    </div>
    <p className="faint small" style={{ margin: "14px 0 0" }}>
      Tips: filter value <code>not:done</code> excludes done rows · scoreboard paths look like
      <code> lockIn.day</code>, <code>todos.open</code>, <code>expenses.spent</code>.</p>
  </Modal>;
}

function WidgetCard({ widget: w, index, total, data, sb, ghCache, go, onMove, onResize, onRemove, onEdit }: any) {
  const config = w.config || {};
  const source = w.source || "";
  const isGithub = source === "github_issues" || source === "github_prs";
  const gh = isGithub ? ghCache[`${source}:${config.repo || "Mihir-Rabari/life.dev"}`] : null;
  const rawRows: Doc[] = source === "scoreboard" || w.type === "text" ? []
    : isGithub ? (gh?.items || [])
    : (data[source] || []);
  const rows = applyFilterSort(rawRows, config);
  const limit = Number(config.limit) > 0 ? Number(config.limit) : (w.type === "table" ? 8 : 5);
  const sourcePage = SOURCE_PAGE[source];
  const sumOf = (fieldName?: string) => rows.reduce((s, r) => s + Number(getPath(r, fieldName || "amount") || 0), 0);

  let body: any = null;
  if (w.type === "text") {
    body = <MarkdownLite text={config.text || ""} />;
  } else if (isGithub && gh?.loading && rows.length === 0) {
    body = <div><div className="skel" style={{ width: "70%" }} /><div className="skel" style={{ width: "50%" }} /></div>;
  } else if (isGithub && gh?.error && rows.length === 0) {
    body = <p className="muted small inline-title"><Ic icon={TriangleAlert} size={14} />GitHub: {gh.error}</p>;
  } else if (w.type === "stat") {
    let value: any, caption = config.labelField || "";
    if (source === "scoreboard") {
      value = getPath(sb, config.field || config.valueField || "lockIn.day");
      if (!caption) caption = config.field || "lockIn.day";
    } else if (config.aggregate === "sum") {
      const totalSum = sumOf(config.valueField);
      value = source === "expenses" ? inr(totalSum) : formatVal(totalSum);
      if (!caption) caption = `sum of ${config.valueField || "amount"} · ${rows.length} rows`;
    } else {
      value = rows.length;
      if (!caption) caption = WIDGET_SOURCE_LABEL[source] || source;
    }
    body = <div className="widget-stat"><div className="num">{formatVal(value)}</div>
      <span className="sub">{caption}</span></div>;
  } else if (w.type === "list") {
    body = rows.length === 0 ? <p className="muted small">Nothing here yet.</p>
      : <div>{rows.slice(0, limit).map((r, i) => {
          const inner = <><span className="grow">{rowTitle(r)}
            {rowMeta(r, source) && <span className="sub">{rowMeta(r, source)}</span>}</span>
            {sourcePage && <span className="faint"><Ic icon={ChevronRight} size={14} /></span>}</>;
          return sourcePage
            ? <button className="row widget-row" key={r.id || r.number || i} onClick={() => go(sourcePage)}>{inner}</button>
            : <div className="row widget-row" key={r.id || r.number || i}>{inner}</div>;
        })}</div>;
  } else if (w.type === "chart") {
    const groupBy = config.groupBy || GROUP_DEFAULTS[source] || "status";
    const groups = new Map<string, number>();
    for (const r of rows) {
      const gv = getPath(r, groupBy);
      const keys = Array.isArray(gv) ? (gv.length ? gv : ["—"]) : [gv ?? "—"];
      for (const k of keys)
        groups.set(String(k), (groups.get(String(k)) || 0)
          + (config.aggregate === "sum" ? Number(getPath(r, config.valueField || "amount") || 0) : 1));
    }
    const points = [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
    const max = Math.max(1, ...points.map(([, v]) => v));
    if (points.length === 0) body = <p className="muted small">No data to chart yet.</p>;
    else if (config.chartType === "line") {
      const W = 320, H = 120, pad = 14;
      const xs = (i: number) => points.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (points.length - 1);
      const ys = (v: number) => H - 18 - (v / max) * (H - 36);
      body = <div className="widget-chart">
        <svg viewBox={`0 0 ${W} ${H}`} className="widget-line" role="img" aria-label={`Line chart by ${groupBy}`}>
          <polyline fill="none" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
            points={points.map(([, v], i) => `${xs(i)},${ys(v)}`).join(" ")} />
          {points.map(([label, v], i) => <g key={label}>
            <circle cx={xs(i)} cy={ys(v)} r="3.5" />
            <text x={xs(i)} y={ys(v) - 8} textAnchor="middle" className="chart-val">{formatVal(v)}</text>
          </g>)}
        </svg>
        <div className="chart-labels">{points.map(([label]) => <span key={label} title={label}>{label}</span>)}</div>
      </div>;
    } else {
      body = <div className="widget-chart">{points.map(([label, v]) =>
        <div className="bar-row widget-bar" key={label}><span title={label}>{label}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${(v / max) * 100}%`, background: "var(--blue)" }} /></div>
          <span style={{ textAlign: "right", fontWeight: 600 }}>{source === "expenses" && config.aggregate === "sum" ? inr(v) : formatVal(v)}</span>
        </div>)}</div>;
    }
  } else if (w.type === "table") {
    const cols = String(config.field || "").split(",").map((x: string) => x.trim()).filter(Boolean);
    const fields = cols.length ? cols : (TABLE_DEFAULTS[source] || ["title", "status"]);
    body = rows.length === 0 ? <p className="muted small">Nothing here yet.</p>
      : <div className="table-wrap"><table className="db widget-table">
          <thead><tr>{fields.map((fld, fi) => <th key={`${fld}-${fi}`}>{fld}</th>)}</tr></thead>
          <tbody>{rows.slice(0, limit).map((r, i) =>
            <tr key={r.id || r.number || i}>{fields.map((fld, fi) =>
              <td key={`${fld}-${fi}`}>{formatVal(getPath(r, fld))}</td>)}</tr>)}</tbody>
        </table></div>;
  } else if (w.type === "progress") {
    let pct = 0, caption = "";
    const target = Number(config.target) > 0 ? Number(config.target) : 0;
    if (target) {
      const current = config.aggregate === "sum" ? sumOf(config.valueField || config.field) : rows.length;
      pct = (current / target) * 100;
      caption = `${formatVal(current)} / ${formatVal(target)}`;
    } else if (config.field && rows.some(r => typeof getPath(r, config.field) === "number")) {
      pct = rows.length ? rows.reduce((s, r) => s + Number(getPath(r, config.field) || 0), 0) / rows.length : 0;
      caption = `avg ${config.field} across ${rows.length}`;
    } else if (source === "habits") {
      const done = rows.filter(r => (r.doneDates || []).includes(todayStr())).length;
      pct = rows.length ? (done / rows.length) * 100 : 0;
      caption = `${done} / ${rows.length} done today`;
    } else if (source === "content") {
      const done = rows.filter(r => r.stage === "posted").length;
      pct = rows.length ? (done / rows.length) * 100 : 0;
      caption = `${done} / ${rows.length} posted`;
    } else {
      const done = rows.filter(r => r.status === "done" || r.done === true).length;
      pct = rows.length ? (done / rows.length) * 100 : 0;
      caption = `${done} / ${rows.length} done`;
    }
    const clamped = Math.max(0, Math.min(100, pct));
    body = <div className="widget-progress">
      <div className="num">{Math.round(clamped)}%</div>
      <div className="progress"><i style={{ width: `${clamped}%` }} /></div>
      <span className="sub">{caption}</span></div>;
  } else if (w.type === "calendar") {
    const dateOf = (r: Doc) => String(getPath(r, config.field || "") || r.due || r.start || r.date || r.nextRenewal || r.createdAt || "").slice(0, 10);
    const dated = rows.map(r => ({ r, d: dateOf(r) })).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.d));
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    const firstDow = (new Date(y, m, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: (number | null)[] = [...Array(firstDow).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    const countOn = (day: number) => dated.filter(x => x.d === `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`).length;
    const upcoming = dated.filter(x => x.d >= todayStr()).sort((a, b) => a.d.localeCompare(b.d)).slice(0, limit);
    body = <div className="widget-cal">
      <div className="widget-cal-month">{now.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</div>
      <div className="mini-cal">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={`${d}-${i}`} className="mini-cal-dow">{d}</span>)}
        {cells.map((day, i) => day === null
          ? <span key={`x-${i}`} className="mini-cal-day out" />
          : <span key={day} className={`mini-cal-day ${`${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` === todayStr() ? "today" : ""}`}
              title={countOn(day) ? `${countOn(day)} item(s)` : undefined}>
              {day}{countOn(day) > 0 && <i className="mini-cal-dot" />}</span>)}
      </div>
      {upcoming.length === 0
        ? <p className="muted small" style={{ margin: "8px 0 0" }}>Nothing upcoming.</p>
        : <div style={{ marginTop: 8 }}>{upcoming.map(({ r, d }, i) =>
            <div className="row widget-row" key={r.id || r.number || i}>
              <span className="grow">{rowTitle(r)}</span>
              <span className="faint small">{fmtDate(d)}</span></div>)}</div>}
    </div>;
  } else {
    body = <p className="muted small">Unknown widget type “{w.type}” — edit or remove it.</p>;
  }

  return <section className={`widget size-${["sm", "md", "lg"].includes(w.size) ? w.size : "md"}`}>
    <div className="widget-head">
      <b title={w.title}>{WIDGET_TYPE_ICON[w.type] && <Ic icon={WIDGET_TYPE_ICON[w.type]} size={14} />}<span className="widget-title-text">{w.title || "Widget"}</span></b>
      {source && <span className="tag">{WIDGET_SOURCE_ICON[source] && <Ic icon={WIDGET_SOURCE_ICON[source]} size={12} />}{WIDGET_SOURCE_LABEL[source] || source}</span>}
      <span style={{ flex: 1 }} />
      <button className="mini-btn" title="Move left" aria-label="Move widget left" disabled={index === 0} onClick={() => onMove(index, -1)}><Ic icon={ChevronLeft} size={14} /></button>
      <button className="mini-btn" title="Move right" aria-label="Move widget right" disabled={index === total - 1} onClick={() => onMove(index, 1)}><Ic icon={ChevronRight} size={14} /></button>
      <button className="mini-btn widget-size-btn" title={`Size: ${w.size || "md"} — click to resize`} aria-label="Resize widget" onClick={() => onResize(index)}><Ic icon={Expand} size={12} />{w.size || "md"}</button>
      <button className="mini-btn" title="Edit widget" aria-label="Edit widget" onClick={onEdit}><Ic icon={Pencil} size={14} /></button>
      <button className="mini-btn" title="Remove widget" aria-label="Remove widget" onClick={() => onRemove(index)}><Ic icon={Trash2} size={14} /></button>
    </div>
    <div className="widget-body">{body}</div>
  </section>;
}
