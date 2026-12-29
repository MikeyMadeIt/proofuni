# proofuni

**50 careers. 12 months. Proof every month.**

proofuni is a free career library. Pick one of 50 career "books"; each book is a
12-month roadmap where every month gives you what to study, one practical task, a
checkable "done when", a tutor prompt you can copy into ChatGPT or Claude, and a
concrete proof of work to publish. Twelve months = twelve proofs = a portfolio.

No account, no tuition, no backend. Saved books, progress, theme, and your
Student ID live in your browser's localStorage.

Live: https://proofuni.vercel.app

## Status

Launch library: all 50 volumes on the shelf, **24 fully written and open**
(Technology 7, Finance 3, Business 6, Creative 8), 26 coming soon. The
remaining volumes unlock as they are written, by demand.

## Features

- Library grid with search (`/` shortcut), category tabs, and sorting
- Book drawer per volume (`#<slug>` deep links) with 12 month accordions
- Copyable tutor prompt per month + Open in ChatGPT / Claude
- Mark months complete; progress bars everywhere
- Saved books get their own page (`#saved`) — the bookmark icon in the header
- Light (true white) / dark (true black) theme toggle with a circular
  view-transition, persisted, respects your OS on first visit
- Loading splash on first open / reload only; saved page, privacy and terms
  views (`#saved`, `#privacy`, `#terms`)
- Original filled-silhouette animal illustrations per category on every cover
  (owl, bull, fox, peacock — hand-coded SVG in `components/animals.js`)
- No cookies and no tracking, so no cookie banner; see `#privacy`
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
index.html                  Page shell: loading splash, header, library,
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
      covers.css            Book grid + covers
      drawer.css            Book drawer + custom month accordions
      feedback.css          Empty states, modal, toast
    pages/
      saved.css             Saved-books page
  js/
    app.js                  Entry point: wiring only
    core/
      state.js              Shared state + localStorage persistence
      data.js               Categories + careers.json loading
      router.js             Hash routing ("" library · "#saved" · "#<slug>")
    components/
      theme.js              Light/dark toggle + circle view transition
      drawer.js             Book drawer, months, tutor prompts
      student-id.js         Student ID generator (canvas)
      animals.js            Original animal cover illustrations (inline SVG)
    pages/
      library.js            Library view: search, tabs, sort, grid, covers
      saved.js              Saved-books page
    utils/
      ui.js                 DOM / escape / icon / toast / clipboard helpers
      custom-select.js      Custom dropdown (no native <select>)
  data/
    careers.json            All 50 volumes and their content
vercel.json                 Static hosting config
```

localStorage keys (stable — don't rename): `proofuni_saved`,
`proofuni_progress`, `proofuni_student_id`, `proofuni_banner_dismissed`,
`proofuni_theme`.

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

Coming-soon volumes carry cover metadata only (`status: "coming-soon"`).
Quality rules: every month ends in a publishable output; resource links are
free-first and verified live; "done when" must be checkable by the student alone.

## Roadmap

1. Content sprints to unlock the remaining 26 volumes (24 open at launch)
2. Cover art upgrade, OG image, custom domain
3. Accounts / cross-device sync only if demanded (would be the first backend)
