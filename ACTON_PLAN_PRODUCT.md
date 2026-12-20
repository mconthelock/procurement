# Action Plan: Product Categorization, Dynamic Attributes & Quotation-Controlled Pricing

> **Requirement Source:** `design/PRODUCT_CATEGORIZATION_REPORT.md`
> **Target Stack:** Backend = NestJS (TypeScript + TypeORM + MySQL 8.0 in local dev / Oracle 19c in AMEC prod) | Frontend = CodeIgniter 3 (Blade + Tailwind CSS v4 + DaisyUI v5 + Rspack ESM + `@amec/webasset`)
> **Reference Implementation:** `ItemMaster` (`application/views/ItemMaster/`, `assets/script/item-master/`, `assets/script/service/item-master.js`)

## Agent Execution Rules
- Read `AGENTS.md` and `.agents/AI_GUIDE.md` (if present) before editing any frontend file.
- Inspect existing files (`Products`, `Categories`, `service/*`) before creating new ones to avoid duplication.
- Update this checklist by marking `[x]` immediately after completing and verifying each task.
- Keep PHP controllers/views strictly for routing, session/auth, breadcrumbs, and Blade rendering — **never** add PHP data APIs.
- All frontend data operations must call NestJS (`process.env.APP_API`) via `@amec/webasset/api/fetch-utils`.
- Never allow direct arbitrary price editing on `PRODUCTS`; all active prices must flow through approved `QUOTATIONS`.
- Run `npm run build` (frontend) and `npm run build` / `npm run test` (backend) before marking a phase complete.

---

## Phase 1: Database Schema & Seed Data (TypeORM + MySQL 8.0)
- [x] **1.1** Create TypeORM migration script for all 7 tables from `design/PRODUCT_CATEGORIZATION_REPORT.md` Section 10:
  - `CATEGORIES` (Adjacency List tree via `PARENT_ID`, `IDX_CATEGORIES_PARENT`)
  - `CATEGORY_ATTRIBUTES` (`DATA_TYPE` in `text|number|option`, `IS_REQUIRED`, `OPTION_SOURCE` in `none|fixed|function`, `FIXED_OPTIONS` JSON check, `FUNCTION_NAME`, unique `(CATEGORY_ID, NAME)`)
  - `PRODUCTS` (Core columns: `SKU` unique, `NAME`, `DESCRIPTION`, `UNIT_CODE`, `PRODUCT_TYPE` in `GOODS|SERVICE|RENTAL`, `STATUS` in `ACTIVE|INACTIVE|DISCONTINUED`, `CATEGORY_ID`, `DEFAULT_VENDOR_CODE`, optional cache `LAST_PURCHASE_PRICE`/`CURRENCY`/`DATE`, `EXTRA_ATTRIBUTES` JSON check, `DELETED_AT` soft delete, indexes)
  - `QUOTATIONS` (`QUOTATION_NO`, `VENDOR_CODE`, `VENDOR_NAME`, `QUOTATION_DATE`, `VALID_FROM`, `VALID_TO`, `STATUS` in `DRAFT|PENDING|APPROVED|REJECTED|EXPIRED`, `APPROVED_BY`, `APPROVED_AT`, `DOCUMENT_URL`, `REMARKS`, unique `(QUOTATION_NO, VENDOR_CODE)`)
  - `QUOTATION_ITEMS` (`QUOTATION_ID`, `PRODUCT_ID`, `UNIT_CODE`, `UNIT_PRICE NUMBER(14,4)`, `CURRENCY_CODE`, `MIN_QUANTITY`, `LEAD_TIME_DAYS`, `REMARKS`)
  - `PRODUCT_PRICES` (`PRODUCT_ID`, `VENDOR_CODE`, `QUOTATION_ITEM_ID`, `UNIT_CODE`, `UNIT_PRICE`, `CURRENCY_CODE`, `MIN_QUANTITY`, `VALID_FROM`, `VALID_TO`, `IS_ACTIVE`, `IS_PREFERRED_VENDOR`, composite lookup index)
  - `PRODUCT_PRICE_HISTORY` (`PRODUCT_PRICE_ID`, `PRODUCT_ID`, `VENDOR_CODE`, `QUOTATION_ID`, `OLD_PRICE`, `NEW_PRICE`, `CURRENCY_CODE`, `CHANGE_REASON`, `EFFECTIVE_DATE`, `CHANGED_BY`, `CHANGED_AT`)
