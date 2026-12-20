# ACTION_PLAN_BUDGET_FRONTEND.md

**Target:** Budget Management & Planning System — Frontend Implementation (Mock-First, API-Swappable)  
**Spec Reference:** `budget_spec.md` (v1.6)  
**Audience:** AI Coding Agent (execute 1 phase per turn; check off tasks as completed)

---

## Architecture & Mock-to-API Swap Rules (READ FIRST)

1. **Strict API Adapter Isolation:**
   - UI views/components MUST NEVER import mock data directly or call `fetch`/`axios` inline.
   - All data calls go through a single service facade: `assets/js/budget/services/budgetApi.js` (or `src/services/budgetApi.ts` if TS).
   - Controlled by a single flag: `const USE_MOCK = true;` (or env `BUDGET_USE_MOCK`).
   - Mock implementation lives strictly under `assets/js/budget/mocks/`:
     - `budgetMockData.js` (seed state in memory / `localStorage` for realistic CRUD demos)
     - `budgetMockHandlers.js` (mirrors exact HTTP method, URL path, and response DTO of real APIs)
   - **Swap to Real API:** Set `USE_MOCK = false`, delete `mocks/` folder, and verify endpoint base URLs in `budgetApi.js` — zero view changes required.
2. **Core Domain Rules to Enforce in UI:**
   - Fiscal Year: **Apr–Mar** (Month 1 = Apr, ..., Month 12 = Mar).
   - Horizon: **5 years** (`Y0`–`Y4`). `Y0` & `Y1` = monthly (12 cols); `Y2`–`Y4` = annual total.
   - Review Cycles: `OB` (edits `Y0`–`Y4`, supports roll-over), `MYR` & `FYR` (edits `Y0` only; months `<= locked_until_month` locked to `Actual`).
   - Categories: 2-char main type (`10`, `20`, `30`...), unlimited sub-category tree, **Leaf Node input only** with live Auto-Rollup to parents, `N:1` GL mapping (Accounting only).
   - Shared Categories: `DEPT`, `SHARED_DEF`, `SHARED_POOL` (open to all depts; tracks consumer Cost Center).
   - Currency: **THB only** (PR/PO FX displayed with THB converted amount).
   - Control: **Warning Mode (Soft Control)** against **YTD** cumulative budget. No mid-year transfer/supplement.
   - Approval Form: **`IEBGP_`** tables using 5-field composite key (`nno`, `vorgno`, `cyear`, `cyear2`, `runno`) via `@amec/webasset` Documents Form.
   - Reports: Default = `Approved` only; Accounting & Management have **`Include In Review`** toggle showing `IEBGP_*` `IN_REVIEW` items tagged `[Pending Approval]` (never `DRAFT`/`REJECTED`).
3. **Agent Execution Rules:**
   - Inspect existing repo conventions (`AGENTS.md`, `rspack.config.js`, existing views/controllers) before creating files.
   - Complete 1 phase at a time, run build verification (`npm run build` / asset bundle check), and update checkboxes below.

---

## Phase 0: Foundation, Routing, Role Switcher & Mock-Swappable API Layer

**Goal:** Establish directory layout, routes, shared utilities, mock store, and the single `budgetApi` adapter contract.

- [x] Inspect existing project layout (CI3 controllers/views, `rspack.config.js`, Tailwind/DaisyUI, `@amec/webasset` usage) and align folder paths.
- [x] Register frontend/controller routes for all 13 `/budget/*` views and sidebar navigation grouped into 5 sections (Overview, Master Setup, Planning, Tracking, Reports).
- [x] Create shared utilities (`assets/js/budget/utils/`):
  - `fiscalCalendar.js` — Apr–Mar month labels (`M1=Apr..M12=Mar`), YTD range helper, cross-FY payment month offset calculator.
  - `formatters.js` — THB currency formatting, variance %, status badges (`DRAFT`, `IN_REVIEW`, `APPROVED`, `REJECTED`, `PENDING`).
  - `roleGuard.js` — Role visibility helpers (`DEPT`, `DIVISION`, `ACCOUNTING`, `MANAGEMENT`, `ADMIN`) + **Mock Role Switcher** widget in header (only visible when `USE_MOCK = true`) so user can preview all 5 roles live.
