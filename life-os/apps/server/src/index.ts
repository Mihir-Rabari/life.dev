import "dotenv/config";
import express from "express";
import cors from "cors";
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { connectDb, seed, store, type Collection } from "./store.js";
import { registerAiRoutes } from "./ai.js";

const app = express();
app.use(cors()); app.use(express.json({ limit: "1mb" }));
const SECRET = process.env.JWT_SECRET || "dev-secret-change-me";
const sign = (p: object) => { const b = Buffer.from(JSON.stringify(p)).toString("base64url"); return `${b}.${createHmac("sha256", SECRET).update(b).digest("base64url")}`; };
function auth(req: any, res: any, next: any) {
  if (process.env.AUTH_REQUIRED !== "true") return next();
  const t = (req.headers.authorization || "").replace("Bearer ", "");
  const [b, sig] = t.split(".");
  if (!b || sig !== createHmac("sha256", SECRET).update(b).digest("base64url")) return res.status(401).json({ error: "unauthorized" });
  req.user = JSON.parse(Buffer.from(b, "base64url").toString()); next();
}
app.get("/api/health", (_req, res) => res.json({ ok: true, service: "lifeos-api", time: new Date().toISOString() }));

app.post("/api/auth/register", async (req, res) => {
  const { email, password, name } = req.body ?? {};
  if (!email || !password) return res.status(400).json({ error: "email+password required" });
  if ((await store.list("users")).some(u => u.email === email)) return res.status(409).json({ error: "exists" });
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  const user = await store.create("users", { email, name: name || "", salt, hash });
  res.status(201).json({ token: sign({ id: user.id, email }), user: { id: user.id, email, name: user.name } });
});
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  const u: any = (await store.list("users")).find(x => x.email === email);
  if (!u) return res.status(401).json({ error: "invalid" });
  const hash = scryptSync(password || "", u.salt, 64);
  if (!timingSafeEqual(hash, Buffer.from(u.hash, "hex"))) return res.status(401).json({ error: "invalid" });
  res.json({ token: sign({ id: u.id, email }), user: { id: u.id, email, name: u.name } });
});

const cols: Collection[] = ["todos", "notes", "events", "focus", "content", "habits", "money", "inboxfm", "expenses", "budgets", "goals", "journal", "bookmarks", "contacts", "learning", "subscriptions", "reminders", "projects", "tickets", "memories", "canvases"];
for (const c of cols) {
  app.get(`/api/${c}`, auth, async (req, res) => {
    let rows = await store.list(c);
    const q = String(req.query.q || "").toLowerCase();
    if (q) rows = rows.filter(r => JSON.stringify(r).toLowerCase().includes(q));
    res.json(rows);
  });
  app.post(`/api/${c}`, auth, async (req, res) => res.status(201).json(await store.create(c, req.body ?? {})));
  app.patch(`/api/${c}/:id`, auth, async (req, res) => {
    const doc = await store.update(c, req.params.id, req.body ?? {});
    doc ? res.json(doc) : res.status(404).json({ error: "not found" });
  });
  app.delete(`/api/${c}/:id`, auth, async (req, res) => res.json({ deleted: await store.remove(c, req.params.id) }));
}



