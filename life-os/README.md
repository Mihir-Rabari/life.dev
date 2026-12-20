# Life OS 🔒 — Mihir's personal ERP, lock-in edition

Next.js frontend + Express/TypeScript API + MongoDB (Mongoose, in-memory dev fallback) + MCP server.
Built for the 30-day lock-in (2026-12-20 → 2027-01-18): InboxFM growth + making money.
UI is an original Notion-inspired workspace: warm-white canvas, 240px sidebar, page properties,
database views (table/list/board/gallery), kanban, calendar month grid, callouts, toggles,
slash quick-add, Cmd/Ctrl+K command palette, dark mode. No copied assets.

## Run
```bash
npm install
cp apps/server/.env.example apps/server/.env   # macOS/Linux; optional: MONGODB_URI, GITHUB_TOKEN, SARVAM_API_KEY
# Windows (cmd/PowerShell): copy apps\server\.env.example apps\server\.env
npm run dev:server   # API  http://localhost:5000
npm run dev:web      # Web  http://localhost:3000
npm test             # API tests
npm run build        # server + mcp + web
```
Without `MONGODB_URI` the API runs in-memory with lock-in seed data (resets on restart).
For a persistent local DB: `docker compose up -d` (starts MongoDB 7 on
`localhost:27017`, data in the `lifeos-mongo-data` volume), keep
`MONGODB_URI=mongodb://localhost:27017/lifeos` in `apps/server/.env`, restart the API.
An Atlas URI works too. Never commit `.env`.

## Pages
Dashboard scoreboard (Day N/30, due today, habits, focus, expenses, money, InboxFM) ·
Todos (list/table/board) · Calendar (month grid + list) · Focus pomodoro + session log ·
Notes (gallery/list/table, pin, search) · Content system (idea→hook→draft→scheduled→posted
kanban, take-first, drafting only) · Habits/streaks · **Expenses** (below) ·
Money/Upwork tracker · InboxFM growth tracker · Goals & projects · Journal/daily review ·
Subscriptions · Bookmarks · People/contacts · Learning · Reminders ·
**Projects / Tickets / Pull requests** (GitHub, below) · **Memory** + **Canvases** (below) ·
**AI agent** (Sarvam, below).

