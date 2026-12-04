# Design System v2 Migration Log

All three role dashboards (Company, College, Student) now share `AppShell`, `tokens.v2.css`, and `components/v2/*` modelled on `docs/design/reference/company-overview.png` and the Stitch reference HTMLs.

## Migrated Shells & Pages
- **Shared Foundation:** `frontend/styles/tokens.v2.css`, `frontend/tailwind.config.ts`, `frontend/app/layout.tsx` (`Plus Jakarta Sans` + `Inter`), `frontend/components/v2/*`, `frontend/app/dev/design-system/page.tsx`.
- **Company (Stage 5):**
  - Shell: `frontend/components/company/company-shell.tsx` (`AppShell role="company"`)
  - Pages: `/company`, `/company/discover`, `/company/discover/[studentId]`, `/company/shortlists`, `/company/jobs`, `/company/drives`, `/company/colleges`, `/company/team`, `/company/activity`, `/company/settings`.
- **College (Stage 4):**
  - Shell: `frontend/components/college/college-shell.tsx` (`AppShell role="college"`) — upgrades all 13 `/college/*` routes onto the unified v2 sidebar, top bar, `Cmd K` palette, and `#F5F8FE` surface.
  - Overview: `frontend/app/college/page.tsx` (`PageHeader`, `StatCard`, `Heatmap`, `ChevronPipeline`, `DataTable`, `Timeline`, `InsightList`).
- **Student (Stage 3):**
  - Shell: `frontend/components/student/student-shell.tsx` (`AppShell role="student"`) — upgrades all 10 `/student/*` routes onto the unified v2 shell.
  - Overview: `frontend/app/student/page.tsx` (`PageHeader`, `StatCard`, `SkillChip` + `SkillProofLegend`, `ChevronPipeline`, `ProgressRing` target companies, `Timeline`, `InsightList`).

Legacy `DESIGN_SYSTEM_GUIDELINES.md` remains marked `LEGACY (Stages 1-4 UI)`.
