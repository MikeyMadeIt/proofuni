# proofuni

[![Live site](https://img.shields.io/badge/live-proofuni.vercel.app-7a1f2b)](https://proofuni.vercel.app)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/MikeyMadeIt/proofuni?style=social)](https://github.com/MikeyMadeIt/proofuni/stargazers)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

**50 careers. 12 months. Proof every month.**

**Don’t just learn it. Prove it, monthly.**

proofuni is a free year-of-proof studio. Each of 50 careers is a 12-month
**proof track**: every month is a proof brief — what to learn, what to build,
a checkable "done when", a coach prompt for ChatGPT or Claude, and one proof
artifact to publish. Twelve months = twelve proofs = a portfolio anyone can
verify. Twelve months is the map, not a deadline: run a track at fast
(~6 months), steady (12), or relaxed (~24) pace.

No account, no tuition, no backend. Saved tracks, proof ledger, proof links,
pace, theme, language, and your Student ID live in your browser's localStorage.

Live: **https://proofuni.vercel.app** · Discussions: https://github.com/MikeyMadeIt/proofuni/discussions

## How it works

1. **Pick a track** — one of 50 careers, each a 12-month proof track.
2. **Set your pace** — fast (~6 months), steady (12), or relaxed (~24).
3. **Open a month's proof brief** — what to learn, what to build, and a
   checkable "done when".
4. **Copy the coach prompt** into ChatGPT or Claude — a short brief
   with the month's context and your pace. It starts teaching right
   away, checks your understanding, and grades honestly against
   "done when".
5. **Publish the proof artifact and log it** in your proof ledger.
   Twelve months = twelve proofs = a portfolio anyone can verify.

## Status

All 50 tracks are fully written and open
(Technology 15, Finance 7, Business 13, Creative 15) — 600 monthly
proof briefs, no coming-soon tracks.

## Features

- Track board with search (`/` shortcut), category tabs, and sorting
- Clean typographic track cards with a per-career Lucide icon
- Track drawer per career (`#<slug>` deep links) with outcome, pace selector
  + estimated finish date, and 12 month briefs
- Copyable coach prompt per month (weekly plan, quizzes, honest grading)
  + Open in ChatGPT / Claude; prompt adapts to your pace
- Log proofs month by month, with an optional link to each published
  artifact; proof ledger, honors, and a published-proofs portfolio on `#saved`
- Completion certificate card (PNG download / share) at 12/12 on a track
- Weekly reminder: downloadable `.ics` calendar file + optional browser
  notifications while proofuni is open
- Backup export/import (one JSON file) so progress survives a device switch
- English / Tagalog interface toggle (track content stays English for now;
  the coach prompt asks the AI to reply in Tagalog when TL is selected)
- Continue card resumes your last track; "Surprise me" opens a random track
- Proof checklist export per track (copy or download Markdown)
- Saved tracks get their own page (`#saved`) — your proof board
- Light (#fff) / dark (#000) theme toggle with a circular view-transition,
  persisted, respects your OS on first visit
- Loading splash on first open / reload only; privacy and terms views
  (`#privacy`, `#terms`); no cookies, no tracking, no cookie banner
- Student ID generator with PNG download and Share on X
- Fully custom controls (dropdowns, accordions, search) — no native-looking UI
- Fully responsive; no account needed

## Stack

- HTML / CSS / vanilla JS (ES modules, no build step)
- Bootstrap 5 + Lucide icons + Google Fonts (Poppins, JetBrains Mono)
- Static hosting on Vercel (`vercel.json` included), auto-deploys from `main`
- Content in `assets/data/careers.json` — tutor prompts are generated from month
  data, never stored 600 times

## Project structure

```
index.html                  Page shell: loading splash, header, track board,
                            saved, privacy and terms views,
                            drawer, Student ID modal
assets/
  css/
    main.css                Stylesheet entry (imports the folders below)
    base/
      themes.css            Design tokens for light + dark themes
      base.css              Typography, buttons, forms, scrollbar, focus
    layout/
      header.css            Follow banner + sticky header
      sections.css          Hero, how-it-works, footer
    components/
      controls.css          Search bar, category tabs, custom dropdown
      covers.css            Track board + folder cards
      drawer.css            Track drawer + custom month accordions
      feedback.css          Empty states, modal, single toast
      loading.css           Loading splash
    pages/
      saved.css             Proof board (saved tracks) page
      legal.css             Privacy / terms pages
  js/
    app.js                  Entry point: wiring only
    core/
      state.js              Shared state + localStorage persistence
      data.js               Categories + careers.json loading
      router.js             Hash routing ("" board · "#saved" · "#<slug>")
    components/
      theme.js              Light/dark toggle + circle view transition
      drawer.js             Track drawer, months, coach prompts
      student-id.js         Student ID generator (canvas)
      animals.js            Retired stub (folder cards replaced cover art)
    pages/
      library.js            Track board: search, tabs, sort, grid, folders
      saved.js              Proof board page
    utils/
      ui.js                 DOM / escape / icon / toast / clipboard helpers
      custom-select.js      Custom dropdown (no native <select>)
  data/
    careers.json            All 50 tracks and their content
vercel.json                 Static hosting config
```

localStorage keys (stable — don't rename): `proofuni_saved`,
`proofuni_progress`, `proofuni_student_id`, `proofuni_banner_dismissed`,
`proofuni_theme`, `proofuni_pace`, `proofuni_last`.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(A static server is needed because the library data is fetched as JSON and
the JS uses ES modules.)

## Content model

Each career in `assets/data/careers.json`:

```json
{
  "vol": 1, "slug": "ai-engineer", "title": "AI Engineer",
  "category": "technology", "status": "open",
  "goal": "One-sentence 12-month outcome",
  "resource": { "title": "Primary free resource", "url": "https://…", "note": "Free" },
  "repo": { "title": "Reference repo", "url": "https://github.com/…" },
  "months": [
    { "title": "…", "study": "…", "task": "…", "doneWhen": "…", "output": "…" }
  ]
}
```

Every track carries the full schema above (`status: "open"`, 12 months).
Quality rules: every month ends in a publishable output; resource links are
free-first and verified live; "done when" must be checkable by the student alone.

## Roadmap

1. OG image, custom domain
2. Accounts / cross-device sync only if demanded (would be the first backend)
3. New tracks beyond the first 50, by demand

## Contributing

Issues, discussions, and pull requests are welcome — especially improving a
track's briefs or fixing a dead resource link. Start with
[CONTRIBUTING.md](CONTRIBUTING.md) and the
[Code of Conduct](CODE_OF_CONDUCT.md). Questions and proof-sharing live in
[Discussions](https://github.com/MikeyMadeIt/proofuni/discussions).

## License

[MIT](LICENSE) © 2026 Michael Angelo Ricamata.

Built by [**MikeyMadeIt**](https://github.com/MikeyMadeIt). If proofuni helps
you ship your first proof, a ⭐ on the repo helps other learners find it.
