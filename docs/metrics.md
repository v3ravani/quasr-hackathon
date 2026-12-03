# Stage 4 Metric Dictionary (`docs/metrics.md`)

Every institutional metric is computed deterministically from real database rows. Small-cell suppression (`MIN_COHORT_SIZE = 5`) hides non-zero counts below 5 in aggregate views and exports.

1. **Placement Rate**
   - **Numerator:** Distinct students in batch with an accepted offer or `student_outcomes.outcome_type = 'placed'`.
   - **Denominator:** `registered_students - opted_out_higher_studies` (students with `outcome_type = 'higher_studies'` or `'opted_out'` are excluded).
   - **UI/Export:** Always displays both numerator and denominator.

2. **Verified Skill Coverage**
   - **Per-Student:** `(verified required skills for target role) / (total required skills)`.
   - **Cohort Value:** Mean across students in scope, alongside `% of students with 0 verified skills`.

3. **Skill-Gap Closure Rate**
   - **Formula:** `(gaps closed in period) / (gaps open at period start)`.

4. **Heatmap Cell Value**
   - **Default:** `% of students in cohort dimension (department/batch) WITHOUT a Verified state for that skill`. Toggleable to Verified % or Claimed-only %.

5. **Fairness Impact Ratio**
   - **Formula:** `group_selection_rate / highest_group_selection_rate` per stage (`eligible`, `shortlisted`, `offered`).
   - **Guard:** Minimum group size = `10` (returns `"insufficient data"` below 10). Ratios `< 0.8` create a `fairness_flags` review prompt (never an automated bias finding).
