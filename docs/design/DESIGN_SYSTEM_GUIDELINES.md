> **LEGACY (Stages 1–4 UI):** This document governs Stages 1–4 only. All Stage 5+ Company Platform work and future dashboard migrations use the new design language in [DESIGN_BRIEF_V2.md](file:///D:/Hackathon/quasr-hackathon/docs/design/DESIGN_BRIEF_V2.md).

# Design System Guidelines — Frontend Engineering Standard

**Document:** `docs/design/DESIGN_SYSTEM_GUIDELINES.md`  
**Audience:** Frontend Engineers and AI Coding Agents (Stages 3–9)

---

## 1. Mandatory Rules for All Future Stages

1. **Use Shared Tokens & Components:** Never hardcode arbitrary hex colors or ad-hoc card/button markup when a shared component exists in `frontend/components/ui/` or `frontend/components/shared/`.
2. **Light Theme Only:** Do not introduce dark mode toggles, gradient backgrounds, glassmorphism, or decorative animations.
3. **No Fake Data:** When a backend endpoint is not yet implemented or returns empty results, render `<EmptyState />`. Never populate charts or tables with hardcoded mock numbers in production routes.
4. **Auth & Security Boundary:** All protected pages must use `<ProtectedRoute allowedRoles={[...]} />` as a presentation guard while relying on FastAPI HTTP-only cookie + CSRF enforcement on the backend. Never store tokens or user objects in `localStorage` or `sessionStorage`.

---

## 2. Design Tokens (`frontend/styles/globals.css` & `tailwind.config.ts`)

Use the Tailwind semantic classes mapped to CSS custom properties:
- Backgrounds: `bg-background` (`#F8FAFC`), `bg-surface` (`#FFFFFF`), `bg-subtle` (`#F1F5F9`)
- Text: `text-ink` (`#0F172A`), `text-ink-secondary` (`#475569`), `text-muted` (`#64748B`)
- Borders: `border-border` (`#E2E8F0`)
- Accent: `bg-accent`, `hover:bg-accent-hover`, `bg-accent-soft`, `text-accent` (`#2563EB` / `#EFF6FF`)

---

## 3. Reusable Component Inventory

| Component | Path | Responsibility |
|---|---|---|
| `Button` | `components/ui/button.tsx` | Primary, secondary, ghost, and danger actions (`sm`, `default`, `lg`) |
| `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` | `components/ui/card.tsx` | 1px bordered white surface container (`rounded-lg`) |
| `Badge` | `components/ui/badge.tsx` | Semantic status pills (`neutral`, `info`, `success`, `warning`, `danger`) |
| `Input`, `Select` | `components/ui/input.tsx` | Consistent `h-9` form controls with accessible focus rings |
| `DashboardShell` | `components/shared/dashboard-shell.tsx` | Responsive sidebar + topbar + main layout with `Sign Out` |
| `PageHeader` | `components/shared/page-header.tsx` | Consistent breadcrumb, `h1` title, subtitle, and right-aligned actions |
| `MetricSummaryCard` | `components/shared/page-header.tsx` | Clean KPI summary card with `tabular-nums` value and optional helper/delta |
| `LoadingState`, `EmptyState`, `ErrorState`, `SuccessBanner` | `components/shared/status-states.tsx` | Standardized async, empty, error, and success feedback |
| `ProtectedRoute` | `components/shared/protected-route.tsx` | Role-aware client route guard redirecting to `/login` |

---

## 4. Responsive & Accessibility Checklist

Every new page or module in Stages 3–7 must verify:
- Works cleanly at `375px` (mobile), `768px` (tablet), and `1280px+` (desktop) with zero horizontal page overflow.
- All interactive controls have accessible labels (`<label htmlFor>` or `aria-label`) and keyboard focus states.
- Async views handle loading, empty, and error states explicitly via `status-states.tsx`.
- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` pass with zero errors.
