// Sarvam AI agent for Life OS.
//
// Safety model: the model only *proposes* actions. This module parses and
// sanitizes them against an allowlist and returns them to the client; it
// NEVER executes them server-side. The UI applies an action only when Mihir
// clicks Apply. The API key is read per-request (never at module load, never
// logged, never returned) so tests can toggle it and a restart picks up .env.

import { store } from "./store.js";

export const DEFAULT_MODEL = "sarvam-105b-conversations";
export const DEFAULT_BASE_URL = "https://api.sarvam.ai/v2";
/** Models the UI picker may request per-chat (Sarvam v2 also serves GLM). */
export const ALLOWED_MODELS = [
  "sarvam-105b-conversations",
  "sarvam-105b",
  "glm5.3",
  "glm5.3-flash",
];
const MAX_ACTIONS = 5;
const MAX_HISTORY = 20;
const MAX_MESSAGE_CHARS = 4000;
const CONTEXT_LIMIT = 2200; // compact summary cap; memories + canvas list included

export interface AiAction {
  type: string;
  label: string;
  payload: Record<string, unknown>;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** Read config fresh on every request so .env edits + tests take effect. */
export function sarvamConfig() {
  const model = (process.env.SARVAM_MODEL || "").trim() || DEFAULT_MODEL;
  return {
    apiKey: (process.env.SARVAM_API_KEY || "").trim(),
    model,
    // A custom SARVAM_MODEL from env is always allowed, on top of the picker list.
    models: ALLOWED_MODELS.includes(model) ? [...ALLOWED_MODELS] : [...ALLOWED_MODELS, model],
    baseUrl: ((process.env.SARVAM_BASE_URL || "").trim() || DEFAULT_BASE_URL).replace(/\/+$/, ""),
  };
}

// ---------------------------------------------------------------------------
// Sanitizers
// ---------------------------------------------------------------------------

const str = (v: unknown, max: number): string =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

const optStr = (v: unknown, max: number): string | undefined => {
  const s = str(v, max);
  return s ? s : undefined;
};

/** Keep a date only if it looks like ISO (YYYY-MM-DD...) and parses. */
const optDate = (v: unknown): string | undefined => {
  const s = str(v, 40);
  if (!/^\d{4}-\d{2}-\d{2}/.test(s) || Number.isNaN(Date.parse(s))) return undefined;
  return s.slice(0, 10);
};

const oneOf = (v: unknown, allowed: string[]): string | undefined => {
  const s = str(v, 30).toLowerCase();
  return allowed.includes(s) ? s : undefined;
};

/** Tags: strings only, trimmed, capped count + length. Undefined if not an array. */
const optTags = (v: unknown): string[] | undefined =>
  Array.isArray(v) ? v.map(t => str(t, 40)).filter(Boolean).slice(0, 8) : undefined;

// --- Canvas widgets: declarative spec only, strict allowlists ----------------
// A widget can never carry a url/code/html key: config keys not on this list
// are stripped, so a proposed canvas is data the UI renders, never code it runs.
export const WIDGET_TYPES = ["stat", "list", "chart", "table", "text", "progress", "calendar"];
export const WIDGET_SOURCES = [
  "todos", "expenses", "content", "goals", "habits", "notes", "money", "inboxfm",
  "projects", "memories", "scoreboard", "github_issues", "github_prs",
];
const MAX_WIDGETS = 12;
const CONFIG_STRING_CAPS: Record<string, number> = {
  filterField: 40, filterValue: 100, sortField: 40, field: 40,
  valueField: 40, labelField: 40, groupBy: 40, text: 500, repo: 100,
};

function sanitizeWidgetConfig(raw: unknown): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  const c = raw as Record<string, unknown>;
  for (const [key, cap] of Object.entries(CONFIG_STRING_CAPS)) {
    const v = optStr(c[key], cap); if (v) out[key] = v;
  }
  const sortDir = oneOf(c.sortDir, ["asc", "desc"]); if (sortDir) out.sortDir = sortDir;
  const aggregate = oneOf(c.aggregate, ["count", "sum"]); if (aggregate) out.aggregate = aggregate;
  const chartType = oneOf(c.chartType, ["bar", "line"]); if (chartType) out.chartType = chartType;
  const limit = Number(c.limit);
  if (Number.isFinite(limit) && limit > 0) out.limit = Math.min(50, Math.max(1, Math.round(limit)));
  const target = Number(c.target);
  if (Number.isFinite(target) && target >= 0 && target <= 1_000_000_000) out.target = target;
  return out; // url/code/html/... keys are simply not copied
}

