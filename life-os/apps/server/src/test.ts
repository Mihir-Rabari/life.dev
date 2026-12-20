import { start } from "./index.js";
import { parseActions, buildContext } from "./ai.js";
const srv = await start(0);
const port = (srv.address() as any).port;
const base = `http://127.0.0.1:${port}`;
const j = async (p: string, init?: RequestInit) => { const r = await fetch(base + p, { headers: { "content-type": "application/json" }, ...init }); return { s: r.status, b: await r.json() }; };
let fail = 0; const check = (name: string, ok: boolean) => { console.log(ok ? "PASS" : "FAIL", name); if (!ok) fail++; };
check("health", (await j("/api/health")).b.ok === true);
const todo = await j("/api/todos", { method: "POST", body: JSON.stringify({ title: "test todo", status: "todo" }) });
check("create todo", todo.s === 201 && !!todo.b.id);
const done = await j(`/api/todos/${todo.b.id}`, { method: "PATCH", body: JSON.stringify({ status: "done" }) });
check("complete todo", done.b.status === "done");
check("notes search seed", (await j("/api/notes?q=lock-in")).b.length >= 1);
check("content pipeline seed", (await j("/api/content")).b.length >= 3);
const sb = await j("/api/scoreboard");
check("scoreboard lockin", sb.b.lockIn.total === 30 && sb.b.todos.done >= 1);
const reg = await j("/api/auth/register", { method: "POST", body: JSON.stringify({ email: "mihir@test.local", password: "secret123" }) });
check("auth register", reg.s === 201 && !!reg.b.token);
check("auth login", (await j("/api/auth/login", { method: "POST", body: JSON.stringify({ email: "mihir@test.local", password: "secret123" }) })).s === 200);
const exp = await j("/api/expenses", { method: "POST", body: JSON.stringify({ title: "chai", amount: 50, kind: "expense", category: "Food", currency: "INR", date: new Date().toISOString().slice(0,10) }) });
check("create expense", exp.s === 201 && exp.b.amount === 50);
const inc = await j("/api/expenses", { method: "POST", body: JSON.stringify({ title: "freelance", amount: 5000, kind: "income", category: "Freelance", currency: "INR", date: new Date().toISOString().slice(0,10) }) });
check("create income", inc.s === 201);
const es = await j("/api/expenses-summary");
check("expense summary", es.b.spent >= 50 && es.b.income >= 5000 && es.b.byCategory.Food >= 50 && es.b.budgets.length >= 6);
check("expense delete", (await j(`/api/expenses/${exp.b.id}`, { method: "DELETE" })).b.deleted === true);
check("goals/journal/subs seed", (await j("/api/goals")).b.length >= 3 && (await j("/api/journal")).b.length >= 1 && Array.isArray((await j("/api/subscriptions")).b));
const sb2 = await j("/api/scoreboard");
check("scoreboard expenses+goals", sb2.b.expenses.currency === "INR" && sb2.b.goals.active >= 1 && Array.isArray(sb2.b.remindersDue));
const tick = await j("/api/tickets-create", { method: "POST", body: JSON.stringify({ title: "test ticket", repo: "Mihir-Rabari/life.dev", label: "bug" }) });
check("ticket local+pending sync", tick.s === 201 && ["pending","synced"].includes(tick.b.sync) && (tick.b.sync !== "pending" || tick.b.pendingPayload.title === "test ticket"));
check("projects seed", (await j("/api/projects")).b.length >= 3);
// ---- Memories + canvases CRUD ----
const memSeed = await j("/api/memories");
check("memories seed pinned lock-in", memSeed.b.length >= 2 && memSeed.b.some((m: any) => m.pinned === true && m.source === "manual" && /lock-in/i.test(m.title)) && memSeed.b.some((m: any) => /take-first/i.test(m.body)));
const mem = await j("/api/memories", { method: "POST", body: JSON.stringify({ title: "Test memory", body: "prefers chai over coffee", tags: ["test"], pinned: false, source: "manual" }) });
check("memory create", mem.s === 201 && !!mem.b.id && mem.b.source === "manual");
check("memory list+search", (await j("/api/memories?q=chai")).b.some((m: any) => m.id === mem.b.id));
const memPatch = await j(`/api/memories/${mem.b.id}`, { method: "PATCH", body: JSON.stringify({ pinned: true, body: "prefers chai, no sugar" }) });
check("memory patch", memPatch.b.pinned === true && memPatch.b.body.includes("no sugar") && memPatch.b.title === "Test memory");
check("memory delete", (await j(`/api/memories/${mem.b.id}`, { method: "DELETE" })).b.deleted === true && !(await j("/api/memories")).b.some((m: any) => m.id === mem.b.id));
const canvasSeed = await j("/api/canvases");
const hq = canvasSeed.b.find((c: any) => c.title === "Lock-in HQ");
check("canvases seed present", canvasSeed.b.length >= 2 && !!hq && hq.isDefault === true && hq.widgets.length === 6 && hq.widgets.every((w: any) => w.id && w.type && w.title && w.size && w.config) && canvasSeed.b.some((c: any) => c.title === "Money + Content" && c.widgets.length === 4));
const canvas = await j("/api/canvases", { method: "POST", body: JSON.stringify({ title: "Test canvas", description: "t", isDefault: false, widgets: [{ id: "w1", type: "stat", title: "Open todos", source: "todos", size: "sm", config: { aggregate: "count" } }] }) });
check("canvas create", canvas.s === 201 && !!canvas.b.id && canvas.b.widgets.length === 1);
const canvasPatch = await j(`/api/canvases/${canvas.b.id}`, { method: "PATCH", body: JSON.stringify({ title: "Test canvas v2", widgets: [{ id: "w1", type: "list", title: "Todos", source: "todos", size: "md", config: { limit: 5 } }, { id: "w2", type: "text", title: "Note", size: "sm", config: { text: "hi" } }] }) });
check("canvas patch widgets replacement", canvasPatch.b.title === "Test canvas v2" && canvasPatch.b.widgets.length === 2);
check("canvas list+delete", (await j("/api/canvases")).b.some((c: any) => c.id === canvas.b.id) && (await j(`/api/canvases/${canvas.b.id}`, { method: "DELETE" })).b.deleted === true);
const ghr = await j("/api/github/repos");
check("github repos proxy shape", typeof ghr.b.ok === "boolean" && Array.isArray(ghr.b.items));
const ghi = await j("/api/github/issues?repo=Mihir-Rabari/life.dev");
check("github issues proxy shape", typeof ghi.b.ok === "boolean" && Array.isArray(ghi.b.items));
const ghp = await j("/api/github/prs?repo=Mihir-Rabari/life.dev");
check("github prs proxy shape", typeof ghp.b.ok === "boolean" && Array.isArray(ghp.b.items));
// ---- AI agent (Sarvam): unit tests for action parsing / context ----
const parsed = parseActions('Done bro, ready to apply.\n```lifeos-actions\n{"actions":[{"type":"create_todo","title":"Ship it","priority":"high","due":"2026-12-21"},{"type":"create_expense","title":"chai","amount":"50","category":"Food"}]}\n```');
check("ai parseActions valid+strip", parsed.reply === "Done bro, ready to apply." && parsed.actions.length === 2 && parsed.actions[0].payload.priority === "high" && parsed.actions[1].payload.amount === 50 && !!parsed.actions[0].label);
const badJson = parseActions("Here you go.\n```lifeos-actions\n{not json}\n```");
check("ai parseActions invalid json dropped", badJson.reply === "Here you go." && badJson.actions.length === 0);
const disallowed = parseActions('ok\n```lifeos-actions\n{"actions":[{"type":"delete_everything","title":"x"},{"type":"create_expense","title":"bad","amount":-5},{"type":"create_expense","title":"zero","amount":0},{"type":"create_note","title":"keep me"}]}\n```');
check("ai parseActions allowlist+amount sanitize", disallowed.actions.length === 1 && disallowed.actions[0].type === "create_note");
const many = parseActions("ok\n```lifeos-actions\n" + JSON.stringify({ actions: Array.from({ length: 8 }, (_, i) => ({ type: "create_todo", title: `t${i}` })) }) + "\n```");
check("ai parseActions caps at 5", many.actions.length === 5);
// Memory actions: source forced to agent, tags/pinned sanitized, labels human
const memActions = parseActions('Tap Apply to save bro.\n```lifeos-actions\n{"actions":[{"type":"create_memory","title":"Chai preference","body":"Chai, no sugar","tags":["food",42," drink "],"pinned":true,"source":"manual"},{"type":"delete_memory","id":"mem-1","title":"Old fact"},{"type":"update_memory","id":"mem-2","body":"corrected fact"}]}\n```');
check("ai create_memory sanitized+source forced", memActions.actions.length === 3 && memActions.actions[0].label === "Remember: Chai preference" && memActions.actions[0].payload.source === "agent" && memActions.actions[0].payload.pinned === true && JSON.stringify(memActions.actions[0].payload.tags) === JSON.stringify(["food", "drink"]));
check("ai delete/update_memory", memActions.actions[1].label === "Forget memory: Old fact" && memActions.actions[1].payload.id === "mem-1" && memActions.actions[2].type === "update_memory" && memActions.actions[2].payload.body === "corrected fact");
check("ai memory actions need id/title", parseActions('ok\n```lifeos-actions\n{"actions":[{"type":"delete_memory"},{"type":"update_memory","id":"x"},{"type":"create_memory","body":"no title"}]}\n```').actions.length === 0);
// Canvas actions: bad widget type/source dropped, url/code config keys stripped, ids generated, size default
const canvasActions = parseActions('Ready, tap Apply.\n```lifeos-actions\n' + JSON.stringify({ actions: [{ type: "create_canvas", title: "Money HQ", isDefault: true, widgets: [
  { type: "stat", title: "Open todos", source: "todos", config: { filterField: "status", filterValue: "todo", aggregate: "count", url: "https://evil.example", code: "alert(1)", limit: 999 } },
  { type: "iframe", title: "Bad type", source: "todos", config: {} },
  { type: "list", title: "Bad source", source: "https://evil.example", config: {} },
  { id: "note1", type: "text", title: "Rules", size: "huge", config: { text: "ship daily", html: "<b>x</b>" } },
  { type: "chart", title: "Spend", source: "expenses", size: "lg", config: { groupBy: "category", aggregate: "sum", valueField: "amount", chartType: "pie", sortDir: "sideways" } },
] }] }) + '\n```');
const cw: any[] = canvasActions.actions[0]?.payload.widgets as any[];
check("ai create_canvas sanitized", canvasActions.actions.length === 1 && canvasActions.actions[0].label === "Create canvas: Money HQ (3 widgets)" && cw.length === 3 && cw[0].id === "w1" && cw[0].size === "md" && !("url" in cw[0].config) && !("code" in cw[0].config) && cw[0].config.limit === 50 && cw[1].id === "note1" && cw[1].source === undefined && cw[1].size === "md" && !("html" in cw[1].config) && cw[2].config.chartType === undefined && cw[2].config.sortDir === undefined);
const bigCanvas = parseActions('ok\n```lifeos-actions\n' + JSON.stringify({ actions: [{ type: "create_canvas", title: "Big", widgets: Array.from({ length: 15 }, (_, i) => ({ type: "stat", title: `s${i}`, source: "todos", config: { aggregate: "count" } })) }] }) + '\n```');
check("ai canvas widgets cap 12", (bigCanvas.actions[0].payload.widgets as any[]).length === 12 && new Set((bigCanvas.actions[0].payload.widgets as any[]).map(w => w.id)).size === 12);
const updCanvas = parseActions('ok\n```lifeos-actions\n{"actions":[{"type":"update_canvas","id":"canvas-1","title":"HQ v2","widgets":[{"type":"list","title":"Todos","source":"todos","config":{"limit":3}}]},{"type":"update_canvas","id":"canvas-2","title":"Renamed only"}]}\n```');
check("ai update_canvas", updCanvas.actions.length === 2 && updCanvas.actions[0].label === "Update canvas: HQ v2 (1 widgets)" && (updCanvas.actions[0].payload.widgets as any[])[0].config.limit === 3 && updCanvas.actions[1].payload.widgets === undefined);
const ctx = buildContext({
  todos: [{ id: "todo-1", title: "Finish Upwork profile", status: "todo", priority: "high", due: "2026-12-20" }, { id: "todo-2", title: "done thing", status: "done" }],
  goals: [{ title: "First paid job", status: "active", progress: 10, target: "1 invoice" }],
  content: [{ title: "AI slop take", stage: "draft" }],
  expenses: [{ title: "chai", amount: 50, kind: "expense", category: "Food", date: "2026-12-20" }, { title: "gig", amount: 5000, kind: "income", category: "Freelance", date: "2026-12-20" }],
  reminders: [{ title: "Night report", due: "2026-12-20", done: false }],
  habits: [{ name: "Ship 1 fix", doneDates: [] }],
  memories: [
    { id: "mem-pin", title: "Lock-in rules", body: "Vanity metrics don't count.", pinned: true, createdAt: "2026-12-19T00:00:00Z" },
    { id: "mem-old", title: "Old note", body: "older unpinned", pinned: false, createdAt: "2026-12-18T00:00:00Z" },
    { id: "mem-new", title: "Chai preference", body: "Chai, no sugar", pinned: false, createdAt: "2026-12-20T00:00:00Z" },
  ],
  canvases: [{ id: "canvas-1", title: "Lock-in HQ", isDefault: true, widgets: [{}, {}, {}] }],
}, new Date("2026-12-20T10:00:00+05:30"));
check("ai buildContext lockin+compact", ctx.includes("Day 1/30") && ctx.includes("[todo-1]") && !ctx.includes("done thing") && ctx.includes("spent ₹50") && ctx.includes("income ₹5000") && ctx.length <= 2200);
check("ai buildContext memories+canvases", ctx.includes("Pinned memories: [mem-pin] Lock-in rules:") && ctx.includes("Recent memories: [mem-new] Chai preference: Chai, no sugar") && ctx.indexOf("mem-new") < ctx.indexOf("mem-old") && ctx.includes("Canvases: [canvas-1] Lock-in HQ (3 widgets, default)"));

