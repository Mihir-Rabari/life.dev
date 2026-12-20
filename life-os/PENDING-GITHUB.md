# Pending GitHub writes (blocked 2026-12-19 night, Mihir asleep — do not wait)

## Blocker
GitHub connector is connected as Mihir-Rabari and issue_write was approved, but GitHub returned:
`403 Resource not accessible by integration` for POST /repos/Mihir-Rabari/life.dev/issues.
Cause: `life.dev` is not selected in the Muse GitHub App installation.
Fix (Mihir, 1 min): GitHub → Settings → Applications → Muse app → Configure → select `life.dev`
(or the Select repositories link in chat). Then Muse files issues + pushes branch, no other input needed.

Also: cloned repo content failed a local execution-risk check, so nothing from the clone was run,
installed, or copied. Existing client/ + server/ untouched. New code built fresh in ~/workspace/life-os.

## Pending write 1 — file 12 issues
Exact titles/bodies: ISSUES-TO-FILE.md (dashboard, content, calendar, todo, focus, notes,
habits/lock-in, money/Upwork, InboxFM, MCP, auth, rebuild epic).

## Pending write 2 — push branch (never main, never force)
Branch: `life-os-nextjs` from default branch. Add these paths at repo root (beside existing client/server):
- package.json (NOTE: replaces root workspaces — review in PR; alternative: put under life-os/ folder)
- README-LIFEOS.md (rename README.md to avoid clobbering existing README in PR)
- apps/web/**, apps/server/**, packages/mcp/**, ISSUES-TO-FILE.md, .gitignore additions
Exclude: node_modules, .next, dist, .env. Only .env.example files.
Then open PR: "Life OS: Next.js + Express + MongoDB + MCP (lock-in edition)" linking the 12 issues.

Local fallback if connector still blocked:
```bash
cd ~/workspace/life-os && git init && git add -A && git commit -m "Life OS: Next.js + Express + MongoDB + MCP"
git remote add origin https://github.com/Mihir-Rabari/life.dev.git
git checkout -b life-os-nextjs && git push -u origin life-os-nextjs   # Mihir's own credentials
```