- [x] Create `assets/js/budget/services/budgetApi.js` with typed JSDoc/DTO contracts and `USE_MOCK` switch for all endpoints:
  - `getDashboard`, `getCategories`, `saveCategory`, `getGlMappings`, `saveGlMapping`
  - `getCycles`, `saveCycle`, `triggerRollover`
  - `getPlans`, `getPlanDetail`, `savePlanDraft`, `exportPlanExcel`, `importPlanExcel`
  - `createApprovalForm` (`IEBGP_`), `getApprovalForm`, `submitApprovalAction`
  - `getSharedPools`, `getSharedPoolConsumers`, `getTransactions`
  - `getReportActualVsBudget`, `getReportVariance`, `getReportFiveYear`, `getReportCashFlow`
- [x] Create `assets/js/budget/mocks/budgetMockData.js` & `budgetMockHandlers.js` with rich realistic seed data (3 Divisions, 6 Depts, 10 Cost Centers, 2-char main types `10`/`20`/`30`, 3–4 level category trees, Shared Pools, FY2026 `OB`/`MYR`/`FYR` snapshots, `IN_REVIEW` `IEBGP_` forms, PR/PO transactions with YTD warning).
- [x] Verify build passes and `/budget` renders shell layout with role switcher.

---

## Phase 1: Budget Dashboard (`/budget`)

**Goal:** Deliver executive/department overview with live mock KPIs and charts.

- [x] Build KPI summary row: Total Budget (YTD & Annual), Commitment, Actual, Available (`Budget - Commitment - Actual`), % Utilization.
- [x] Build Monthly Budget vs. Commitment vs. Actual chart (ApexCharts) ordered Apr–Mar.
- [x] Build **YTD Over-Budget Warning** card listing categories where `(Commitment + Actual) > YTD Budget`.
- [x] Build **Active Cycle Banner** showing currently open cycle (`OB` / `MYR` / `FYR`) with quick CTA to `/budget/plans`.
- [x] Verify role-based scoping via Mock Role Switcher (`DEPT` sees own dept; `DIVISION` sees division; `ACCOUNTING`/`MANAGEMENT` sees company-wide).

---

## Phase 2: Master Data — Category Tree Manager (`/budget/categories`)

**Goal:** Manage 2-char main types and unlimited-depth sub-category trees with scope/leaf indicators.

- [x] Build recursive Tree View component (expand/collapse all, search/filter by name, code, or scope).
- [x] Display badges: 2-char Main Type (`10`, `20`, `30`), `Leaf` indicator (auto-computed when node has no active children), Scope (`DEPT`, `SHARED_DEF`, `SHARED_POOL`), and mapped GL code (read-only badge).
- [x] Implement Add/Edit/Deactivate modal:
  - `DEPT` role: create/edit/deactivate sub-categories under own department only.
  - `ACCOUNTING` role: manage 2-char Main Types, `SHARED_DEF`, and `SHARED_POOL` (with Pool Owner selector).
- [x] Enforce guardrails: warn/prevent converting a Leaf node with existing budget lines into a parent node without confirmation.
- [x] Persist changes to mock store via `budgetApi.saveCategory()`.

---

## Phase 3: Master Data — GL Account Mapping (`/budget/gl-mapping`)

**Goal:** Accounting-only interface to map Leaf categories to GL accounts (`N:1`).

- [x] Restrict route/actions to `ACCOUNTING` (and `ADMIN`) role.
- [x] Build DataTable of all Leaf Categories with filters: Division/Dept, Main Type (`10`/`20`/`30`), Mapping Status (`Unmapped` / `Mapped` / `All`).
- [x] Implement inline searchable GL Account selector (`Select2`) supporting `N:1` mapping.
- [x] Implement **Bulk Assign GL** for multi-selected Leaf rows.
- [x] Wire save actions through `budgetApi.saveGlMapping()`.