// ---- GitHub proxy (public API; optional GITHUB_TOKEN env, never committed) ----
const ghCache = new Map<string, { at: number; data: any }>();
async function gh(path: string) {
  const hit = ghCache.get(path);
  if (hit && Date.now() - hit.at < 5 * 60_000) return { ...hit.data, cached: true };
  const headers: Record<string,string> = { accept: "application/vnd.github+json", "user-agent": "lifeos" };
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com${path}`, { headers });
  const remaining = r.headers.get("x-ratelimit-remaining");
  if (r.status === 403 || r.status === 429) {
    const reset = r.headers.get("x-ratelimit-reset");
    const err: any = new Error("github_rate_limited"); err.status = 429;
    err.detail = `GitHub rate limit hit${reset ? `, resets ${new Date(Number(reset)*1000).toISOString()}` : ""}. Set GITHUB_TOKEN in apps/server/.env for higher limits.`;
    if (hit) return { ...hit.data, cached: true, stale: true };
    throw err;
  }
  if (!r.ok) { const err: any = new Error(`github_${r.status}`); err.status = r.status === 404 ? 404 : 502; err.detail = `GitHub API ${r.status} for ${path}`; throw err; }
  const data = { ok: true, rateRemaining: remaining ? Number(remaining) : null, items: await r.json() };
  ghCache.set(path, { at: Date.now(), data });
  return data;
}
const ghRoute = (fn: (req: any) => Promise<any>) => async (req: any, res: any) => {
  try { res.json(await fn(req)); }
  catch (e: any) { res.status(e.status || 502).json({ ok: false, error: e.message, detail: e.detail || e.message, items: [] }); }
};
const repoParam = (req: any) => {
  const repo = String(req.query.repo || "Mihir-Rabari/life.dev");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) { const e: any = new Error("bad_repo"); e.status = 400; e.detail = "repo must be owner/name"; throw e; }
  return repo;
};
app.get("/api/github/repos", auth, ghRoute(async req => {
  const user = String(req.query.user || "Mihir-Rabari").replace(/[^\w-]/g, "");
  const d = await gh(`/users/${user}/repos?per_page=100&sort=updated`);
  return { ...d, items: (d.items as any[]).map(r => ({ fullName: r.full_name, name: r.name, description: r.description, stars: r.stargazers_count, forks: r.forks_count, openIssues: r.open_issues_count, language: r.language, url: r.html_url, updatedAt: r.updated_at, private: r.private })) };
}));
app.get("/api/github/issues", auth, ghRoute(async req => {
  const repo = repoParam(req); const state = ["open","closed","all"].includes(String(req.query.state)) ? req.query.state : "open";
  const d = await gh(`/repos/${repo}/issues?state=${state}&per_page=100`);
  return { ...d, repo, items: (d.items as any[]).filter(i => !i.pull_request).map(i => ({ number: i.number, title: i.title, state: i.state, labels: (i.labels||[]).map((l:any)=>l.name), assignees: (i.assignees||[]).map((a:any)=>a.login), comments: i.comments, url: i.html_url, createdAt: i.created_at, updatedAt: i.updated_at, author: i.user?.login })) };
}));
app.get("/api/github/prs", auth, ghRoute(async req => {
  const repo = repoParam(req); const state = ["open","closed","all"].includes(String(req.query.state)) ? req.query.state : "all";
  const d = await gh(`/repos/${repo}/pulls?state=${state}&per_page=100&sort=updated&direction=desc`);
  return { ...d, repo, items: (d.items as any[]).map(i => ({ number: i.number, title: i.title, state: i.merged_at ? "merged" : i.state, draft: !!i.draft, labels: (i.labels||[]).map((l:any)=>l.name), author: i.user?.login, url: i.html_url, createdAt: i.created_at, updatedAt: i.updated_at, mergedAt: i.merged_at, head: i.head?.ref, base: i.base?.ref,
    checks: null, review: null, note: "Checks/review need per-PR API calls (rate-limited without token); open PR for live state." })) };
}));
// Create ticket: local always; GitHub issue only when GITHUB_TOKEN configured, else pending-sync queue with exact payload.
app.post("/api/tickets-create", auth, async (req, res) => {
  const { title, body = "", repo = "Mihir-Rabari/life.dev", label = "", priority = "med", status = "todo" } = req.body ?? {};
  if (!title) return res.status(400).json({ error: "title required" });
  const payload = { title, body, labels: label ? [label] : [] };
  let sync = "pending", github: any = null;
  if (process.env.GITHUB_TOKEN && /^[\w.-]+\/[\w.-]+$/.test(repo)) {
    try {
      const r = await fetch(`https://api.github.com/repos/${repo}/issues`, { method: "POST",
        headers: { accept: "application/vnd.github+json", authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json", "user-agent": "lifeos" },
        body: JSON.stringify(payload) });
      const j: any = await r.json().catch(() => ({}));
      if (r.ok) { sync = "synced"; github = { number: j.number, url: j.html_url }; }
      else github = { error: `GitHub ${r.status}`, detail: j.message || "" };
    } catch (e: any) { github = { error: e.message }; }
  }
  const ticket = await store.create("tickets", { title, body, repo, label, priority, status, sync, github, pendingPayload: sync === "pending" ? { repo, ...payload } : null });
  res.status(201).json(ticket);
});