export interface CanvasWidget {
  id: string; type: string; title: string; source?: string; size: string;
  config: Record<string, unknown>;
}

/** Sanitize a proposed widget list: allowlisted type/source, cap 12, ids generated if missing/dupe. */
export function sanitizeWidgets(raw: unknown): CanvasWidget[] {
  if (!Array.isArray(raw)) return [];
  const out: CanvasWidget[] = [];
  const usedIds = new Set<string>();
  for (const item of raw) {
    if (out.length >= MAX_WIDGETS) break;
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const w = item as Record<string, unknown>;
    const type = oneOf(w.type, WIDGET_TYPES);
    if (!type) continue; // bad widget type: drop the widget
    const source = oneOf(w.source, WIDGET_SOURCES);
    if (!source && type !== "text") continue; // bad/missing source: drop (text may have none)
    let id = str(w.id, 64);
    if (!/^[\w-]+$/.test(id) || usedIds.has(id)) id = `w${out.length + 1}`;
    while (usedIds.has(id)) id = `${id}x`;
    usedIds.add(id);
    const widget: CanvasWidget = {
      id, type,
      title: str(w.title, 100) || "Widget",
      size: oneOf(w.size, ["sm", "md", "lg"]) || "md",
      config: sanitizeWidgetConfig(w.config),
    };
    if (source) widget.source = source;
    out.push(widget);
  }
  return out;
}