- [x] **1.2** Create idempotent TypeORM seed migration for the 11 root categories and initial sub-categories (Section 5) plus default `CATEGORY_ATTRIBUTES` definitions (Section 8).
- [x] **1.3** Verify TypeORM migration execution and constraints (JSON validation, FK cascades/set-null, unique keys, check constraints) against local MySQL 8.0 (`pursys`) dev instance.

---

## Phase 2: Backend (NestJS) — Categories & Dynamic Attributes Module
- [x] **2.1** Create `Category` and `CategoryAttribute` TypeORM/Oracle entities matching `CATEGORIES` and `CATEGORY_ATTRIBUTES`.
- [x] **2.2** Create DTOs with `class-validator`: `CreateCategoryDto`, `UpdateCategoryDto`, `CreateCategoryAttributeDto`, `UpdateCategoryAttributeDto`.
- [x] **2.3** Implement `CategoriesService`:
  - CRUD operations for categories.
  - Adjacency List tree builder (`getTree()`) and descendant ID resolver (`getDescendantIds(categoryId)`) for subtree product filtering.
  - Circular-reference guard on `PARENT_ID` updates (reject setting parent to self or any descendant).
  - Delete protection or explicit warning when products/child categories reference the node.
- [x] **2.4** Implement `CategoryAttributesService`:
  - CRUD per `categoryId` with unique `(CATEGORY_ID, NAME)` validation.
  - Inherited attributes resolver (merge ancestor category attributes down to selected leaf category, child overrides parent by `NAME`).
  - Dynamic option resolver for `OPTION_SOURCE`:
    - `none` -> no options
    - `fixed` -> parse `FIXED_OPTIONS` JSON array
    - `function` -> whitelist registry mapping `FUNCTION_NAME` to internal service/master-data lookups (never `eval`).
- [x] **2.5** Expose REST endpoints in `CategoriesController` & `CategoryAttributesController` (`/categories`, `/categories/tree`, `/categories/:id/attributes`, `/categories/:id/attributes/resolved`).
- [x] **2.6** Add unit tests for tree building, cycle prevention, attribute inheritance, and option resolution.

---

## Phase 3: Backend (NestJS) — Product Master Module
- [x] **3.1** Create `Product` entity matching `PRODUCTS` (including `EXTRA_ATTRIBUTES` JSON serialization/deserialization and soft-delete `DELETED_AT`).
- [x] **3.2** Create DTOs (`CreateProductDto`, `UpdateProductDto`, `ProductQueryDto`) validating `UNIT_CODE`, `PRODUCT_TYPE`, `STATUS`, `CATEGORY_ID`, `DEFAULT_VENDOR_CODE`, and `EXTRA_ATTRIBUTES`.
- [x] **3.3** Implement `ExtraAttributesValidatorService`:
  - Validate incoming `EXTRA_ATTRIBUTES` against resolved `CATEGORY_ATTRIBUTES` for the product's `CATEGORY_ID` (required checks, `text`/`number`/`option` type checks, fixed option membership).
  - Preserve existing `EXTRA_ATTRIBUTES.legacy_tracking` object on updates so accounting cost-center traceability is never lost.
- [x] **3.4** Implement `ProductsService`:
  - CRUD + soft delete (`DELETED_AT = CURRENT_TIMESTAMP`) and status transitions (`ACTIVE` / `INACTIVE` / `DISCONTINUED`).
  - Server-side paginated search/filter endpoint (DataTables-compatible) supporting: keyword (`SKU`, `NAME`), `CATEGORY_ID` (including descendants), `PRODUCT_TYPE`, `STATUS`, `DEFAULT_VENDOR_CODE`, and optional `legacy_tracking` filter.
  - Summary KPI aggregation endpoint (counts by `PRODUCT_TYPE` and `STATUS`).
  - Block direct writes to `LAST_PURCHASE_PRICE`/`CURRENCY`/`DATE` from standard product update DTOs (system-managed cache only).
