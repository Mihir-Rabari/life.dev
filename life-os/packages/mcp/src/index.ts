#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const API = process.env.LIFEOS_API || "http://localhost:5000";
async function call(path: string, init?: RequestInit) {
  const r = await fetch(API + path, { headers: { "content-type": "application/json", ...(process.env.LIFEOS_TOKEN ? { authorization: `Bearer ${process.env.LIFEOS_TOKEN}` } : {}) }, ...init });
  return { content: [{ type: "text" as const, text: JSON.stringify(await r.json(), null, 2) }] };
}
const post = (p: string, b: unknown) => call(p, { method: "POST", body: JSON.stringify(b) });
const patch = (p: string, b: unknown) => call(p, { method: "PATCH", body: JSON.stringify(b) });

const server = new McpServer({ name: "lifeos", version: "0.1.0" });
server.tool("scoreboard", "Daily scoreboard: lock-in day, todos, focus, content, habits, money, InboxFM", {}, () => call("/api/scoreboard"));
server.tool("todo_list", "List todos", {}, () => call("/api/todos"));
server.tool("todo_create", "Create a todo", { title: z.string(), priority: z.enum(["low", "med", "high"]).optional(), project: z.string().optional(), due: z.string().optional() }, a => post("/api/todos", { status: "todo", ...a }));
server.tool("todo_complete", "Mark todo done by id", { id: z.string() }, a => patch(`/api/todos/${a.id}`, { status: "done" }));
server.tool("notes_search", "Search notes", { q: z.string() }, a => call(`/api/notes?q=${encodeURIComponent(a.q)}`));
server.tool("note_create", "Create a note", { title: z.string(), body: z.string().optional(), tags: z.array(z.string()).optional() }, a => post("/api/notes", a));
server.tool("calendar_list", "List calendar events", {}, () => call("/api/events"));
server.tool("calendar_create", "Create calendar event (ISO start)", { title: z.string(), start: z.string(), category: z.string().optional() }, a => post("/api/events", a));
server.tool("focus_log", "Log a focus session", { minutes: z.number(), label: z.string().optional(), quality: z.number().min(1).max(5).optional() }, a => post("/api/focus", a));
server.tool("focus_list", "List focus sessions", {}, () => call("/api/focus"));
server.tool("content_list", "List content pipeline (idea/hook/draft/scheduled/posted)", {}, () => call("/api/content"));
server.tool("content_create", "Create content item with a clear take", { title: z.string(), take: z.string(), platform: z.enum(["linkedin", "reddit", "x"]).optional(), hook: z.string().optional(), body: z.string().optional(), stage: z.enum(["idea", "hook", "draft", "scheduled", "posted"]).optional() }, a => post("/api/content", { ...a, stage: a.stage ?? "idea", platform: a.platform ?? "linkedin" }));
server.tool("content_move", "Move content to a stage", { id: z.string(), stage: z.enum(["idea", "hook", "draft", "scheduled", "posted"]) }, a => patch(`/api/content/${a.id}`, { stage: a.stage }));
server.tool("habit_list", "List habits with doneDates", {}, () => call("/api/habits"));
server.tool("money_list", "List money/Upwork tracker entries", {}, () => call("/api/money"));
server.tool("money_create", "Add money tracker entry", { title: z.string(), kind: z.string().optional(), stage: z.string().optional(), amount: z.number().optional(), currency: z.string().optional() }, a => post("/api/money", a));
server.tool("inboxfm_list", "List InboxFM growth snapshots", {}, () => call("/api/inboxfm"));