function sanitizeAction(raw: unknown): AiAction | null {
  if (!raw || typeof raw !== "object") return null;
  const rawObj = raw as Record<string, unknown>;
  // Tolerate models that nest fields under `payload`.
  const a: Record<string, unknown> = {
    ...rawObj,
    ...(rawObj.payload && typeof rawObj.payload === "object" ? (rawObj.payload as Record<string, unknown>) : {}),
  };
  const type = str(a.type, 40);

  switch (type) {
    case "create_todo": {
      const title = str(a.title, 200);
      if (!title) return null;
      const priorityRaw = str(a.priority, 20).toLowerCase();
      const priority = priorityRaw === "medium" ? "med" : oneOf(priorityRaw, ["low", "med", "high"]);
      const payload: Record<string, unknown> = { title, status: "todo" };
      if (priority) payload.priority = priority;
      const project = optStr(a.project, 40); if (project) payload.project = project;
      const due = optDate(a.due); if (due) payload.due = due;
      return { type, label: `Add todo: ${title}`, payload };
    }
    case "complete_todo": {
      const id = optStr(a.id, 100);
      const titleMatch = optStr(a.titleMatch, 200) || optStr(a.title, 200);
      if (!id && !titleMatch) return null;
      const payload: Record<string, unknown> = {};
      if (id) payload.id = id;
      if (titleMatch) payload.titleMatch = titleMatch;
      return { type, label: `Complete todo: ${titleMatch || id}`, payload };
    }
    case "create_expense": {
      const title = str(a.title, 200);
      const amount = typeof a.amount === "string" ? Number(a.amount.replace(/[^0-9.]/g, "")) : Number(a.amount);
      if (!title || !Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) return null;
      const rounded = Math.round(amount * 100) / 100;
      const kind = oneOf(a.kind, ["expense", "income"]) || "expense";
      const category = optStr(a.category, 40) || "Other";
      return {
        type,
        label: kind === "income" ? `Add income: ${title} (₹${rounded})` : `Add expense: ${title} (₹${rounded})`,
        payload: { title, amount: rounded, category, kind, currency: "INR" },
      };
    }
    case "create_content": {
      const title = str(a.title, 200);
      if (!title) return null;
      const payload: Record<string, unknown> = { title, stage: "draft" };
      const take = optStr(a.take, 500); if (take) payload.take = take;
      const hook = optStr(a.hook, 500); if (hook) payload.hook = hook;
      const platform = oneOf(a.platform, ["linkedin", "reddit", "x", "twitter", "instagram", "youtube", "other"]);
      if (platform) payload.platform = platform;
      return { type, label: `Add content draft: ${title}`, payload };
    }
    case "create_note": {
      const title = str(a.title, 200);
      if (!title) return null;
      const payload: Record<string, unknown> = { title };
      const body = optStr(a.body, 2000); if (body) payload.body = body;
      return { type, label: `Add note: ${title}`, payload };
    }
    case "create_reminder": {
      const title = str(a.title, 200);
      if (!title) return null;
      const payload: Record<string, unknown> = { title, done: false };
      const due = optDate(a.due); if (due) payload.due = due;
      return { type, label: `Add reminder: ${title}`, payload };
    }
    case "create_memory": {
      const title = str(a.title, 200);
      if (!title) return null;
      // source is forced: anything the agent proposes is agent-sourced, whatever it claims.
      const payload: Record<string, unknown> = {
        title, body: str(a.body, 2000), tags: optTags(a.tags) ?? [],
        pinned: a.pinned === true, source: "agent",
      };
      return { type, label: `Remember: ${title}`, payload };
    }
    case "update_memory": {
      const id = optStr(a.id, 100);
      if (!id) return null;
      const payload: Record<string, unknown> = { id };
      const title = optStr(a.title, 200); if (title) payload.title = title;
      const body = optStr(a.body, 2000); if (body) payload.body = body;
      const tags = optTags(a.tags); if (tags) payload.tags = tags;
      if (typeof a.pinned === "boolean") payload.pinned = a.pinned;
      if (Object.keys(payload).length === 1) return null; // nothing to update
      return { type, label: `Update memory: ${title || id}`, payload };
    }
    case "delete_memory": {
      const id = optStr(a.id, 100);
      if (!id) return null;
      const title = optStr(a.title, 200);
      return { type, label: title ? `Forget memory: ${title}` : "Forget memory", payload: { id } };
    }
    case "create_canvas": {
      const title = str(a.title, 200);
      if (!title) return null;
      const widgets = sanitizeWidgets(a.widgets);
      const payload: Record<string, unknown> = { title, isDefault: a.isDefault === true, widgets };
      const description = optStr(a.description, 500); if (description) payload.description = description;
      return { type, label: `Create canvas: ${title} (${widgets.length} widgets)`, payload };
    }
    case "update_canvas": {
      const id = optStr(a.id, 100);
      if (!id) return null;
      const payload: Record<string, unknown> = { id };
      const title = optStr(a.title, 200); if (title) payload.title = title;
      const description = optStr(a.description, 500); if (description) payload.description = description;
      if (typeof a.isDefault === "boolean") payload.isDefault = a.isDefault;
      // widgets, when present, is a full replacement list (sanitized like create).
      if (Array.isArray(a.widgets)) payload.widgets = sanitizeWidgets(a.widgets);
      if (Object.keys(payload).length === 1) return null; // nothing to update
      const n = Array.isArray(payload.widgets) ? ` (${(payload.widgets as unknown[]).length} widgets)` : "";
      return { type, label: `Update canvas: ${title || id}${n}`, payload };
    }
    default:
      return null; // not on the allowlist
  }
}

/**
 * Extract ```lifeos-actions blocks from a model reply.
 * Blocks are always stripped from the visible reply; invalid JSON or
 * disallowed/invalid actions are dropped, never thrown.
 */
export function parseActions(text: string): { reply: string; actions: AiAction[] } {
  const actions: AiAction[] = [];
  const reply = String(text ?? "")
    .replace(/```lifeos-actions[^\S\r\n]*\r?\n?([\s\S]*?)```/g, (_m, inner: string) => {
      try {
        const parsed = JSON.parse(inner.trim());
        const list = Array.isArray(parsed) ? parsed : parsed?.actions;
        if (Array.isArray(list)) {
          for (const raw of list) {
            if (actions.length >= MAX_ACTIONS) break;
            const clean = sanitizeAction(raw);
            if (clean) actions.push(clean);
          }
        }
      } catch {
        // Invalid JSON: drop the block, keep the reply.
      }
      return "";
    })
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return {
    reply: reply || (actions.length ? "Ready bro — review the action below and hit Apply." : "…"),
    actions,
  };
}

