# UI/UX Design Brief — Agentic Placement Intelligence Platform

**Document:** `docs/design/UI_UX_DESIGN_BRIEF.md`  
**Status:** Approved Baseline  
**Applies To:** Student Dashboard, College / T&P Dashboard, Company Dashboard, Authentication Flows

---

## 1. Reference Image Analysis

Four visual references were analyzed to synthesize a unified enterprise EdTech design language while preserving all constraints in `docs/platform/product-requirements.md` (Section 12) and the dashboard specifications:

1. **Student / Academic Reference (`Scholarly`):**
   - **Adopted:** Light off-white canvas, crisp white cards with 1px neutral borders, left sidebar with grouped navigation + bottom utility items, compact topbar with page title/subtitle and user avatar pill, schedule/activity list with semantic status dots (`In progress`, `Done`, `On hold`), and clean progress indicators.
   - **Restrained/Adapted:** Avoided overly saturated pastel card fills for primary metrics; replaced with white surfaces and subtle semantic accent indicators so status remains clear without visual noise.

2. **College / T&P Reference (`CRUPT`):**
   - **Adopted:** Breadcrumb trail (`Dashboard > Analytics`), time-range segmented filter pills, horizontal progress bars with right-aligned percentages for department/cohort comparisons, donut/ring summary with structured legend, and full-width recent activity data table with action filter chips and compact status badges.
   - **Restrained/Adapted:** Replaced the photo-backed hero banner behind the top KPIs with a clean white/subtle surface to maintain high legibility and enterprise density.

3. **Company / Recruiter Reference (`Talently`):**
   - **Adopted:** Organization context card at the top of the sidebar, restrained primary blue (`#2563EB`) with soft blue active nav highlight (`#EFF6FF`), 3-column metric summary cards with subtle icon containers and concise weekly deltas, 2/3 + 1/3 asymmetric workspace grid (primary chart + structured candidate table on the left; upcoming interview time-slots and source breakdown bars on the right).

4. **Executive / AI Insights Reference (`Nexus AI`):**
   - **Adopted:** Distinct, clearly labeled `"AI"` insight callout card separating AI-generated recommendations from verified factual records, segmented table filters, and semantic status pills (`Completed`, `Active`, `Requires attention`) in structured tables.

---

## 2. Design Direction & Principles

- **Light Theme Only:** Off-white canvas (`#F8FAFC`), pure white content surfaces (`#FFFFFF`), dark slate typography (`#0F172A`), and restrained blue primary accent (`#2563EB`).
- **Information Clarity Over Decoration:** Prefer structured tables, clean lists, and aligned grids over nested cards, heavy drop shadows, glassmorphism, or gradient backgrounds.
- **Truthful Data Presentation:** Never display fabricated statistics, fake activity, or unexplained AI scores. Use explicit `LoadingState`, `EmptyState`, `ErrorState`, and `SuccessBanner` components.
- **Single-Product Cohesion:** All three dashboards share the exact same shell geometry, typography, border radius, and token system while adapting sidebar navigation and workspace sections to their role.

---

## 3. Color Palette & Design Tokens

| Token | CSS Variable | Hex Value | Usage |
|---|---|---|---|
| Canvas Background | `--bg-canvas` | `#F8FAFC` | Page background behind cards and shell |
| Surface | `--bg-surface` | `#FFFFFF` | Cards, sidebar, topbar, form inputs, tables |
| Subtle Surface | `--bg-subtle` | `#F1F5F9` | Table headers, secondary buttons, hover states |
| Text Primary | `--text-primary` | `#0F172A` | Headings, table primary cells, metric values |
| Text Secondary | `--text-secondary` | `#475569` | Body copy, descriptions, nav items |
| Text Muted | `--text-muted` | `#64748B` | Captions, timestamps, section labels |
| Border Default | `--border-default` | `#E2E8F0` | 1px card, table, and divider borders |
| Accent Primary | `--accent-primary` | `#2563EB` | Primary buttons, active links, focus rings |
| Accent Hover | `--accent-hover` | `#1D4ED8` | Primary button hover state |
| Accent Soft | `--accent-soft` | `#EFF6FF` | Active sidebar item fill, info badge background |
| Success | `--status-success` | `#059669` / `#ECFDF5` | Verified skills, healthy status, completed states |
| Warning | `--status-warning` | `#D97706` / `#FFFBEB` | Pending review, expiring skills, attention needed |
| Danger | `--status-danger` | `#DC2626` / `#FEF2F2` | Errors, rejected/ineligible states, destructive actions |

