# Design System v2 Fidelity Review

Reference: `docs/design/reference/company-overview.png` and Stitch HTML exports (`company_recruiter_placement_dashboard`, `college_tpo_placement_dashboard`, `student_placement_dashboard`).

## Visual Alignment
- **Page Shell:** 260px white left sidebar (`xl`), 72px icon rail (`md`), slide-over drawer (`< md`), organization switcher card, active pale-blue pill (`#E8EFFD`) with solid royal-blue left indicator (`#1D4ED8`), and bottom deep-blue gradient status card.
- **Top Bar:** Rounded `⌘ K` command search pill, role scope filter dropdown, lavender `AI Insights` pill (rendered only where an approval/insights route exists), bell with unread count badge, help icon, and user menu.
- **Surface & Typography:** `#F5F8FE` page background, `#FFFFFF` 16px-radius cards with soft elevation, `Plus Jakarta Sans` + `Inter` with `tabular-nums` on counts, dates, and percentages.

## Intentional Product-Rule Overrides (Section 2)
1. **"92% Match" → "Skill match" ratio:** Replaced opaque percentage with `verified_required_skills / total_required_skills` and a click-to-inspect breakdown popover (`ProgressRing`).
2. **Subjective labels → Rule-based tags:** Tags state explicit rule criteria on hover/focus (e.g. `"All required skills verified"`).
3. **Default initials avatars:** Candidate photos are omitted unless consented and granted; PII remains masked.
4. **Honest KPI history:** Period deltas and sparklines render only when real prior-period data / ≥4 points exist; otherwise `—` and `"Not enough history yet"`.
5. **Real Stage 4/5 pipeline counts:** `ChevronPipeline` displays real counts from Stage 4/5 tables and shows the `offers / discovered` formula.
6. **Stage 6/7 items gated:** Unbuilt Stage 6/7 nav items (`Recruitment Campaigns`, `Assessments & Interviews`, `Interview Pipeline`, `Offers & Selections`, `AI Insights`) remain `enabled: false` in `nav-config.ts`.
