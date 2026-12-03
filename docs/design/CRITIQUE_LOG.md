# Design System v2 Critique Log (`CRITIQUE_LOG.md`)

## Pass 1 — Anti-Generic & Product Truth Review
- **Check:** Does Today avoid a generic 4-card KPI wall and icon sidebar?
  - **Result:** Passed. `/company` uses `WorkbenchShell` (`JobSwitcher` + 4 job tabs + Company area menu) and opens with `"Needs you"` + `"Your day"` + `"Jobs"` ledger.
- **Check:** Are opaque match scores (`92% Match`) and Stage 6 controls (interviews, offers, submit shortlist) absent?
  - **Result:** Passed. `/company/discover` renders `CoverageStrip` + plain-language breakdown (`"X of Y required verified"`) + `"Why shown"` from backend `match_reasons`. No Stage 6 buttons appear.
- **Check:** Are all 6 proof states distinguishable without color?
  - **Result:** Passed. `ProofGlyph` uses solid fill, 45° diagonal hatch, tinted outline, dashed outline, faded+strike, and baseline tick.

## Pass 2 — Responsive, Accessibility & Pruning
- **Responsive check:** Ledger rows stack cleanly at 375px while preserving `CoverageStrip`; `/company/shortlists` Compare Matrix uses horizontal scroll with sticky candidate column.
- **Accessibility check:** All `CoverageStrip` segments are `<button>` elements with full `aria-label` descriptions, keyboard focus rings (`focus-visible:ring-v2-viridian`), and `prefers-reduced-motion: reduce` disables `.v2-strip-resolve`.
- **Removed in final pass:** Removed redundant status summary cards above Discover and Shortlists so the user lands directly on the filter/ledger and compare matrix.