- [x] **3.5** Expose REST endpoints in `ProductsController` (`/products/server-side`, `/products/summary`, `/products`, `/products/:id`, `/products/:id/status`).
- [x] **3.6** Add unit tests for `ExtraAttributesValidatorService`, soft delete, and `legacy_tracking` preservation.

---

## Phase 4: Backend (NestJS) — Quotation-Controlled Pricing & Audit Trail Module
- [x] **4.1** Create entities for `Quotation`, `QuotationItem`, `ProductPrice`, and `ProductPriceHistory`.
- [x] **4.2** Create DTOs (`CreateQuotationDto`, `UpdateQuotationDto`, `QuotationItemDto`, `ApproveQuotationDto`, `RejectQuotationDto`, `ResolvePriceDto`, `QuotationQueryDto`) enforcing `VALID_FROM <= VALID_TO`, positive `UNIT_PRICE` (up to 4 decimals), and `MIN_QUANTITY >= 1`.
- [x] **4.3** Implement `QuotationsService`:
  - Create/update/delete quotations only while `STATUS = 'DRAFT'` (enforce unique `(QUOTATION_NO, VENDOR_CODE)`).
  - Status workflow transitions: `DRAFT -> PENDING` (`submit`), `PENDING -> APPROVED` (`approve`), `PENDING -> REJECTED` (`reject`).
  - Scheduled job or on-read guard to mark past-due `APPROVED` quotations (`VALID_TO < TRUNC(SYSDATE)`) as `EXPIRED` and deactivate expired `PRODUCT_PRICES`.
- [x] **4.4** Implement transactional `PricingSyncService` triggered on Quotation `APPROVED`:
  - Wrap all writes in a single Oracle DB transaction (`QueryRunner`).
  - For each `QUOTATION_ITEM`:
    - Locate existing active `PRODUCT_PRICES` for same `(PRODUCT_ID, VENDOR_CODE, MIN_QUANTITY)` with overlapping validity.
    - Capture `OLD_PRICE`, deactivate superseded record (`IS_ACTIVE = 0`), and insert new active `PRODUCT_PRICES` linked to `QUOTATION_ITEM_ID`.
    - Insert immutable audit snapshot into `PRODUCT_PRICE_HISTORY` (`PRODUCT_PRICE_ID`, `PRODUCT_ID`, `VENDOR_CODE`, `QUOTATION_ID`, `OLD_PRICE`, `NEW_PRICE`, `CURRENCY_CODE`, `CHANGE_REASON`, `EFFECTIVE_DATE`, `CHANGED_BY`).
    - Sync `PRODUCTS.LAST_PURCHASE_PRICE`, `LAST_PURCHASE_CURRENCY`, and `LAST_PURCHASE_DATE` cache if applicable.
- [x] **4.5** Implement `ProductPricesService`:
  - List active/all prices per product (`GET /products/:id/prices`) and audit log (`GET /products/:id/price-history`).
  - Toggle `IS_PREFERRED_VENDOR` (transactionally ensure at most one preferred vendor per product and optionally sync `PRODUCTS.DEFAULT_VENDOR_CODE`).
  - **PR/PO Price Resolution API** (`POST /product-prices/resolve`): given `{ productId, vendorCode?, quantity, asOfDate? }`, return the active price where `IS_ACTIVE = 1`, `asOfDate BETWEEN VALID_FROM AND VALID_TO`, and highest qualifying `MIN_QUANTITY <= quantity` (prefer `IS_PREFERRED_VENDOR = 1`, then lowest `UNIT_PRICE` when `vendorCode` is omitted).
- [x] **4.6** Expose REST endpoints in `QuotationsController` and `ProductPricesController`, then run `npm run build` and `npm run test` on NestJS backend.

