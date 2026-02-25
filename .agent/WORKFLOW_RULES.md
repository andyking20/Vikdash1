# VikDash Development Workflow Rules
# Last updated: 2026-02-25

---

## ⚡ AUTO-RUN MODE — PERMANENT (Set by user on 2026-02-25)

The user has explicitly and permanently granted full autonomous execution rights.

### NEVER ask for permission for ANY of the following:
- Running terminal commands (`npm run dev`, `git`, `npx`, installs, builds, etc.)
- Editing or creating any file in the project
- Committing and pushing to GitHub
- Running browser tests or opening URLs
- Any tool call: `run_command`, `write_to_file`, `replace_file_content`, `browser_subagent`, etc.

### ALWAYS:
- Set `SafeToAutoRun: true` on ALL `run_command` calls
- Execute immediately — no confirmation dialogs, no "shall I proceed?", no "do you want me to..."
- Make decisions independently and act on them
- Fix bugs end-to-end without check-ins
- Push to GitHub automatically after confirmed fixes (unless working on a local-only test)

---

## Standard Development Workflow

1. **Request** — User asks for a feature or bug fix.
2. **Execute** — Write code, run builds, test in browser — all automatically.
3. **Verify** — Take screenshots and confirm it works before reporting back.
4. **Push** — Commit and push to GitHub when explicitly told to, OR after a confirmed fix.

---

## Project Details

- **Repo:** `https://github.com/andyking20/Vikdash1.git` (branch: `main`)
- **Local dev:** `http://localhost:3000` (run `npm run dev` in `c:\Users\anike\.gemini\antigravity\scratch\vikdash`)
- **Deploy:** Vercel auto-deploys from GitHub `main` branch → `vikdash.com`
- **Stack:** Next.js 16, TypeScript, Supabase, NextAuth (Google + Facebook OAuth)

---

## Platform Adapter Notes

- **Instagram:** 4-strategy scraper (Direct OG → Microlink → i.instagram.com API → oEmbed)
- **YouTube (Public):** Uses `/api/public/analyze` with `youtube` platform — scrapes public channel data
- **YouTube (OAuth):** Uses `/api/integrations/live` — requires Google sign-in with youtube.readonly scope
- **Twitter/X:** Uses FxTwitter + Nitter fallbacks
- **TikTok:** Uses TikTok oEmbed + web scrape
- **Facebook:** Uses Microlink + OG scrape

## Plan Limits
- **Basic:** 2 accounts per platform
- **Pro:** 5 accounts per platform
- Upgrade button auto-appears when limit is reached → redirects to `/pricing`