app.get("/api/expenses-summary", auth, async (req, res) => {
  const [expenses, budgets] = await Promise.all([store.list("expenses"), store.list("budgets")]);
  const month = String(req.query.month || new Date().toISOString().slice(0, 7));
  const inMonth = expenses.filter(e => String(e.date || e.createdAt).slice(0, 7) === month);
  const sum = (rows: any[]) => rows.reduce((s, e) => s + Number(e.amount || 0), 0);
  const spent = sum(inMonth.filter(e => e.kind !== "income"));
  const income = sum(inMonth.filter(e => e.kind === "income"));
  const byCategory: Record<string, number> = {};
  for (const e of inMonth) if (e.kind !== "income") byCategory[String(e.category || "Other")] = (byCategory[String(e.category || "Other")] || 0) + Number(e.amount || 0);
  const daily: Record<string, number> = {};
  for (const e of inMonth) if (e.kind !== "income") { const d = String(e.date || e.createdAt).slice(0, 10); daily[d] = (daily[d] || 0) + Number(e.amount || 0); }
  res.json({ month, currency: "INR", spent, income, balance: income - spent,
    allTimeBalance: sum(expenses.filter(e => e.kind === "income")) - sum(expenses.filter(e => e.kind !== "income")),
    byCategory, daily, budgets: budgets.map(b => ({ ...b, spent: byCategory[String(b.category)] || 0 })),
    recurring: expenses.filter(e => e.recurring && e.recurring !== "none") });
});

app.get("/api/scoreboard", auth, async (_req, res) => {
  const all = Object.fromEntries(await Promise.all(cols.map(async c => [c, await store.list(c)] as const)));
  const { todos, events, focus, content, habits, money, inboxfm, expenses, budgets, goals, reminders, subscriptions, journal } = all as Record<string, any[]>;
  const today = new Date().toISOString().slice(0, 10);
  const start = new Date("2026-12-20T00:00:00+05:30").getTime();
  const dayN = Math.min(30, Math.max(0, Math.floor((Date.now() - start) / 864e5) + 1));
  res.json({
    lockIn: { day: dayN, total: 30, start: "2026-12-20", end: "2027-01-18" },
    todos: { open: todos.filter(t => t.status !== "done").length, done: todos.filter(t => t.status === "done").length, dueToday: todos.filter(t => String(t.due || "").slice(0, 10) === today && t.status !== "done") },
    eventsToday: events.filter(e => String(e.start || "").slice(0, 10) === today),
    focusMinutesToday: focus.filter(f => String(f.createdAt).slice(0, 10) === today).reduce((s, f) => s + Number(f.minutes || 0), 0),
    contentByStage: Object.fromEntries(["idea", "hook", "draft", "scheduled", "posted"].map(s => [s, content.filter(x => x.stage === s).length])),
    habits: habits.map(h => ({ name: h.name, doneToday: (h.doneDates as string[] || []).includes(today), streak: streak(h.doneDates as string[] || []) })),
    money: { entries: money.length, earned: money.reduce((s, m) => s + Number(m.amount || 0), 0), replies: money.filter(m => m.stage === "reply" || m.stage === "call" || m.stage === "won").length },
    inboxfm: inboxfm[inboxfm.length - 1] || null,
    expenses: (() => { const m = today.slice(0,7); const rows = expenses.filter(e => String(e.date || e.createdAt).slice(0,7) === m);
      const spent = rows.filter(e => e.kind !== "income").reduce((s,e) => s + Number(e.amount||0), 0);
      const income = rows.filter(e => e.kind === "income").reduce((s,e) => s + Number(e.amount||0), 0);
      return { month: m, spent, income, balance: income - spent, budgetTotal: budgets.reduce((s,b) => s + Number(b.limit||0), 0), currency: "INR" }; })(),
    goals: { active: goals.filter(g => g.status === "active").length, done: goals.filter(g => g.status === "done").length },
    remindersDue: reminders.filter(r => !r.done && String(r.due || "").slice(0,10) <= today),
    subscriptionsMonthly: subscriptions.filter(x => x.status !== "cancelled").reduce((s,x) => s + (x.cycle === "yearly" ? Number(x.amount||0)/12 : Number(x.amount||0)), 0),
    journalToday: journal.some(j => String(j.date || "").slice(0,10) === today),
  });
});
// ---- Sarvam AI agent: GET /api/ai/status, POST /api/ai/chat (actions are proposals, never auto-executed) ----
registerAiRoutes(app, auth);

function streak(dates: string[]) {
  const set = new Set(dates); let n = 0; const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export async function start(port = Number(process.env.PORT || 5000)) {
  await connectDb(); await seed();
  return app.listen(port, () => console.log(`[lifeos] API http://localhost:${port}`));
}
if (process.argv[1]?.endsWith("index.ts") || process.argv[1]?.endsWith("index.js")) start();
export { app };