server.tool("expense_list", "List expenses/income (INR default), optional search", { q: z.string().optional() }, a => call(`/api/expenses${a.q ? `?q=${encodeURIComponent(a.q)}` : ""}`));
server.tool("expense_create", "Add expense or income", { title: z.string(), amount: z.number(), kind: z.enum(["expense","income"]).optional(), category: z.string().optional(), date: z.string().optional(), recurring: z.enum(["none","weekly","monthly","yearly"]).optional(), note: z.string().optional() }, a => post("/api/expenses", { currency: "INR", ...a, kind: a.kind ?? "expense", category: a.category ?? "Other" }));
server.tool("expense_summary", "Monthly spend/income/balance, by category, budgets (YYYY-MM optional)", { month: z.string().optional() }, a => call(`/api/expenses-summary${a.month ? `?month=${a.month}` : ""}`));
server.tool("journal_list", "List journal / daily reviews", {}, () => call("/api/journal"));
server.tool("journal_create", "Add journal entry", { title: z.string(), date: z.string().optional(), mood: z.number().min(1).max(5).optional(), energy: z.number().min(1).max(5).optional(), wins: z.string().optional(), lessons: z.string().optional(), tomorrow: z.string().optional() }, a => post("/api/journal", a));
server.tool("goal_list", "List goals/projects", {}, () => call("/api/goals"));
server.tool("goal_create", "Create goal/project", { title: z.string(), kind: z.enum(["goal","project"]).optional(), target: z.string().optional(), due: z.string().optional(), project: z.string().optional() }, a => post("/api/goals", { status: "active", progress: 0, ...a }));
server.tool("subscription_list", "List subscriptions", {}, () => call("/api/subscriptions"));
server.tool("reminder_list", "List reminders", {}, () => call("/api/reminders"));
server.tool("reminder_create", "Create reminder (ISO due)", { title: z.string(), due: z.string(), repeat: z.string().optional() }, a => post("/api/reminders", { done: false, ...a }));
server.tool("bookmark_list", "List bookmarks/links vault", {}, () => call("/api/bookmarks"));
server.tool("contact_list", "List contacts/people", {}, () => call("/api/contacts"));
server.tool("learning_list", "List learning/courses tracker", {}, () => call("/api/learning"));

server.tool("project_list", "List local projects linked to GitHub repos", {}, () => call("/api/projects"));
server.tool("ticket_list", "List local tickets incl. pending GitHub sync", {}, () => call("/api/tickets"));
server.tool("ticket_create", "Create ticket; creates GitHub issue only if server has GITHUB_TOKEN, else queues pending sync", { title: z.string(), body: z.string().optional(), repo: z.string().optional(), label: z.string().optional(), priority: z.enum(["low","med","high"]).optional() }, a => post("/api/tickets-create", a));
server.tool("github_issues", "GitHub issues for repo owner/name via Life OS proxy", { repo: z.string().optional(), state: z.enum(["open","closed","all"]).optional() }, a => call(`/api/github/issues?repo=${encodeURIComponent(a.repo || "Mihir-Rabari/life.dev")}&state=${a.state || "open"}`));
server.tool("github_prs", "GitHub PRs for repo owner/name via Life OS proxy", { repo: z.string().optional(), state: z.enum(["open","closed","all"]).optional() }, a => call(`/api/github/prs?repo=${encodeURIComponent(a.repo || "Mihir-Rabari/life.dev")}&state=${a.state || "all"}`));
server.tool("github_repos", "List GitHub repos for user", { user: z.string().optional() }, a => call(`/api/github/repos?user=${encodeURIComponent(a.user || "Mihir-Rabari")}`));

server.tool("memory_list", "List memories (pinned rules/preferences/facts the agent recalls), optional search", { q: z.string().optional() }, a => call(`/api/memories${a.q ? `?q=${encodeURIComponent(a.q)}` : ""}`));
server.tool("memory_create", "Save a memory (preference/fact/decision); pin standing rules", { title: z.string(), body: z.string(), tags: z.array(z.string()).optional(), pinned: z.boolean().optional() }, a => post("/api/memories", { ...a, tags: a.tags ?? [], pinned: a.pinned ?? false, source: "manual" }));
server.tool("canvas_list", "List canvases (widget dashboards) with their widget specs", {}, () => call("/api/canvases"));
// Light structural validation only: cap 12 widgets, keep known keys, config must be a plain
// object with url/code/html stripped. The server/UI treat widgets as declarative data.
const cleanWidgets = (widgets?: Record<string, any>[]) => (widgets ?? [])
  .filter(w => w && typeof w === "object" && !Array.isArray(w))
  .slice(0, 12)
  .map((w, i) => {
    const config = (w.config && typeof w.config === "object" && !Array.isArray(w.config)) ? { ...w.config } : {};
    delete config.url; delete config.code; delete config.html;
    return { id: typeof w.id === "string" && w.id ? w.id : `w${i + 1}`, type: String(w.type || "text"), title: String(w.title || "Widget"), ...(w.source ? { source: String(w.source) } : {}), size: ["sm", "md", "lg"].includes(w.size) ? w.size : "md", config };
  });
server.tool("canvas_create", "Create a canvas dashboard. Widgets: [{type:stat|list|chart|table|text|progress|calendar,title,source,size:sm|md|lg,config}] — sources: todos|expenses|content|goals|habits|notes|money|inboxfm|projects|memories|scoreboard|github_issues|github_prs", { title: z.string(), description: z.string().optional(), widgets: z.array(z.record(z.any())).optional() }, a => post("/api/canvases", { title: a.title, description: a.description ?? "", isDefault: false, widgets: cleanWidgets(a.widgets) }));

await server.connect(new StdioServerTransport());