---

## Phase 4: Master Data — Budget Cycle & Annual Roll-over (`/budget/cycles`)

**Goal:** Accounting/Admin control over Fiscal Years, `OB`/`MYR`/`FYR` windows, Actual lock month, and OB Roll-over.

- [x] Build Cycle Table listing Fiscal Years (`Apr–Mar`) and cycles (`OB`, `MYR`, `FYR`) with status (`OPEN` / `CLOSED`) and `locked_until_month`.
- [x] Implement Open/Close cycle modal with `locked_until_month` picker (required for `MYR` & `FYR`).
- [x] Implement **Trigger OB Annual Roll-over** action with preview confirmation modal illustrating:
  - `Y1 (prev OB) → Y0 (monthly)`
  - `Y2 (prev OB) → Y1 (Reference Total only, monthly blank)`
  - `Y3 → Y2`, `Y4 → Y3`, `Y4 = 0`
- [x] Wire via `budgetApi.saveCycle()` and `budgetApi.triggerRollover()`.

---

## Phase 5: Budget Plan List (`/budget/plans`)

**Goal:** Central hub for viewing, filtering, creating, and inspecting plans and snapshots.

- [x] Build filter bar: Fiscal Year, Cycle (`OB` / `MYR` / `FYR`), Division/Dept/Cost Center (scoped by role), Status (`Draft` / `In Review` / `Approved` / `Rejected`).
- [x] Build Plan List DataTable displaying Plan ID, Cycle, Cost Center, Total `Y0` Budget, `IEBGP_` Form Ref (`nno/vorgno/cyear/cyear2/runno`), Status badge, Last Updated.
- [x] Add action buttons: **Edit Draft** (`/budget/plans/:id/edit`), **View Approval Form** (`/budget/forms/:nno/:vorgno/:cyear/:cyear2/:runno`), **View Approved Snapshot** (read-only).
- [x] Add **Create New Plan** button (enabled when an open cycle exists for user's Cost Center).

---

## Phase 6: 5-Year Budget & Payment Plan Workspace (`/budget/plans/:id/edit`)

**Goal:** Core interactive spreadsheet-like workspace for entering 5-year budgets, Payment Plans, and Excel import/export. *(Excludes Create/Submit Form logic — isolated in Phase 7.)*

- [x] Build sticky header bar: Plan metadata (FY, Cycle, Cost Center, Status), total `Y0`–`Y4` summary pills, **Export Excel**, **Import Excel**, **Save Draft**, and placeholder **Submit for Approval** hook (connected in Phase 7).
- [x] Build 3-tab Horizon switcher:
  - **Tab 1: `Y0` (Monthly: Apr–Mar + Row Total)**
  - **Tab 2: `Y1` (Monthly: Apr–Mar + Row Total + `Ref Total from Y2` column + `Diff` indicator)** — disabled/read-only in `MYR` & `FYR`.
  - **Tab 3: `Y2 – Y4` (Annual Totals: 3 cols)** — disabled/read-only in `MYR` & `FYR`.
- [x] Build Tree Grid:
  - Editable inputs **only on Leaf Nodes**; parent categories and 2-char Main Types auto-calculate live roll-up totals.
  - In `MYR`/`FYR`: cells where `month <= locked_until_month` render as locked grey **Actual** values (non-editable).
- [x] Build **Payment Plan Panel / Expandable Sub-row** (for `Y0` & `Y1` Leaf rows):
  - Payment Offset / Credit Term selector (`+0`, `+1`, `+2`, `+3` months) auto-calculating cash outflow months (including spillover into next FY `Apr–Jun`).
  - Toggle/cell editor for **Manual Override** (marks `is_manual_override = true` with visual indicator) + Reset to Auto button.
- [x] Build **Excel Template Export & Import** modal:
  - Client-side validation report before applying imported rows (reject non-leaf edits, reject locked Actual months, flag negative/non-numeric values).
- [x] Wire `Save Draft` via `budgetApi.savePlanDraft()`.

---

## Phase 7: Create & Submit Budget Approval Form — `IEBGP_` (`@amec/webasset`) [ISOLATED PHASE]

**Goal:** Dedicated phase to isolate approval form creation, `IEBGP_` payload mapping, and `@amec/webasset` Documents Form integration.

- [x] Create dedicated module `assets/js/budget/forms/iebgpFormBuilder.js`:
  - Transform workspace plan state into normalized `IEBGP_` submission payload:
    - `IEBGP_FORM` header (`fiscal_year`, `cycle_type`, `cost_center_id`, totals)
    - `IEBGP_FORM_DETAIL` rows (Leaf categories, `Y0`–`Y4`, monthly/annual `budget_amount_thb`, `payment_offset_months`)
    - `IEBGP_PAYMENT_PLAN` rows (`payment_fiscal_year`, `payment_fiscal_month`, `payment_amount_thb`, `is_manual_override`)
- [x] Build **Pre-Submit Review Modal** triggered from `/budget/plans/:id/edit`:
  - Show validation checklist (all required fields valid, GL unmapped warning if any, `Y1` vs. Reference Total summary, Payment Plan total reconciliation).
  - Show summary diff vs. previous approved cycle (e.g., `MYR` vs. `OB`, `FYR` vs. `MYR`).
  - Input for remarks/attachments required by Documents Form.
- [x] Create `@amec/webasset` adapter (`assets/js/budget/services/webassetFormAdapter.js`):
  - Wrap `createForm` call from `@amec/webasset` so mock mode generates a realistic 5-field composite key (`{ nno, vorgno, cyear, cyear2, runno }`) and saves to mock `IEBGP_*` tables via `budgetApi.createApprovalForm()`.
  - Leave clear `TODO(API)` markers where real `@amec/webasset` `createForm` callback passes the 5 keys to the backend `POST /api/budget/forms/iebgp`.
- [x] On submit success: lock draft editing, update status to `IN_REVIEW`, and redirect to `/budget/forms/:nno/:vorgno/:cyear/:cyear2/:runno`.

---

## Phase 8: Budget Approval Form View (`/budget/forms/:nno/:vorgno/:cyear/:cyear2/:runno`) — *[SKIPPED / MOVED TO `form` PROJECT]*

**Goal:** Render submitted `IEBGP_` form for approvers and handle approval lifecycle. *(Deferred: Approval form UI will be implemented in the separate `form` project.)*

- [~] Parse 5-field composite key (`nno`, `vorgno`, `cyear`, `cyear2`, `runno`) from route params and fetch via `budgetApi.getApprovalForm()`.
- [~] Render read-only **Form Header** (5-field doc ref, Cost Center, FY, Cycle, Requester, Status badge) and **5-Year & Payment Plan Summary** (collapsible Tree Grid + Cash Flow preview).
- [~] Embed **Approval Action Bar** (Approve / Reject with reason / Return to Draft) structured to plug into `@amec/webasset` Documents Form controls + Approval History timeline.
- [~] In mock mode: clicking **Final Approve** simulates publishing `IEBGP_*` data into Active `BUDGET_PLAN` / `BUDGET_LINE` / `BUDGET_PAYMENT_PLAN` + Snapshot so Reports immediately reflect the approved numbers.

---

## Phase 9: Shared Pool Monitor & Budget Ledger (`/budget/shared-pools`, `/budget/transactions`)

**Goal:** Track company-wide Shared Pool balances, Consumer usage, and PR/PO transactions.

- [x] Build `/budget/shared-pools`:
  - Summary cards/table per Shared Pool (Pool Owner, Total Budget, Commitment, Actual, Remaining, % Used).
  - Expandable/Modal **Consumer Breakdown** table showing usage grouped by Consumer Division / Department / Cost Center.
- [x] Build `/budget/transactions` (Budget Ledger):
  - DataTable of PR / PO / GR / INV transactions linked to budget lines.
  - Columns: Doc Type & No., Date, Category, Owner Cost Center, **Consumer Cost Center** (highlighted for Shared Pool), Original Currency & Amount, **THB Amount**, Tx Type (`COMMITMENT` / `ACTUAL`), and **YTD Warning Badge** if transaction exceeded YTD budget.
  - Filters: FY, Fiscal Month, Category, Cost Center, Shared Pool Only, Warning Only.

---

## Phase 10: Reports & Analytics Suite (`/budget/reports/*`)

**Goal:** Deliver all 4 analytical report pages with Export Excel and the `Include In Review` preview toggle.

- [x] Create reusable **Report Filter Bar** component (`assets/js/budget/components/reportFilterBar.js`):
  - Filters: Fiscal Year, Division / Dept / Cost Center (role-scoped), Main Type 2-char, GL Account.
  - **`Include In Review` Toggle** (rendered ONLY for `ACCOUNTING` & `MANAGEMENT` roles): defaults `false` (`Approved Only`); when `true`, overlays `IEBGP_*` `IN_REVIEW` rows with `[Pending Approval]` badge (excludes `DRAFT` & `REJECTED`).
  - **Export Excel** button on every report.
- [x] Build `/budget/reports/actual-vs-budget` — Monthly / YTD / Annual view switcher + Chart + Drill-down table (Budget, Commitment, Actual, Available, % Used).
- [x] Build `/budget/reports/variance` — Side-by-side Snapshot comparison (`OB` vs. `MYR` vs. `FYR` vs. `Actual`) with THB diff & % diff color coding.
- [x] Build `/budget/reports/five-year` — 5-Year (`Y0`–`Y4`) trend chart (ApexCharts) + summary table grouped by Division / Dept / 2-char Main Type.
- [x] Build `/budget/reports/cash-flow` — Monthly Cash Outflow Forecast (Apr–Mar + spillover months from prior FY) grouped by Payment Month, Dept, and GL Account (Accounting & Management focus).

---

## Appendix: Real API Swap Checklist (When Backend Endpoints Are Ready)

| Adapter Method (`budgetApi.js`) | Planned Endpoint | Mock File to Remove |
| :--- | :--- | :--- |
| `getDashboard(params)` | `GET /api/budget/dashboard` | `mocks/budgetMockHandlers.js` |
| `getCategories(params)` / `saveCategory(dto)` | `GET/POST/PUT /api/budget/categories` | `mocks/budgetMockHandlers.js` |
| `getGlMappings(params)` / `saveGlMapping(dto)` | `GET/PUT /api/budget/gl-mapping` | `mocks/budgetMockHandlers.js` |
| `getCycles()` / `saveCycle(dto)` / `triggerRollover(fy)` | `GET/POST /api/budget/cycles`, `POST /api/budget/cycles/:fy/rollover` | `mocks/budgetMockHandlers.js` |
| `getPlans(params)` / `getPlanDetail(id)` / `savePlanDraft(id, dto)` | `GET/POST/PUT /api/budget/plans` | `mocks/budgetMockHandlers.js` |
| `createApprovalForm(iebgpPayload)` | `POST /api/budget/forms/iebgp` (+ `@amec/webasset` `createForm`) | `mocks/budgetMockHandlers.js` |
| `getApprovalForm(keys)` / `submitApprovalAction(keys, dto)` | `GET/POST /api/budget/forms/iebgp/:nno/:vorgno/:cyear/:cyear2/:runno` | `mocks/budgetMockHandlers.js` |
| `getSharedPools(params)` / `getTransactions(params)` | `GET /api/budget/shared-pools`, `GET /api/budget/transactions` | `mocks/budgetMockHandlers.js` |
| `getReport*(params)` | `GET /api/budget/reports/{actual-vs-budget,variance,five-year,cash-flow}` | `mocks/budgetMockHandlers.js` |

**Final Cutover Steps:**
1. Set `USE_MOCK = false` in `assets/js/budget/services/budgetApi.js`.
2. Connect real `@amec/webasset` `createForm` callback in `assets/js/budget/services/webassetFormAdapter.js`.
3. Delete `assets/js/budget/mocks/` folder and remove the mock Role Switcher widget.
4. Run `npm run build` and verify end-to-end against staging API.