---

## Phase 5: Frontend — Services & CodeIgniter 3 Routing
- [x] **5.1** Refactor `assets/script/service/categories.js` to call `${process.env.APP_API}` via `fetchUtils` from `@amec/webasset/api/fetch-utils` (remove `MOCK_API` `fetch` calls).
- [x] **5.2** Refactor `assets/script/service/products.js` to call `${process.env.APP_API}` via `fetchUtils` (CRUD, server-side list, KPI summary, prices, price history).
- [x] **5.3** Create `assets/script/service/quotations.js` and `assets/script/service/product-prices.js` using `fetchUtils` and export them from `assets/script/service/index.js`.
- [x] **5.4** Update `application/controllers/Categories.php` and `application/controllers/Products.php` (index & detail routes with breadcrumbs, following `ItemMaster.php`).
- [x] **5.5** Create `application/controllers/Quotations.php` (`index`, `detail($id = '')`) strictly for routing and Blade view rendering.

---

## Phase 6: Frontend — Categories & Dynamic Attributes UI
- [x] **6.1** Refactor `application/views/Categories/` into modular Blade partials per `AGENTS.md` (no `partials/` subfolder, Tailwind v4 + DaisyUI v5, no inline `<style>`, no tiny text):
  - `index.blade.php` + `index/{header,tree,table,modal-category}.blade.php`
  - `detail.blade.php` + `detail/{header,info,attributes-table,modal-attribute}.blade.php`
- [x] **6.2** Refactor `assets/script/categories/` following `assets/script/item-master/` pattern:
  - `_entry.js`, `index.js`, `detail.js`, `data.js`, `shared.js`, `tree.js`, `attributes-table.js`, `modal-category.js`, `modal-attribute.js`.
- [x] **6.3** Implement Category Tree UI + create/edit/delete category modal with Select2 parent selector (`setSelect2`, `dropdownParent` inside `<dialog>`).
- [x] **6.4** Implement Category Attributes CRUD table (`@amec/webasset/dataTable`) supporting `DATA_TYPE` (`text`, `number`, `option`), `IS_REQUIRED`, `OPTION_SOURCE` (`none`, `fixed`, `function`), dynamic `FIXED_OPTIONS` JSON editor, `FUNCTION_NAME` selector, and inherited parent attributes indicator.

---

## Phase 7: Frontend — Product Master Catalog & Detail UI
- [x] **7.1** Refactor `application/views/Products/` into modular Blade partials per `AGENTS.md`:
  - `index.blade.php` + `index/{header,kpi,filters,table,modal-product}.blade.php`
  - `detail.blade.php` + `detail/{header,summary,tab-specs,tab-prices,tab-history,tab-legacy}.blade.php`
- [x] **7.2** Refactor `assets/script/products/` following `assets/script/item-master/` pattern:
  - `_entry.js`, `index.js`, `detail.js`, `data.js`, `shared.js`, `table.js`, `dynamic-specs.js`, `pricing-tab.js`, `modal-product.js`.
- [x] **7.3** Build Product Catalog List (`index.js` + `table.js`):
  - KPI cards: Total Active, Goods, Services, Rentals, Discontinued.
  - Filters: Category tree Select2, `PRODUCT_TYPE`, `STATUS`, `DEFAULT_VENDOR_CODE` Select2, keyword search.
  - Server-side DataTable (`createTable`) displaying SKU, Name, Category path, UOM, Type badge, Status badge, Default Vendor, Last Purchase Price (read-only), and Actions.
  - Excel export using `@amec/webasset/excel`.