// ---------------------------------------------------------------------------
// Context summary (pure; injectable clock for tests)
// ---------------------------------------------------------------------------

export interface ContextData {
  todos?: any[];
  goals?: any[];
  content?: any[];
  expenses?: any[];
  reminders?: any[];
  habits?: any[];
  memories?: any[];
  canvases?: any[];
}

const istDate = (now: Date) => new Date(now.getTime() + 5.5 * 3600_000).toISOString().slice(0, 10);
const trunc = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function buildContext(data: ContextData, now = new Date()): string {
  const today = istDate(now);
  const month = today.slice(0, 7);
  const lines: string[] = [];

  const startMs = Date.parse("2026-12-20T00:00:00+05:30");
  const rawDay = Math.floor((now.getTime() - startMs) / 864e5) + 1;
  const dayNote = rawDay < 1 ? `starts in ${1 - rawDay}d` : rawDay > 30 ? "lock-in window ended" : `Day ${rawDay}/30`;
  lines.push(`Today ${today} (IST). 30-day lock-in 2026-12-20→2027-01-18: ${dayNote}. Focus: InboxFM growth + making money.`);

  // Memories early so the cap never truncates them away: pinned (max 6) always,
  // then most recent unpinned (max 4). Ids included for update/delete proposals.
  const memories = (data.memories || []).filter(m => m && (m.title || m.body));
  const memLine = (m: any, bodyCap: number) =>
    `[${trunc(m.id, 40)}] ${trunc(m.title, 60)}: ${trunc(m.body, bodyCap)}`;
  const pinned = memories.filter(m => m.pinned).slice(0, 6);
  if (pinned.length) lines.push("Pinned memories: " + pinned.map(m => memLine(m, 140)).join("; "));
  const recent = memories.filter(m => !m.pinned)
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .slice(0, 4);
  if (recent.length) lines.push("Recent memories: " + recent.map(m => memLine(m, 100)).join("; "));

  const prioRank: Record<string, number> = { high: 0, med: 1, medium: 1, low: 2 };
  const open = (data.todos || [])
    .filter(t => t && t.status !== "done")
    .sort((a, b) => (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1) || String(a.due || "9999").localeCompare(String(b.due || "9999")))
    .slice(0, 12);
  lines.push(open.length
    ? `Open todos (${open.length} shown): ` + open.map(t =>
        `[${trunc(t.id, 40)}] ${trunc(t.title, 70)} (${t.priority || "med"}${t.due ? `, due ${String(t.due).slice(0, 10)}` : ""})`).join("; ")
    : "Open todos: none.");

  const goals = (data.goals || []).filter(g => g && g.status === "active").slice(0, 6);
  if (goals.length) lines.push("Active goals: " + goals.map(g =>
    `${trunc(g.title, 60)}${g.progress != null ? ` ${g.progress}%` : ""}${g.target ? ` → ${trunc(g.target, 40)}` : ""}`).join("; "));

  const content = data.content || [];
  if (content.length) {
    const stages = ["idea", "hook", "draft", "scheduled", "posted"]
      .map(s => `${s}:${content.filter(c => c.stage === s).length}`).join(" ");
    const drafts = content.filter(c => ["idea", "hook", "draft"].includes(c.stage)).slice(0, 6)
      .map(c => trunc(c.title, 50)).join("; ");
    lines.push(`Content ${stages}.${drafts ? ` In progress: ${drafts}` : ""}`);
  }

  const inMonth = (data.expenses || []).filter(e => String(e.date || e.createdAt || "").slice(0, 7) === month);
  const sum = (rows: any[]) => rows.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const spent = sum(inMonth.filter(e => e.kind !== "income"));
  const income = sum(inMonth.filter(e => e.kind === "income"));
  const byCat: Record<string, number> = {};
  for (const e of inMonth) if (e.kind !== "income") byCat[trunc(e.category || "Other", 30)] = (byCat[trunc(e.category || "Other", 30)] || 0) + (Number(e.amount) || 0);
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([c, v]) => `${c} ₹${Math.round(v)}`).join(", ");
  lines.push(`Money ${month}: spent ₹${Math.round(spent)}, income ₹${Math.round(income)}, balance ₹${Math.round(income - spent)}${topCats ? `. Top: ${topCats}` : ""}.`);

  const dueReminders = (data.reminders || [])
    .filter(r => r && !r.done && String(r.due || "").slice(0, 10) && String(r.due).slice(0, 10) <= today)
    .slice(0, 6);
  if (dueReminders.length) lines.push("Reminders due: " + dueReminders.map(r => trunc(r.title, 60)).join("; "));

  const habits = (data.habits || []).slice(0, 8);
  if (habits.length) lines.push("Habits today: " + habits.map(h =>
    `${trunc(h.name, 40)} ${(h.doneDates || []).includes(today) ? "✓" : "○"}`).join("; "));

  const canvases = (data.canvases || []).filter(c => c && c.title).slice(0, 8);
  if (canvases.length) lines.push("Canvases: " + canvases.map(c =>
    `[${trunc(c.id, 40)}] ${trunc(c.title, 50)} (${Array.isArray(c.widgets) ? c.widgets.length : 0} widgets${c.isDefault ? ", default" : ""})`).join("; "));

  const out = lines.join("\n");
  return out.length > CONTEXT_LIMIT ? out.slice(0, CONTEXT_LIMIT - 1).trimEnd() + "…" : out;
}

