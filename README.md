# proofuni

**50 careers. 12 months. Proof every month.**

proofuni is a free career library. Pick one of 50 career "books"; each book is a
12-month roadmap where every month gives you what to study, one practical task, a
checkable "done when", a tutor prompt you can copy into ChatGPT or Claude, and a
concrete proof of work to publish. Twelve months = twelve proofs = a portfolio.

No account, no tuition, no backend. Saved books, progress, and your Student ID
live in your browser's localStorage.

## Status

MVP: full library shell with all 50 volumes on the shelf. Six flagship volumes
are fully written and open — AI Engineer, Frontend Developer, Data Analyst,
Product Designer, Startup Founder, Video Editor. The rest unlock as they are
written (launch target: 24 open volumes).

## Stack

- HTML / CSS / vanilla JS
- Bootstrap 5 + Lucide icons + Google Fonts (Playfair Display, Inter, JetBrains Mono)
- Static hosting on Vercel (`vercel.json` included)
- Content in `assets/data/careers.json` — tutor prompts are generated from month
  data, never stored 600 times

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(A static server is needed because the library data is fetched as JSON.)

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

1. Content sprint to 24 open volumes, then all 50
2. Cover art upgrade, OG image, custom domain
3. Accounts / cross-device sync only if demanded (would be the first backend)