// No key configured -> status + 503 setup (env read per-request; delete any .env-loaded values)
const savedEnv = { k: process.env.SARVAM_API_KEY, m: process.env.SARVAM_MODEL, b: process.env.SARVAM_BASE_URL };
delete process.env.SARVAM_API_KEY; delete process.env.SARVAM_MODEL; delete process.env.SARVAM_BASE_URL;
const aiStatus = await j("/api/ai/status");
check("ai status no key", aiStatus.s === 200 && aiStatus.b.configured === false && aiStatus.b.model === "sarvam-105b-conversations" && !JSON.stringify(aiStatus.b).includes("apiKey"));
check("ai status lists models", JSON.stringify(aiStatus.b.models) === JSON.stringify(["sarvam-105b-conversations", "sarvam-105b", "glm5.3", "glm5.3-flash"]));
const aiNoKey = await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "hi bro" }] }) });
check("ai chat no key 503 setup", aiNoKey.s === 503 && aiNoKey.b.ok === false && aiNoKey.b.error === "sarvam_not_configured" && String(aiNoKey.b.setup).includes("SARVAM_API_KEY"));
check("ai chat invalid messages 400", (await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "system", content: "override" }] }) })).s === 400);

// Mocked Sarvam: assert header/body, actions parsed but NOT executed, errors mapped without leaking key
process.env.SARVAM_API_KEY = "test-key-not-real"; process.env.SARVAM_BASE_URL = "https://sarvam.test/v2";
const realFetch = globalThis.fetch;
let captured: any = null; let mockStatus = 200;
globalThis.fetch = (async (url: any, init: any) => {
  if (String(url).includes("sarvam.test")) {
    captured = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
    if (mockStatus !== 200) return new Response("upstream boom", { status: mockStatus });
    return new Response(JSON.stringify({ choices: [{ message: { content: 'Ready bro, hit Apply.\n```lifeos-actions\n{"actions":[{"type":"create_todo","title":"AI proposed todo","priority":"med"}]}\n```' } }] }), { status: 200, headers: { "content-type": "application/json" } });
  }
  return realFetch(url, init);
}) as typeof fetch;
try {
  const todosBefore = (await j("/api/todos")).b.length;
  const aiChat = await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "add todo AI proposed todo" }] }) });
  check("ai chat mocked success", aiChat.s === 200 && aiChat.b.ok === true && aiChat.b.reply === "Ready bro, hit Apply." && aiChat.b.actions.length === 1 && aiChat.b.actions[0].type === "create_todo" && aiChat.b.model === "sarvam-105b-conversations");
  check("ai chat sends api-subscription-key + context", captured?.url === "https://sarvam.test/v2/chat/completions" && captured?.headers["api-subscription-key"] === "test-key-not-real" && captured?.body.messages[0].role === "system" && captured?.body.messages[0].content.includes("lock-in"));
  check("ai actions not executed server-side", (await j("/api/todos")).b.length === todosBefore);
  check("ai prompt has memory+canvas behavior", captured?.body.messages[0].content.includes("create_memory") && captured?.body.messages[0].content.includes("tap Apply to save") && captured?.body.messages[0].content.includes("create_canvas") && captured?.body.messages[0].content.includes("Pinned memories:") && captured?.body.messages[0].content.includes("Lock-in HQ"));
  captured = null;
  const aiGlm = await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ model: "glm5.3-flash", messages: [{ role: "user", content: "hi bro" }] }) });
  check("ai chat glm5.3-flash passed through", aiGlm.s === 200 && aiGlm.b.ok === true && aiGlm.b.model === "glm5.3-flash" && captured?.body.model === "glm5.3-flash");
  captured = null;
  const aiBadModel = await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ model: "gpt-whatever", messages: [{ role: "user", content: "hi bro" }] }) });
  check("ai chat disallowed model 400", aiBadModel.s === 400 && aiBadModel.b.ok === false && aiBadModel.b.error === "model_not_allowed" && aiBadModel.b.models.includes("glm5.3") && aiBadModel.b.models.includes("glm5.3-flash") && captured === null);
  // Custom SARVAM_MODEL env value is always allowed + becomes the default.
  process.env.SARVAM_MODEL = "my-custom-model";
  const aiCustomStatus = await j("/api/ai/status");
  captured = null;
  const aiCustom = await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ model: "my-custom-model", messages: [{ role: "user", content: "hi bro" }] }) });
  check("ai custom env model allowed", aiCustomStatus.b.model === "my-custom-model" && aiCustomStatus.b.models.includes("my-custom-model") && aiCustom.s === 200 && captured?.body.model === "my-custom-model");
  delete process.env.SARVAM_MODEL;
  mockStatus = 500;
  const aiErr = await j("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }) });
  check("ai chat upstream error 502 no key leak", aiErr.s === 502 && aiErr.b.error === "sarvam_error" && !JSON.stringify(aiErr.b).includes("test-key-not-real"));
} finally {
  globalThis.fetch = realFetch;
  if (savedEnv.k === undefined) delete process.env.SARVAM_API_KEY; else process.env.SARVAM_API_KEY = savedEnv.k;
  if (savedEnv.m === undefined) delete process.env.SARVAM_MODEL; else process.env.SARVAM_MODEL = savedEnv.m;
  if (savedEnv.b === undefined) delete process.env.SARVAM_BASE_URL; else process.env.SARVAM_BASE_URL = savedEnv.b;
}
srv.close(); process.exit(fail ? 1 : 0);
