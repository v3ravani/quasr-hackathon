# Design System v2 Migration Plan (`MIGRATION_V2.md`)

Company Platform (Stage 5) is built directly on **Design System v2** (`tokens.v2.css` + `frontend/components/v2/`). Student and College dashboards remain on Legacy v1 tokens until a dedicated migration pass:

1. **Student Dashboard (`/student/*`)**: Migrate `StudentShell` to v2 `Chalk`/`Sheet`/`Viridian` tokens, replace generic skill count cards with `CoverageStrip` against target company roles, and adopt `Newsreader` for resume/project summaries.
2. **College Dashboard (`/college/*`)**: Migrate `CollegeShell` to v2 workbench layout, unify Cohort Skill Heatmap cells with `ProofGlyph` textures, and replace `"AI Insights"` sparkle styling with `"Suggested"` outlined tags.
3. **Shared Auth (`/login`, `/register`)**: Align surface/button tokens with `--v2-chalk`, `--v2-sheet`, and `--v2-viridian` once all three portals migrate.