---

## 4. Typography & Spacing

- **Font Family:** `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (system-safe sans-serif stack with zero external font network dependency).
- **Scale:**
  - Page Title (`h1`): `20px` (`text-xl`), `font-semibold`, `tracking-tight`, `#0F172A`.
  - Section / Card Title (`h2`): `15px–16px` (`text-sm` / `text-base`), `font-semibold`, `#0F172A`.
  - Body / Table Cell: `14px` (`text-sm`), `#475569` / `#0F172A`.
  - Meta / Label: `12px` (`text-xs`), `font-medium`, `#64748B`.
  - Metric Value: `24px` (`text-2xl`), `font-semibold`, `tabular-nums`.
- **Spacing & Radii:** 4px/8px grid; `24px` (`p-6`) main content padding; `16px` (`gap-4`) grid gaps; `8px` (`rounded-lg`) card/panel radius; `6px` (`rounded-md`) button/input radius.

---

## 5. Layout & Navigation Structure

- **Application Shell (`DashboardShell`):**
  - **Sidebar (`240px` fixed on `lg+`, slide-over drawer on `<lg`):**
    - Top brand bar (`56px` height) linking to `/`.
    - Role/Workspace context box (`Student Workspace`, `College Tenant`, `Recruiter Workspace`).
    - Grouped navigation items with active pill (`bg-accent-soft text-accent font-medium`).
    - Footer area with quick portal/account context.
  - **Topbar (`56px` height):**
    - Left: Breadcrumb / portal title.
    - Right: Authenticated user name + canonical role badge + `Sign Out` button (or `Sign In` link when unauthenticated).
  - **Main Content:** Max width `1200px` (`max-w-6xl`), centered with consistent `PageHeader` and structured content grid.

---

## 6. Dashboard-Specific Guidelines

- **Student Dashboard (`/student`):** Navigation for Overview, My Profile, Connected Accounts, Skills & Verification, Projects & Certificates, Learning Path, Mock Assessments, Placement Drives, Applications, Privacy & Consent. Emphasize readiness vs. profile completeness separation and skill proof states (`Claimed`, `Verified`, `Expired`).
- **College / T&P Dashboard (`/college`):** Navigation for Overview, Students, Departments & Batches, Staff & Roles, Cohort Analytics, Placement Drives, Industry Intelligence, Reports. Emphasize tabular student directories, claimed vs. verified comparisons, and human-review gates.
- **Company Dashboard (`/company`):** Navigation for Overview, Job Openings, Candidate Discovery, Shortlists, Recruitment, Analytics, Colleges, Team. Emphasize verified-skill filtering, explainable match reasons, and structured recruitment pipelines.

---

## 7. Responsive Design & Accessibility

- **Breakpoints:**
  - Desktop (`>= 1024px / lg`): Persistent `240px` sidebar, multi-column grids (`lg:grid-cols-3`, `lg:grid-cols-12`).
  - Tablet (`768px–1023px / md`): Collapsible mobile drawer, 2-column summary grids (`md:grid-cols-2`).
  - Mobile (`< 768px`): Single-column stacked layout, compact mobile header with accessible menu toggle (`aria-label`, `aria-expanded`), horizontal-scroll wrappers for wide tables.
- **Accessibility:** Semantic landmarks (`<header>`, `<aside>`, `<nav>`, `<main>`), visible `focus-visible` blue rings, `role="status"` on loading states, `role="alert"` on error/denied states, explicit `<label htmlFor>` on all form controls, and minimum WCAG AA contrast on all text/surface pairs.
