import mongoose from "mongoose";
import { randomUUID } from "node:crypto";

export type Collection = "todos"|"notes"|"events"|"focus"|"content"|"habits"|"money"|"inboxfm"|"users"|"expenses"|"budgets"|"goals"|"journal"|"bookmarks"|"contacts"|"learning"|"subscriptions"|"reminders"|"projects"|"tickets";
export interface Doc { id: string; createdAt: string; [k: string]: unknown }

const schemas: Record<Collection, mongoose.Schema> = Object.fromEntries(
  (["todos","notes","events","focus","content","habits","money","inboxfm","users","expenses","budgets","goals","journal","bookmarks","contacts","learning","subscriptions","reminders","projects","tickets"] as Collection[])
    .map(c => [c, new mongoose.Schema({ _id: String, data: mongoose.Schema.Types.Mixed }, { strict: false })])
) as Record<Collection, mongoose.Schema>;
const models: Partial<Record<Collection, any>> = {};
let mongoReady = false;

export async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) { console.log("[lifeos] no MONGODB_URI, in-memory store"); return; }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 });
    mongoReady = true; console.log("[lifeos] MongoDB connected");
  } catch (e) { console.warn("[lifeos] MongoDB unavailable, in-memory fallback", (e as Error).message); }
}
function model(c: Collection) { return models[c] ??= mongoose.model(c, schemas[c], c); }

const mem = new Map<Collection, Map<string, Doc>>();
const bucket = (c: Collection) => { if (!mem.has(c)) mem.set(c, new Map()); return mem.get(c)!; };

export const store = {
  async list(c: Collection): Promise<Doc[]> {
    if (mongoReady) { const rows = await model(c).find().lean(); return rows.map((r: any) => r.data as Doc); }
    return [...bucket(c).values()];
  },
  async create(c: Collection, input: Record<string, unknown>): Promise<Doc> {
    const doc: Doc = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    if (mongoReady) await model(c).create({ _id: doc.id, data: doc });
    else bucket(c).set(doc.id, doc);
    return doc;
  },
  async update(c: Collection, id: string, patch: Record<string, unknown>): Promise<Doc | null> {
    const cur = (await this.list(c)).find(d => d.id === id); if (!cur) return null;
    const doc = { ...cur, ...patch, id };
    if (mongoReady) await model(c).findByIdAndUpdate(id, { data: doc });
    else bucket(c).set(id, doc);
    return doc;
  },
  async remove(c: Collection, id: string): Promise<boolean> {
    if (mongoReady) return !!(await model(c).findByIdAndDelete(id));
    return bucket(c).delete(id);
  },
};

