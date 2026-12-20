# Action Plan: Part Shortage Backend API Readiness (`../api/src/workload/shortage`)

> **Reviewed Frontend:** `procurement/application/views/Partshortage/`, `procurement/assets/script/partshortage/partshortage.js`
> **Target Backend:** `../api/src/workload/shortage/` (`ShortageController`, `ShortageService`, `ShortageRepository`)

## Current Endpoint Status

| Frontend Call (`partshortage.js`) | Backend Route (`shortage.controller.ts`) | Status | Notes |
| :--- | :--- | :---: | :--- |
| `GET ${APP_API}/shortage/headerprod` | `GET /shortage/headerprod` | Exists (Needs Fix) | Missing MySQL `database` option on `SHORTAGE_ISSUE` entity |
| `GET ${APP_API}/shortage/report-inv` | `GET /shortage/report-inv` | Exists (Needs Fix) | Hard AS400 dependency without fallback + object spread field collision |
| `POST ${APP_API}/shortage/short-pur-tracking` | `POST /shortage/short-pur-tracking` | Exists (Needs Fix) | Date format mismatch (`d-M-y` / empty string vs `@IsDate`), missing `@UseTransaction`, partial upsert behavior |

---

## Phase 1: Entity & Connection Compatibility (`mitsuConnection`)
- [ ] **1.1** Add `database: 'workload'` alongside `schema: 'WORKLOAD'` on `SHORT_PUR_TRACKING.entity.ts`, `SHORTAGE_REPORT.entity.ts`, and `SHORTAGE_ISSUE.entity.ts` (if local MySQL dev is used) so `mitsuConnection` works seamlessly on both Oracle (`WORKLOAD`) and MySQL (`workload`).

## Phase 2: Validation & Upsert Safety on `short-pur-tracking`
- [ ] **2.1** Fix `CreatePurTrackingDto` (`../api/src/workload/shortage/dto/create-purtracking.dto.ts`):
  - Fix wrong error message on `PONO` (currently says `'PORD must be...'` instead of `'PONO must be...'`).
  - Handle date strings from Flatpickr (`d-M-y` or ISO `YYYY-MM-DD`) and empty strings (`""` → `null`) cleanly via `@Transform(...)` on `ETD`, `ETA`, `ARV_AMEC`, `NEXT_REPLY` so clearing a date does not fail `@IsDate()`.
- [ ] **2.2** Make `POST /shortage/short-pur-tracking` a true partial upsert (merge into existing `(PONO, PPROD, PLINE, PORD)` record if present, insert if absent) so updating one inline cell never overwrites other tracking fields with `null`.
- [ ] **2.3** Decorate `POST /shortage/short-pur-tracking` and `PATCH /shortage/short-pur-tracking` in `ShortageController` with `@UseTransaction('mitsuConnection')` per `api/AGENTS.md`.

## Phase 3: Resilience & Cleanup in `ShortageService`
- [ ] **3.1** Wrap `this.shortageRepository.get_poinvoice()` (AS400 query) inside `try/catch` in `getShortageReport_inv()` with warning log + empty array fallback so `report-inv` still returns `VW_SHORTAGE_REPORT` rows if AS400 is temporarily unreachable.
- [ ] **3.2** Avoid blind `...matchedInvoice` object spread in `getShortageReport_inv()` — explicitly map only `POINV`, `POETD`, `POETA`, `POETAA`, `POSHIP` so `PONO`/`POQTY` on `VW_SHORTAGE_REPORT` cannot be accidentally overwritten.
- [ ] **3.3** Remove unused scaffold endpoints (`create()`, `findAll()`) returning dummy strings in `ShortageController` / `ShortageService`.
- [ ] **3.4** Add unit tests under `../api/test/workload/shortage/` covering date transformation, upsert merge, and AS400 fallback, then run `npm run build` and `npx jest test/workload/shortage/`.
