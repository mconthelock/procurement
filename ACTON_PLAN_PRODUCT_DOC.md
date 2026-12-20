# Action Plan: Developer Documentation — Product Categorization & Quotation-Controlled Pricing

> **Goal:** Produce clear, accurate, developer-ready technical documentation after implementing `ACTON_PLAN_PRODUCT.md` so any developer can understand the module architecture, file structure, and core business logic, and extend the system safely.
> **Target Docs Directory:** `docs/product/` (VitePress documentation site; verify with `npm run docs:build`)
> **Requirement Source:** `design/PRODUCT_CATEGORIZATION_REPORT.md` + actual implemented Backend (NestJS) & Frontend (`procurement`) codebases.

## Agent Execution Rules
- Inspect the **actual implemented code** (both NestJS backend and `procurement` frontend) before writing any section — never document unimplemented or assumed file paths, endpoints, or class names.
- Mark `[x]` immediately as each documentation task is completed and verified.
- Use concise English for technical identifiers, code blocks, API specs, and file trees; use clear, structured explanations with Mermaid diagrams (`erDiagram`, `flowchart`, `sequenceDiagram`).
- Keep `docs/product/` compatible with VitePress (`docs/.vitepress/config.*`) and update sidebar navigation if needed.

---

## Phase 1: Codebase Audit & Inventory
- [x] **1.1** Inspect implemented NestJS backend modules (`categories`, `category-attributes`, `products`, `quotations`, `product-prices`, `price-history`) and record exact directory paths, controllers, services, entities, DTOs, and guards.
- [x] **1.2** Inspect implemented Frontend files (`application/controllers/{Categories,Products,Quotations}.php`, `application/views/{Categories,Products,Quotations}/`, `assets/script/{categories,products,quotations}/`, `assets/script/service/{categories,products,quotations,product-prices}.js`) and record exact file trees and Rspack entries.
- [x] **1.3** Inspect `docs/.vitepress/` config and existing `docs/product/{product.md,category.md}` files to align with existing VitePress structure and sidebar links.

---

## Phase 2: System Architecture & Database Reference (`docs/product/architecture.md`)
- [x] **2.1** Document High-Level System Architecture with a Mermaid diagram showing Frontend (CodeIgniter 3 Blade + Rspack ESM + `@amec/webasset`) -> NestJS REST API (`APP_API`) -> Oracle 19c Database.
- [x] **2.2** Document the Complete Database Schema:
  - Mermaid ER Diagram covering all 7 tables (`CATEGORIES`, `CATEGORY_ATTRIBUTES`, `PRODUCTS`, `QUOTATIONS`, `QUOTATION_ITEMS`, `PRODUCT_PRICES`, `PRODUCT_PRICE_HISTORY`).
  - Concise Data Dictionary table summarizing PK/FK, unique keys, check constraints, and critical indexes (especially `IDX_PROD_PRICES_LOOKUP`).
- [x] **2.3** Document the `EXTRA_ATTRIBUTES` JSON contract:
  - Technical spec keys driven by `CATEGORY_ATTRIBUTES`.
  - Reserved `legacy_tracking` object structure (`expense_type`, `expense_desc`, `category_type`, `catalog_id`, `account_code`) and why it must be preserved on updates.

---

## Phase 3: Module Design & File Structure (`docs/product/module-structure.md`)
- [x] **3.1** Document Backend (NestJS) Module Graph & File Tree:
  - Folder tree for every module (`entities/`, `dto/`, `controllers/`, `services/`, `validators/`).
  - Responsibility matrix mapping each file to its single responsibility and inter-module dependencies.
- [x] **3.2** Document Frontend (`procurement`) Module & File Tree:
  - PHP Controllers & modular Blade partials tree (`index.blade.php` + `index/*.blade.php`, `detail.blade.php` + `detail/*.blade.php`).
  - JS ES Modules tree (`_entry.js`, `index.js`, `detail.js`, `data.js`, `shared.js`, feature modules) and shared service wrappers (`assets/script/service/*`).
  - Mapping of `@amec/webasset` components used (`fetchUtils`, `select2`, `flatpickr`, `dataTable`, `excel`, `fancybox`, `utils`).

