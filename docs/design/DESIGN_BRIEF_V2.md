# Design Brief v2 — "Proof Weight" (`DESIGN_BRIEF_V2.md`)

**Scope:** Stage 5 Company Platform (`frontend/styles/tokens.v2.css`, `frontend/components/v2/*`) and future v2 migrations.

## 1. Audience & Product Truth
Recruiters and hiring managers at companies recruiting from Indian colleges compare dozens of candidates between meetings. They distrust inflated resumes and want to know: *what needs my decision, who is credible for this role, and why.*

Every skill in the platform has a **proof state** (`verified`, `evidence_linked`, `observed`, `claimed`, `expired`, `missing`). The UI makes **proof weight** legible at a glance without hidden scores.

## 2. Signature Element: The `CoverageStrip`
For a job, each candidate renders a horizontal strip with one `18 × 10 px` segment per required skill, a small gap, then preferred skills:
- **Verified:** Solid fill, full weight (`#0E6B57`).
- **Evidence-linked:** Diagonal hatch (`#0E6B57` 45° stripes on `#E5F2EE`).
- **Observed:** Thin solid outline with light tint (`#B9790F` border on `#FBF3E2`).
- **Claimed:** Dotted outline, empty (`#9AA7A6`).
- **Expired:** Solid faded fill (`#D6DCD9`) with a diagonal break.
- **Not present:** Baseline tick only, no box (`#9AA7A6`).

Every strip is paired with a plain-language summary (e.g. `"6 of 8 required verified, 1 claimed, 1 missing"`), keyboard-focusable segments revealing evidence count/dates, a 1-click legend (`ProofLegend`), and an `aria-label` text equivalent. In Compare view, strips align into a vertical skill matrix.

## 3. Palette (`--v2-*`)
| Token | Hex | Role |
|---|---|---|
| `--v2-chalk` | `#F1F3EF` | Page background |
| `--v2-sheet` | `#FBFCFA` | Raised working surface (ledger, drawers) |
| `--v2-ink` | `#1C2733` | Primary text & strongest rules |
| `--v2-viridian` | `#0E6B57` | Proof, verified, and primary actions |
| `--v2-ochre` | `#B9790F` | In progress, observed, expiring soon |
| `--v2-stamp` | `#CF4A2C` | Strictly for "needs a human decision" and destructive actions |
| `--v2-fog` | `#9AA7A6` | Muted text, claimed, expired |

No gradients, no glassmorphism, no outer glows, no pure black (`#000000`).

## 4. Typography
- **UI & Tabular:** `Instrument Sans` (fallback: `"Segoe UI", system-ui, sans-serif`) with `font-variant-numeric: tabular-nums lining-nums` for counts, dates, CGPA, and CTCs.
- **Long-form Reading:** `Newsreader` (fallback: `Georgia, serif`) for job descriptions, candidate summaries, and private notes (`line-height: 1.6`, max measure `72ch`).
- **Sentence case** everywhere. No all-caps tracked eyebrows above headings, no `→` appended to buttons, no `·`-joined meta strings, no monospace badges on small labels.

## 5. Radius & Surface Rules
- **Data surfaces** (ledger rows, compare matrix): `2px` (`rounded-[2px]`), hairline `1px` borders, tonal layering, zero drop shadow.
- **Controls** (buttons, inputs, tabs): `6px` (`rounded-md`).
- **Floating overlays** (drawers, dialogs, menus): `12px` (`rounded-xl`) with subtle elevation shadow.

## 6. Layout: Job-First Workspace
```
┌──────────────────────────────────────────────────────────────────────────┐
│ [Agentic Placement]  Working on: Backend Developer, 2027 batch ▾  🔔 P ▾ │
├──────────────────────────────────────────────────────────────────────────┤
│  Overview     Discover     Shortlists     Job details                    │
├──────────────────────────────────────────────────────────────────────────┤
│  Today / All jobs / Colleges / Team / Activity / Settings (Company menu) │
└──────────────────────────────────────────────────────────────────────────┘
```

## 7. Motion & Voice
- **Single orchestrated motion:** On initial Discover result load, `CoverageStrip` segments resolve left-to-right (`< 600ms`), bypassed under `prefers-reduced-motion: reduce`. No hover lifts, no scroll-triggered fades, no looping animations.
- **Voice:** Active, concrete verbs ("Save job", "Request access", "Add to shortlist"). AI suggestions use a quiet outlined `"Suggested"` tag with an evidence link — never sparkle icons.

## 8. Rejected Defaults (Section 3 Checklist)
- **Rejected:** Left icon sidebar + 4 KPI stat-card grid + `"AI Insights"` sparkle button. **Replaced with:** Job-first workbench bar (`JobSwitcher` + 4 job tabs + Company area menu) and Today's `"Needs you"` + `"Your day"` operational ledger.
- **Rejected:** Percentage match rings (`92% Match`) on candidate cards. **Replaced with:** `CoverageStrip` + plain-language skill breakdown (`"6 of 8 required verified"`).
- **Rejected:** Stage 6 interview/offer pipeline controls. **Removed entirely** until Stage 6.
