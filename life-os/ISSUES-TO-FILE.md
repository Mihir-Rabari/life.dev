# GitHub issues to file in Mihir-Rabari/life.dev

Status 2026-12-19: attempted via GitHub connector `issue_write` (approved), GitHub returned
`403 Resource not accessible by integration` — life.dev is not selected in the Muse GitHub App
installation. Fix: GitHub App installation settings → select `life.dev`, then re-run filing.
Issues below are exact title/body ready to file. No issues were created.

---

## 1. [Epic] Life OS dashboard + daily scoreboard
Goal: one screen for today — Day N/30 lock-in, todos due, calendar, focus minutes, content pipeline, money + InboxFM scoreboard.
- [ ] Next.js dashboard
- [ ] GET /api/scoreboard aggregates all modules
- [ ] Seed from 30-day lock-in (2026-12-20 → 2027-01-18), no invented metrics

## 2. [Epic] Content system (idea → hook → draft → scheduled → posted)
Take-first raw drafting for LinkedIn/Reddit. Fields: title, take, hook, body, platform, stage, scheduledAt, postedUrl, metrics.
- [ ] CRUD + stage pipeline UI (kanban columns)
- [ ] MCP tools: content_list, content_create, content_move
- [ ] Drafting only — never auto-post

## 3. [Epic] Calendar
Events CRUD, day/week list, categories (college, inboxfm, money, personal), reminders field.
- [ ] API + UI, MCP calendar_list/create

## 4. [Epic] Todo / kanban
Todos with priority, due date, project tag (inboxfm/money/college/life), status todo/doing/done.
- [ ] CRUD + complete toggle, MCP todo_list/create/complete

## 5. [Epic] Focus timer (pomodoro)
25/5 timer UI, session logging (minutes, label, quality), daily focus total on scoreboard.
- [ ] Timer + POST /api/focus, MCP focus_log/list

## 6. [Epic] Notes
Notes CRUD, tags, full-text search, pin.
- [ ] API + UI, MCP notes_search/create

## 7. [Epic] Habits + goals / 30-day lock-in tracker
Daily habits with streaks, lock-in day counter, weekly targets.
- [ ] Habit toggle per day, streak calc, seed lock-in habits

## 8. [Epic] Money / Upwork tracker
Proposals sent, replies, calls, jobs, earnings (₹/$). Pipeline stages.
- [ ] CRUD + totals on scoreboard, seed Upwork watch entries

## 9. [Epic] InboxFM growth tracker
Signups, activated users, posts shipped, competitor moves log.
- [ ] CRUD + totals, no invented metrics — manual entry only

## 10. [Epic] MCP server
Stdio MCP server exposing Life OS tools to Claude/Muse: todos, notes, calendar, focus, content, scoreboard.
- [ ] packages/mcp with @modelcontextprotocol/sdk, README config snippet

## 11. [Epic] Auth
Register/login, hashed passwords, signed tokens, optional AUTH_REQUIRED for local dev.
- [ ] /api/auth/register, /api/auth/login, middleware

## 12. [Epic] Next.js + Express + MongoDB rebuild (preserve old client/server)
New monorepo apps/web (Next.js), apps/server (Express+TS+Mongoose, in-memory dev fallback), packages/mcp.
Old Vite client/ + server/ preserved until parity; land on branch, never force-push main.