---

## Phase 4: Core Business Logic & Domain Rules
- [x] **4.1** Write `docs/product/category.md` covering **Taxonomy & Dynamic Attributes Logic**:
  - Adjacency List tree traversal (`PARENT_ID`), subtree descendant resolution for filtering, and circular-parent prevention logic.
  - Attribute inheritance rules (parent -> child merge & override precedence).
  - `OPTION_SOURCE` resolution (`none`, `fixed` JSON array, `function` whitelist registry) and how frontend `dynamic-specs.js` renders and validates them.
- [x] **4.2** Write `docs/product/product.md` covering **Product Master & Core Procurement Logic**:
  - Core Columns vs. Dynamic Attributes separation (`UNIT_CODE`, `PRODUCT_TYPE`, `STATUS`, `DEFAULT_VENDOR_CODE`).
  - `PRODUCT_TYPE` (`GOODS` vs `SERVICE` vs `RENTAL`) impact on inventory/GR vs. service acceptance.
  - Lifecycle rules (`ACTIVE` / `INACTIVE` / `DISCONTINUED` + `DELETED_AT` soft delete) and why `LAST_PURCHASE_*` is read-only cache.
  - `ExtraAttributesValidatorService` validation flow & `legacy_tracking` preservation.
- [x] **4.3** Write `docs/product/pricing-quotation.md` covering **Quotation-Controlled Pricing & Audit Trail Logic**:
  - Quotation state machine (`DRAFT -> PENDING -> APPROVED / REJECTED / EXPIRED`) with Mermaid `stateDiagram-v2` and `sequenceDiagram`.
  - Transactional Price Master Sync algorithm on approval (superseding overlapping active prices, creating new `PRODUCT_PRICES`, updating `IS_PREFERRED_VENDOR`, syncing `PRODUCTS.LAST_PURCHASE_*`).
  - Immutable `PRODUCT_PRICE_HISTORY` audit trail rules.
  - **PR/PO Price Resolution Algorithm** (`POST /product-prices/resolve`): exact precedence rules for `IS_ACTIVE`, date window (`VALID_FROM`–`VALID_TO`), volume tier (`MIN_QUANTITY <= quantity`), and preferred vendor fallback, with concrete worked examples.

---

## Phase 5: API Reference & Developer Extension Guide (`docs/product/developer-guide.md`)
- [x] **5.1** Compile concise REST API Reference table for all endpoints (Method, Path, Purpose, Key Request/Response fields, Error cases).
- [x] **5.2** Write **How to Extend** recipes for future developers:
  - Recipe 1: Adding a new Root/Sub Category and Dynamic Attributes.
  - Recipe 2: Registering a new `function` option source in backend + frontend.
  - Recipe 3: Integrating PR/PO module with `POST /product-prices/resolve`.
  - Recipe 4: Adding a new tab to Product Detail or Quotation Detail following `AGENTS.md`.
  - Recipe 5: Running ETL migration (`--dry-run` vs. production load) and checking exception logs.
- [x] **5.3** Document local development, build, and test commands (`npm run watch`, `npm run build`, `npm run docs:dev`, `npm run docs:build`, NestJS build/test).

---

## Phase 6: Navigation & Documentation Verification
- [x] **6.1** Update VitePress sidebar/index (`docs/.vitepress/config.*` and `docs/index.md` if applicable) to link all new pages under `docs/product/`.
- [x] **6.2** Audit all documented file paths, table/column names, and API routes against the real codebase (zero broken references or stale `MOCK_API` mentions).
- [x] **6.3** Run `npm run docs:build` and verify VitePress builds cleanly with zero errors or dead links.