Keyboard: `Ctrl+K` search · `Ctrl+\` sidebar · `/` quick-add (slash menu) · `Alt+1–9` jump · `Esc` close.

## 💸 Expense tracker
Add/edit/delete expenses + income, INR (₹) default, categories (Food, Travel, College,
Tools & subscriptions, Fun, Health, Shopping, Freelance, Other), monthly budget per
category with over-budget warnings, month balance + all-time balance, spend-by-category
bars, 14-day daily trend, recurring expenses, search + kind/category/month filters,
dashboard widget. Starter budgets are editable defaults; entries start empty — real numbers only.

## 🗂️ Project management (GitHub)
- **Projects**: local projects linked to GitHub repos (seeded: life.dev, inboxfm-connect,
  ai-gateway), status/progress, live open issues + PRs for the selected repo.
- **Tickets**: kanban (todo/doing/review/done, drag-drop) of local tickets + live GitHub
  issues for the repo. Creating a ticket always saves locally; it creates a real GitHub
  issue only if `GITHUB_TOKEN` is set on the server, otherwise it queues as
  **pending sync** with the exact payload stored on the ticket.
- **Pull requests**: open/draft/merged/closed from GitHub, table/list/board.
  Checks/review state need per-PR API calls (rate-limit heavy) — open the PR for live state.
- Repo picker defaults to Mihir-Rabari repos and lists all his public repos.

### GitHub setup
Reads use the public GitHub API (60 req/hr unauthenticated, 5-min server cache,
graceful rate-limit errors). For 5,000 req/hr + issue creation:
1. Create a token at github.com/settings/tokens (classic `repo` scope, or fine-grained
   with Issues read/write on the repos you want).
2. Put `GITHUB_TOKEN=<token>` in `apps/server/.env` (gitignored, never commit it).
3. Restart the API. New tickets now create GitHub issues and show `synced ✓`.

Note: Muse's own GitHub App still cannot write to `life.dev` until that repo is selected
in the App installation — that's separate from this app's token-based sync.

## 🧠 Memory
Durable facts, preferences and decisions the agent recalls in every chat
(`{title, body, tags, pinned, source: manual|agent}`). Pinned memories (max 6)
plus the most recent unpinned (max 4) ride along in the agent's context.
Seeded: pinned lock-in rules + the raw, take-first post-style preference.
Say "remember… / I prefer… / note that…" and the agent proposes a
`create_memory` action (source forced to `agent`); "forget X" → `delete_memory`,
a correction → `update_memory`. Full CRUD at `/api/memories` (`?q=` search).

## 🎛️ Canvases
Named dashboards of declarative widgets — data the UI renders, never code:
`{title, description, isDefault, widgets:[{id, type, title, source, size, config}]}`.
Widget types: `stat · list · chart · table · text · progress · calendar`.
Sources are allowlisted only: todos, expenses, content, goals, habits, notes,
money, inboxfm, projects, memories, scoreboard, github_issues, github_prs.
Config keys are allowlisted too (filterField/filterValue, sortField/sortDir,
limit, field, valueField, labelField, groupBy, aggregate count|sum,
chartType bar|line, text, target, repo) — `url`/`code`/`html` keys are stripped
server-side, widgets cap at 12. Seeded: **Lock-in HQ** (default: open-todos
stat, top todos, goal progress, due-soon calendar, lock-in rules text, expense
sum) and **Money + Content** (spend-by-category chart, content list, money
table, content count). Ask the agent to "make a canvas for…" and it proposes a
full `create_canvas` spec (max 8 widgets) for you to Apply; edits are
`update_canvas` with a full replacement widget list. CRUD at `/api/canvases`.
Note: seeds only run on an empty DB, so an existing database won't gain the
seed memories/canvases automatically.

## 🤖 AI agent (Sarvam)
Chat with a Life OS agent that knows your lock-in day, pinned/recent memories,
open todos, goals, content pipeline, this month's money, due reminders,
today's habits and your canvases (a compact summary is sent to Sarvam with
each message). It replies in your language mix (English / Hinglish / Gujarati)
and can propose actions — add/complete a todo, log an expense/income, draft
content, add a note or reminder, remember/update/forget a memory, and
create/update a canvas. **Actions are never executed automatically**: the
agent returns them as proposals and nothing changes until you click
**Apply** in the UI.

### AI setup
1. Get an API key from the Sarvam Token Factory dashboard.
2. Copy the env template if you haven't: `cp apps/server/.env.example apps/server/.env`
   (Windows: `copy apps\server\.env.example apps\server\.env`).
3. Put `SARVAM_API_KEY=<your key>` in `apps/server/.env`
   (`SARVAM_MODEL` defaults to `sarvam-105b-conversations`).
4. Restart the API (`npm run dev:server`). Check `GET /api/ai/status` →
   `{"configured":true,"model":<default>,"models":[...]}` (the key itself is
   never returned or logged).
Without a key the chat returns a setup message instead of failing silently.
Never commit the real key — `.env` stays local and gitignored.

### Model picker
Sarvam v2 also serves GLM models, so each chat can pick a model:
`POST /api/ai/chat` accepts an optional `model` — one of
`sarvam-105b-conversations`, `sarvam-105b`, `glm5.3`, `glm5.3-flash`
(the UI picker sends this; `GET /api/ai/status` lists them under `models`).
Omit `model` to use the `SARVAM_MODEL` env value (default
`sarvam-105b-conversations`). A custom `SARVAM_MODEL` set in `.env` is always
allowed too and becomes the default. Anything else →
`400 {"ok":false,"error":"model_not_allowed","models":[...]}`.
The success response includes the `model` actually used.

## API
`GET /api/health`, `GET /api/scoreboard`, `GET /api/expenses-summary?month=YYYY-MM`,
CRUD `GET/POST/PATCH/DELETE /api/{todos,notes,events,focus,content,habits,money,inboxfm,
expenses,budgets,goals,journal,bookmarks,contacts,learning,subscriptions,reminders,projects,tickets,memories,canvases}`
(`?q=` search), `POST /api/tickets-create`, `POST /api/auth/{register,login}`,
GitHub proxy `GET /api/github/{repos?user=,issues?repo=owner/name&state=,prs?repo=owner/name&state=}`,
AI agent `GET /api/ai/status` `{ok,configured,model,models}`,
`POST /api/ai/chat` `{messages:[{role,content}],model?}` →
`{ok,reply,actions:[{type,label,payload}],model}` (400 `model_not_allowed`,
503 `sarvam_not_configured` without a key).

## MCP server (40 tools)
```bash
npm run build -w @lifeos/mcp
# config: command "node", args ["<repo>/packages/mcp/dist/index.js"], env LIFEOS_API=http://localhost:5000
```
Tools: scoreboard, todo_*, notes_search, note_create, calendar_*, focus_*, content_*,
habit_list, money_*, inboxfm_list, **expense_list/create/summary**, journal_list/create,
goal_list/create, subscription_list, reminder_list/create, bookmark_list, contact_list,
learning_list, **project_list, ticket_list/create, github_issues, github_prs, github_repos**,
**memory_list/create, canvas_list/create**.

## Screenshots
See `screenshots/README.md` — capture pending (headless browser unavailable in the build VM).

## Data honesty
Seed = lock-in starter tasks/drafts/goals/budgets only. Money, expenses and InboxFM
numbers start at 0 — enter real numbers only.