export async function seed() {
  if ((await store.list("todos")).length) return;
  const day = (n: number) => new Date(Date.now() + n * 864e5).toISOString();
  const seedRows: [Collection, Record<string, unknown>[]][] = [
    ["todos", [
      { title: "Finish Upwork profile + apply to top fits", status: "todo", priority: "high", project: "money", due: day(0) },
      { title: "Fix 3 InboxFM homepage leaks", status: "todo", priority: "high", project: "inboxfm", due: day(1) },
      { title: "Ship no-login sample briefing link", status: "todo", priority: "med", project: "inboxfm", due: day(2) },
      { title: "Pin 4 GitHub repos + profile README offer", status: "doing", priority: "med", project: "money", due: day(1) },
      { title: "Post take-first LinkedIn draft", status: "todo", priority: "high", project: "content", due: day(0) },
    ]],
    ["content", [
      { title: "AI slop is a study problem", take: "AI slop is usually not a model problem. It's a study problem.", hook: "I wasted a day generating slop because I skipped studying the reference.", body: "", platform: "linkedin", stage: "draft" },
      { title: "College trains opposite habits to shipping", take: "College trains waiting for instructions; shipping trains deciding.", hook: "", body: "", platform: "reddit", stage: "idea" },
      { title: "30-day lock-in day 1", take: "Public scoreboard beats private motivation.", hook: "", body: "", platform: "linkedin", stage: "hook" },
    ]],
    ["events", [
      { title: "Lock-in morning briefing", start: day(0), category: "life" },
      { title: "Competitor watch check", start: day(1), category: "inboxfm" },
      { title: "Upwork best-fits ping", start: day(0), category: "money" },
    ]],
    ["habits", ["Ship 1 InboxFM fix", "1 distribution rep", "1 money rep", "Night scoreboard report"].map(name => ({ name, doneDates: [] as string[] }))],
    ["notes", [{ title: "Lock-in rules", body: "Scoreboards: activated users, posts shipped, proposals, replies, first paid job. Vanity metrics don't count.", tags: ["lockin"], pinned: true }]],
    ["money", [{ title: "Upwork proposals (watch running)", kind: "proposal", stage: "sent", amount: 0, currency: "USD" }]],
    ["inboxfm", [{ title: "Baseline 2026-12-19", signups: 0, activated: 0, postsShipped: 0, note: "Fill real numbers only" }]],
    ["focus", []],
    ["projects", [
      { title: "InboxFM", repo: "Mihir-Rabari/inboxfm-connect", status: "active", progress: 60, note: "Voice-first agent for inbox, calendar, team" },
      { title: "Life OS", repo: "Mihir-Rabari/life.dev", status: "active", progress: 70, note: "Personal ERP: content, money, habits, expenses" },
      { title: "AI Gateway", repo: "Mihir-Rabari/ai-gateway", status: "active", progress: 40, note: "Multi-provider LLM layer, credits, billing" },
    ]],
    ["tickets", [
      { title: "Select life.dev in GitHub App + file 12 epics", status: "todo", label: "github", repo: "Mihir-Rabari/life.dev", priority: "high", sync: "pending", body: "Repo selection blocked for Muse GitHub App writes; issues ready in ISSUES-TO-FILE.md" },
      { title: "Fix 3 InboxFM homepage leaks", status: "todo", label: "inboxfm", repo: "Mihir-Rabari/inboxfm-connect", priority: "high", sync: "local", body: "Description, tomorrow/in-minutes, Oct 2026 mock" },
    ]],
    ["expenses", []],
    ["budgets", [["Food",6000],["Travel",2000],["College",3000],["Tools & subscriptions",2000],["Fun",1500],["Other",2000]].map(([category,limit]) => ({ category, limit, currency: "INR", period: "monthly" }))],
    ["goals", [
      { title: "InboxFM: first activated users", kind: "goal", status: "active", progress: 0, target: "10 activated", due: day(29), project: "inboxfm" },
      { title: "First paid freelance job", kind: "goal", status: "active", progress: 0, target: "1 paid invoice", due: day(29), project: "money" },
      { title: "Life OS v1 shipped", kind: "project", status: "active", progress: 70, target: "daily use", due: day(2), project: "life" },
    ]],
    ["journal", [{ title: "Lock-in begins", date: day(0).slice(0,10), mood: 4, energy: 4, wins: "Declared the 30-day lock-in.", lessons: "", tomorrow: "Day 1: Upwork profile, homepage leaks, first post." }]],
    ["bookmarks", [
      { title: "InboxFM", url: "https://inboxfm.me", tag: "inboxfm", note: "Live product" },
      { title: "GitHub — Mihir-Rabari", url: "https://github.com/Mihir-Rabari", tag: "money", note: "Proof of work" },
      { title: "Upwork job search", url: "https://www.upwork.com/freelance-jobs/", tag: "money", note: "AI agent / MCP / LLM jobs" },
    ]],
    ["contacts", []],
    ["learning", [
      { title: "MCP server patterns", source: "docs + inboxfm-connect", status: "doing", progress: 40, note: "Tools, auth, discovery" },
      { title: "Next.js App Router deep dive", source: "nextjs.org/docs", status: "todo", progress: 0, note: "" },
    ]],
    ["subscriptions", []],
    ["reminders", [
      { title: "Finish Upwork signup (secure password entry)", due: day(0), done: false, repeat: "none" },
      { title: "Select life.dev in GitHub App, file issues", due: day(0), done: false, repeat: "none" },
      { title: "Night scoreboard report", due: day(0), done: false, repeat: "daily" },
    ]],
  ];
  for (const [c, rows] of seedRows) for (const r of rows) await store.create(c, r);
  console.log("[lifeos] seeded lock-in starter data");
}
