# Contributing to proofuni

Thanks for helping people prove what they learn. proofuni is a static site
(HTML/CSS/vanilla JS, no build step) plus content in
`assets/data/careers.json`. Most contributions are either **content**
(improving or adding a career track) or **code/UI**.

## Run locally

```bash
git clone https://github.com/MikeyMadeIt/proofuni.git
cd proofuni
python3 -m http.server 8000
# open http://localhost:8000
```

A static server is required: track data is fetched as JSON and the JS uses
ES modules. There is nothing to install and no build step.

## Ways to contribute

- **Report a bug** — use the Bug report issue template.
- **Request a feature or a track** — use the Feature / track request template,
  or start a Discussion for open-ended ideas.
- **Improve or add a track** — all 50 launch tracks are open; sharper
  briefs and new careers are welcome. See "Writing a track" below.
- **Fix a resource link** — links rot; verified replacements are welcome.
- **Improve code/UI** — keep the design language: evidence-constellation
  identity (12 lit nodes, ledger grid, burgundy/gold), pure white/black
  themes, light opposite-theme borders, soft shadows only, custom controls
  (no native `<select>`), Poppins + Lucide icons, folder-categorized CSS/JS,
  reduced-motion safe animations.

## Writing a track (content)

Tracks live in `assets/data/careers.json`. A complete track has
`"status": "open"`, `goal`, `resource`, `repo`, and exactly **12 months**:

```json
{
  "vol": 1, "slug": "ai-engineer", "title": "AI Engineer",
  "category": "technology", "categoryLabel": "Technology",
  "color": "#1d3557", "color2": "#2a5a8a", "icon": "brain-circuit",
  "keywords": ["llm", "python"],
  "status": "open",
  "goal": "One-sentence 12-month outcome.",
  "resource": { "title": "Primary free resource", "url": "https://…", "note": "Free" },
  "repo": { "title": "Reference repo", "url": "https://github.com/…" },
  "months": [
    { "title": "…", "study": "…", "task": "…", "doneWhen": "…", "output": "…" }
  ]
}
```

Quality rules — these are the product:

1. **Every month ends in proof.** `output` is a publishable artifact
   (repo, post, video, portfolio piece), not "understand X".
2. **`doneWhen` is checkable by the student alone**, without a teacher.
3. **Resources are free-first and verified live** at submission time.
   Note honestly if something is freemium.
4. **Original writing only.** Do not copy roadmaps, prompts, or text from
   other sites.
5. Months build on each other: foundations → guided builds → independent
   work → portfolio/capstone.

Coach prompts are generated from month data by template — never store
per-month prompt text in the JSON.

## Code style

- Vanilla JS ES modules, organized by folder:
  `assets/js/{core,components,pages,utils}`, CSS in
  `assets/css/{base,layout,components,pages}`. Put new code in the matching
  folder; keep `app.js`/`main.css` as wiring/entry only.
- No build step, no framework, no new dependencies without discussion.
- localStorage keys are stable — never rename existing `proofuni_*` keys;
  document any new key in the Privacy view.
- Bump the `?v=` asset version in `index.html` and module imports when you
  change site CSS/JS, so returning visitors don't get stale cached assets.
- Test in light and dark, mobile and desktop. Reduced-motion must keep
  working.

## Pull requests

1. Fork, branch from `main` (e.g. `content/data-engineer-track`,
   `fix/dropdown-z-index`).
2. Keep PRs focused: one track, one fix, or one feature per PR.
3. Describe what changed and how you verified it (screenshots for UI).
4. Link the related issue if there is one.

Maintainer reviews for content quality, link liveness, and design fit.
Small fixes are merged fast; new tracks may get a round of edits — that's
normal, the bar is what makes the tracks worth finishing.

## Code of conduct

Be kind. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