export function buildSystemPrompt(context: string): string {
  return [
    "You are the Life OS agent for Mihir, a computer-engineering student in Gujarat building InboxFM and trying to make money during a 30-day lock-in.",
    "Be concise and practical: short answers, concrete next steps, no motivational fluff, no invented numbers. A light 'bro' tone is fine; don't overdo it.",
    "Reply in the user's language mix: if he writes Gujarati/Hinglish (roman script), reply in that same mix; if English, reply in English.",
    "Use the Life OS context below when relevant. If something isn't in it, say you don't have it instead of guessing.",
    "",
    "ACTIONS: When the user asks to add/create/log/complete/remind/remember/forget something, or to make/build/edit a canvas, end your reply with exactly one fenced block:",
    "```lifeos-actions",
    '{"actions":[{"type":"create_todo","title":"...","priority":"high|med|low","project":"...","due":"YYYY-MM-DD"}]}',
    "```",
    "Allowed action types (max 5 per reply): create_todo{title,priority?,project?,due?}, complete_todo{id or titleMatch}, create_expense{title,amount,category?,kind? expense|income}, create_content{title,take?,hook?,platform?}, create_note{title,body?}, create_reminder{title,due?}, create_memory{title,body,tags?,pinned?}, update_memory{id,title?,body?,tags?,pinned?}, delete_memory{id}, create_canvas{title,description?,isDefault?,widgets[]}, update_canvas{id,title?,description?,isDefault?,widgets?}.",
    "For complete_todo/update_memory/delete_memory/update_canvas use the exact [id] from the context; never invent ids. Amounts are INR unless stated. Dates are ISO YYYY-MM-DD.",
    "MEMORY: When Mihir states a preference, fact or decision about himself/his work (\"remember...\", \"I prefer...\", \"note that...\", \"from now on...\"), proactively propose a create_memory action (short title, body in his words, tags, pinned=true only for standing rules/preferences) and tell him to tap Apply to save it. Don't propose memories for one-off task details or anything already in the memories above. \"Forget X\" → delete_memory with that memory's [id]; a correction to something remembered → update_memory.",
    "CANVAS: A canvas is a dashboard of declarative widgets {id?,type,title,source,size,config}. Types: stat|list|chart|table|text|progress|calendar. Sources ONLY: todos|expenses|content|goals|habits|notes|money|inboxfm|projects|memories|scoreboard|github_issues|github_prs (text widgets may omit source, put the words in config.text). Size: sm|md|lg. Config keys ONLY: filterField,filterValue,sortField,sortDir(asc|desc),limit,field,valueField,labelField,groupBy,aggregate(count|sum),chartType(bar|line),text,target,repo. Never put url/code/html in a widget.",
    'Canvas example: {"type":"create_canvas","title":"Money HQ","widgets":[{"type":"stat","title":"Open todos","source":"todos","size":"sm","config":{"filterField":"status","filterValue":"todo","aggregate":"count"}},{"type":"chart","title":"Spend by category","source":"expenses","size":"lg","config":{"groupBy":"category","aggregate":"sum","valueField":"amount","chartType":"bar"}}]}',
    "When Mihir asks to make/build a canvas, propose create_canvas with a full widget spec (max 8 widgets, sensible defaults, sizes that fit: stats sm, lists/progress md, charts/tables lg). To edit an existing canvas use update_canvas with its [id]; widgets there is a FULL replacement list, so include every widget the canvas should end up with (omit widgets entirely for a rename-only edit).",
    "Actions are NOT executed automatically — Mihir reviews and clicks Apply. Never claim you already added/completed/remembered/built anything; say it's ready and to tap Apply. If no action is needed, include no block.",
    "",
    "Life OS context:",
    context,
  ].join("\n");
}

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