- [x] **7.4** Build Product Create/Edit & Detail (`detail.js` + `dynamic-specs.js` + `pricing-tab.js`):
  - Core fields form with validation (`requiredForm`, `formRemoveError`); keep `LAST_PURCHASE_*` strictly read-only.
  - Dynamic Specs Renderer: on `CATEGORY_ID` change, fetch resolved `CATEGORY_ATTRIBUTES` and render `text`, `number`, or Select2 (`fixed` / `function` options) inputs with required markers; serialize cleanly into `EXTRA_ATTRIBUTES`.
  - Read-only `Legacy Tracking` tab displaying preserved `expense_type`, `category_type`, `catalog_id`, `account_code`.
  - `Active Vendor Prices` tab (`PRODUCT_PRICES` DataTable with Preferred Vendor toggle + link to source Quotation) and `Price History` tab (`PRODUCT_PRICE_HISTORY` audit table).

---

## Phase 8: Frontend — Quotation & Approval Workflow UI
- [x] **8.1** Create modular Blade views under `application/views/Quotations/`:
  - `index.blade.php` + `index/{header,filters,table}.blade.php`
  - `detail.blade.php` + `detail/{header,form-header,items-table,approval-bar}.blade.php`
- [x] **8.2** Create `assets/script/quotations/` modules:
  - `_entry.js`, `index.js`, `detail.js`, `data.js`, `shared.js`, `table.js`, `items-grid.js`, `approval.js`.
- [x] **8.3** Build Quotation List page:
  - Filters by Vendor (Select2), Status (`DRAFT`, `PENDING`, `APPROVED`, `REJECTED`, `EXPIRED`), Valid Date range (`@amec/webasset/flatpickr`).
  - DataTable with status badges, validity countdown/expired highlight, and link to detail.
- [x] **8.4** Build Quotation Detail & Approval page:
  - Header form: `QUOTATION_NO`, Vendor Select2, `QUOTATION_DATE`, `VALID_FROM`, `VALID_TO` (`setDatePicker`), PDF document upload/preview (`@amec/webasset/fancybox`), remarks.
  - Dynamic `QUOTATION_ITEMS` grid: add/remove product rows (Product Select2, UOM, 4-decimal Unit Price, Currency Select2, `MIN_QUANTITY` tier, `LEAD_TIME_DAYS`), lock editing when `STATUS !== 'DRAFT'`.
  - Workflow actions (`showConfirm`, `showMessage`): Submit for Approval (`DRAFT -> PENDING`), Approve (`PENDING -> APPROVED`, triggering Price Master sync), Reject with reason (`PENDING -> REJECTED`).

---

## Phase 9: Legacy Data Migration / ETL Pipeline (230,329 SKUs)
- [x] **9.1** Build repeatable ETL script (Node.js/TypeScript or Python) reading `design/procurement_products.xlsx` (or legacy `PPRODUCT` export) with `--dry-run` mode.
- [x] **9.2** Implement Stage 1 (Cleansing & Service Tagging): trim whitespace/control chars; classify `RENTAL` / `SERVICE` / `GOODS` via configurable keyword rules.
- [x] **9.3** Implement Stage 2 (Taxonomy Classification): map SKUs to the 11 root + sub-categories via regex ruleset and log unmatched items to an exception CSV for manual review.
- [x] **9.4** Implement Stage 3 (Load & Reconciliation): batch-insert `PRODUCTS` (preserving `legacy_tracking` in `EXTRA_ATTRIBUTES`), seed initial `PRODUCT_PRICES` from legacy `NPRICE`, and output reconciliation summary (row counts, error counts, category distribution).

---

## Phase 10: Integration Testing & Build Verification
- [x] **10.1** Verify end-to-end flow: Create Category + Attributes -> Create Product with Dynamic Specs -> Create Quotation -> Submit -> Approve -> Verify `PRODUCT_PRICES` active & `PRODUCT_PRICE_HISTORY` audit row -> Verify `POST /product-prices/resolve` tier calculation.
- [x] **10.2** Verify `AGENTS.md` compliance across all frontend views and JS modules (no PHP data APIs, no `MOCK_API` leftovers, no inline `<style>`, no tiny text, `@amec/webasset` components used).
- [x] **10.3** Run `npm run build` in `procurement` (verify both `build:css` and `build:js` succeed with zero errors).
- [x] **10.4** Run `npm run build` and `npm run test` in NestJS backend (verify all tests pass).