export function validateMessages(body: unknown): ChatMessage[] | null {
  const messages = (body as any)?.messages;
  if (!Array.isArray(messages) || messages.length === 0) return null;
  const clean: ChatMessage[] = [];
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant")) return null;
    if (typeof m.content !== "string" || !m.content.trim()) return null;
    clean.push({ role: m.role, content: m.content.trim().slice(0, MAX_MESSAGE_CHARS) });
  }
  if (clean[clean.length - 1].role !== "user") return null;
  return clean.slice(-MAX_HISTORY);
}

async function loadContext(): Promise<string> {
  const [todos, goals, content, expenses, reminders, habits, memories, canvases] = await Promise.all([
    store.list("todos"), store.list("goals"), store.list("content"),
    store.list("expenses"), store.list("reminders"), store.list("habits"),
    store.list("memories"), store.list("canvases"),
  ]);
  return buildContext({ todos, goals, content, expenses, reminders, habits, memories, canvases });
}

export function registerAiRoutes(app: any, auth: any) {
  app.get("/api/ai/status", auth, (_req: any, res: any) => {
    const { apiKey, model, models } = sarvamConfig();
    res.json({ ok: true, configured: !!apiKey, model, models });
  });

  app.post("/api/ai/chat", auth, async (req: any, res: any) => {
    const messages = validateMessages(req.body);
    if (!messages) {
      return res.status(400).json({ ok: false, error: "invalid_messages", detail: "Body must be {messages:[{role:'user'|'assistant',content}]} ending with a user message." });
    }
    const { apiKey, model: defaultModel, models, baseUrl } = sarvamConfig();
    // Optional per-request model picker; absent -> env/default model.
    const requested = (req.body as any)?.model;
    if (requested !== undefined && (typeof requested !== "string" || !models.includes(requested.trim()))) {
      return res.status(400).json({ ok: false, error: "model_not_allowed", models });
    }
    const model = requested === undefined ? defaultModel : requested.trim();
    if (!apiKey) {
      return res.status(503).json({
        ok: false,
        error: "sarvam_not_configured",
        setup: "Add SARVAM_API_KEY to apps/server/.env and restart API",
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
      const r = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "api-subscription-key": apiKey, "content-type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [{ role: "system", content: buildSystemPrompt(await loadContext()) }, ...messages],
          temperature: 0.6,
          max_tokens: 1600, // room for a full canvas widget spec in the actions block
        }),
        signal: controller.signal,
      });
      if (!r.ok) {
        return res.status(502).json({ ok: false, error: "sarvam_error", detail: `Sarvam API ${r.status}` });
      }
      const data: any = await r.json().catch(() => null);
      const choice = data?.choices?.[0];
      let content = choice?.message?.content ?? choice?.text ?? "";
      if (Array.isArray(content)) content = content.map((p: any) => p?.text || "").join("");
      if (typeof content !== "string" || !content.trim()) {
        return res.status(502).json({ ok: false, error: "sarvam_error", detail: "Sarvam returned an empty reply" });
      }
      const { reply, actions } = parseActions(content);
      // Actions are proposals only — never executed here.
      return res.json({ ok: true, reply, actions, model });
    } catch (e: any) {
      const detail = e?.name === "AbortError" ? "Sarvam request timed out (30s)" : "Sarvam request failed";
      return res.status(502).json({ ok: false, error: "sarvam_error", detail });
    } finally {
      clearTimeout(timer);
    }
  });
}
