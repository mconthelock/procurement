---
title: Quotation Technical Spec (Admin)
roles: ['ADMIN']
outline: deep
---

# Quotation & Pricing Module — Technical Specification (Admin Only)

::: danger สำหรับผู้ดูแลระบบและทีมพัฒนาเท่านั้น (Admin / Developer)
เอกสารหน้านี้อธิบายโครงสร้างทางเทคนิคของระบบ **Quotation-Controlled Pricing & Audit Trail** ครอบคลุมทั้ง Frontend (`procurement`), Backend (`../api`), TypeORM Transaction Architecture, โครงสร้างฐานข้อมูล 4 ตาราง, Algorithm คำนวณราคา PR/PO และชุดทดสอบ Unit / E2E
:::

---

## 1. สถาปัตยกรรมและเทคโนโลยี (Architecture & Stack)

| Layer | เทคโนโลยี / ไฟล์หลัก | รายละเอียด |
| :--- | :--- | :--- |
| **PHP Routing** | `application/controllers/Quotations.php` | `index()`, `detail($id = '')` — Routing & Breadcrumbs เท่านั้น |
| **Blade Views** | `application/views/Quotations/{index,detail}.blade.php` + partials | Tailwind CSS v4 + DaisyUI v5 (`0px` radius, Material Symbols) |
| **Frontend JS** | `assets/script/quotations/` (`_entry.js` → `quotations.js`, `quotations_detail.js`) | Select2, Flatpickr, DataTables (`createTable`), Fancybox PDF Preview, SweetAlert2 |
| **API Client** | `assets/script/service/{quotations,product-prices}.js` | เรียก `${process.env.APP_API}/pursys/*` ผ่าน `fetchUtils` |
| **NestJS Module** | `../api/src/pursys/quotations/quotations.module.ts` | Registered in `PursysModule`, เชื่อมต่อผ่าน `mitsuConnection` |
| **Transactions** | `BaseRepository` + `@UseTransaction('mitsuConnection')` + `@UseForceTransaction()` | ใช้ `AsyncLocalStorage` transactionContext ให้ทุก write ภายใต้ approval/update สำเร็จหรือ Rollback พร้อมกันทั้งหมด |
| **Database** | MySQL 8.0 (`database: 'pursys'`) / Oracle 19c (`schema: 'PURSYS'`) | ตาราง `QUOTATIONS`, `QUOTATION_ITEMS`, `PRODUCT_PRICES`, `PRODUCT_PRICE_HISTORY` |

---

## 2. โครงสร้างไฟล์ของโมดูล Quotations

```text
Backend (../api/)
├── src/common/Entities/pursys/table/
│   ├── QUOTATIONS.entity.ts                  # Quotation + QuotationStatus enum
│   ├── QUOTATION_ITEMS.entity.ts             # QuotationItem (DECIMAL(14,4) price, DECIMAL(12,2) min_qty)
│   ├── PRODUCT_PRICES.entity.ts              # ProductPrice + IDX_PROD_PRICES_LOOKUP
│   └── PRODUCT_PRICE_HISTORY.entity.ts       # ProductPriceHistory (Immutable audit log)
├── src/pursys/quotations/
│   ├── dto/
│   │   ├── create-quotation.dto.ts
│   │   ├── update-quotation.dto.ts
│   │   ├── quotation-item.dto.ts             # UNIT_PRICE > 0 (max 4 dec), MIN_QUANTITY >= 1
│   │   ├── approve-quotation.dto.ts          # APPROVED_BY, CHANGE_REASON?
│   │   ├── reject-quotation.dto.ts           # REASON, REJECTED_BY?
│   │   ├── quotation-query.dto.ts            # VENDOR_CODE, STATUS, VALID_FROM, VALID_TO, keyword
│   │   ├── resolve-price.dto.ts              # productId, vendorCode?, quantity, asOfDate?
│   │   └── set-preferred-vendor.dto.ts       # IS_PREFERRED_VENDOR, syncDefaultVendor?
│   ├── quotations.repository.ts              # extends BaseRepository (header + replaceItems + expirePastDue)
│   ├── product-prices.repository.ts          # extends BaseRepository (overlap lookup, deactivate, audit, cache sync)
│   ├── pricing-sync.service.ts               # Atomic Price Master + History + Product Cache sync
│   ├── quotations.service.ts                 # DRAFT-only CRUD, submit/approve/reject, @Cron expiry
│   ├── product-prices.service.ts             # List prices/history, preferred toggle, PR/PO resolvePrice()
│   ├── quotations.controller.ts              # /pursys/quotations/*
│   ├── product-prices.controller.ts          # /pursys/products/:id/prices*, /pursys/product-prices/*
│   └── quotations.module.ts
└── test/pursys/
    ├── quotations/
    │   ├── quotations.service.spec.ts
    │   ├── pricing-sync.service.spec.ts
    │   └── product-prices.service.spec.ts
    └── product-pricing-flow.spec.ts          # Live MySQL E2E flow

Frontend (procurement/)
├── application/controllers/Quotations.php
├── application/views/Quotations/
│   ├── index.blade.php + index/{header,filters,table}.blade.php
│   └── detail.blade.php + detail/{header,form-header,items-table,approval-bar}.blade.php
└── assets/script/
    ├── service/{quotations,product-prices}.js
    └── quotations/{_entry,index,detail,data,shared,table,items-grid,approval}.js
```

---

## 3. โครงสร้างตารางฐานข้อมูลและ Constraints

| Table | Key Constraints | Indexes & Referential Rules |
| :--- | :--- | :--- |
| **`QUOTATIONS`** | `UK_QUOTATION_NO_VENDOR(QUOTATION_NO, VENDOR_CODE)`<br>`CHK_QUOTATION_STATUS` (`DRAFT\|PENDING\|APPROVED\|REJECTED\|EXPIRED`)<br>`CHK_QUOTATION_VALID_DATES` (`VALID_FROM <= VALID_TO`) | `IDX_QUOTATIONS_VENDOR(VENDOR_CODE)`<br>`IDX_QUOTATIONS_STATUS(STATUS)` |
| **`QUOTATION_ITEMS`** | `CHK_QT_ITEMS_UNIT_PRICE` (`UNIT_PRICE > 0`)<br>`CHK_QT_ITEMS_MIN_QTY` (`MIN_QUANTITY >= 1`) | `FK_QT_ITEMS_QUOTATION` (`ON DELETE CASCADE`)<br>`FK_QT_ITEMS_PRODUCT` (`ON DELETE CASCADE`)<br>`IDX_QT_ITEMS_QT`, `IDX_QT_ITEMS_PROD` |
| **`PRODUCT_PRICES`** | `CHK_PROD_PRICES_ACTIVE` (`0\|1`)<br>`CHK_PROD_PRICES_PREF` (`0\|1`)<br>`CHK_PROD_PRICES_VALID_DATES` (`VALID_FROM <= VALID_TO`)<br>`CHK_PROD_PRICES_UNIT_PRICE` (`> 0`), `CHK_PROD_PRICES_MIN_QTY` (`>= 1`) | `FK_PROD_PRICES_PRODUCT` (`ON DELETE CASCADE`)<br>`FK_PROD_PRICES_QT_ITEM` (`ON DELETE SET NULL`)<br>**`IDX_PROD_PRICES_LOOKUP(PRODUCT_ID, VENDOR_CODE, IS_ACTIVE, VALID_FROM, VALID_TO)`** |
| **`PRODUCT_PRICE_HISTORY`** | Immutable audit table (ไม่มี `ON DELETE CASCADE`) | `IDX_PRICE_HIST_PROD(PRODUCT_ID, VENDOR_CODE)` |

---

## 4. Transactional Approval & Sync Architecture

```text
POST /pursys/quotations/:id/approve
  │  @UseTransaction('mitsuConnection')
  │  @UseForceTransaction()
  ▼
QuotationsService.approve(id, { APPROVED_BY, CHANGE_REASON })
  ├── 1. Verify STATUS === 'PENDING' (else 400 BadRequestException)
  ├── 2. Update QUOTATIONS: STATUS = 'APPROVED', APPROVED_BY, APPROVED_AT
  └── 3. PricingSyncService.syncApprovedQuotation(quotation, APPROVED_BY, CHANGE_REASON)
        For each QUOTATION_ITEM:
        ├── a. findOverlappingActive(PRODUCT_ID, VENDOR_CODE, MIN_QUANTITY, VALID_FROM, VALID_TO)
        ├── b. Capture OLD_PRICE + preserve IS_PREFERRED_VENDOR
        ├── c. deactivatePrices(overlappingIds)  -> IS_ACTIVE = 0
        ├── d. savePrice(...)                    -> insert new active PRODUCT_PRICES
        ├── e. insertHistory(...)                -> insert immutable PRODUCT_PRICE_HISTORY
        └── f. syncProductPriceCache(...)        -> update PRODUCTS.LAST_PURCHASE_* (lowest MIN_QUANTITY tier)
  │
  └── Any error -> TransactionInterceptor rolls back ALL writes atomically
```

### Auto-Expiry Mechanism
- **Scheduled Job**: `@Cron(CronExpression.EVERY_DAY_AT_1AM)` บน `QuotationsService.expirePastDue()`
- **On-Read Guard**: เรียกอัตโนมัติใน `findAll()`, `findOne()`, `listProductPrices()`, และ `resolvePrice()`
- เปลี่ยน `QUOTATIONS.STATUS = 'EXPIRED'` เมื่อ `STATUS = 'APPROVED' AND VALID_TO < today` และตั้ง `PRODUCT_PRICES.IS_ACTIVE = 0` เมื่อ `IS_ACTIVE = 1 AND VALID_TO < today`

---

## 5. REST API Specification

| Method | Endpoint | Transaction | Request / Query | Response / Error Codes |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/pursys/quotations` | — | `?VENDOR_CODE&STATUS&VALID_FROM&VALID_TO&keyword` | `Quotation[]` (with `items`) |
| `GET` | `/pursys/quotations/:id` | — | Path `id` | `Quotation` (`404` if missing) |
| `POST` | `/pursys/quotations` | `@UseTransaction` + Force | `CreateQuotationDto` | `Quotation` (`400` date range, `409` dup no+vendor) |
| `PATCH` | `/pursys/quotations/:id` | `@UseTransaction` + Force | `UpdateQuotationDto` | `Quotation` (`400` if `STATUS !== 'DRAFT'`) |
| `DELETE` | `/pursys/quotations/:id` | `@UseTransaction` | Path `id` | `{ deleted: true, id }` (`400` if not `DRAFT`) |
| `POST` | `/pursys/quotations/:id/submit` | `@UseTransaction` | Path `id` | `Quotation` (`400` if empty items or not `DRAFT`) |
| `POST` | `/pursys/quotations/:id/approve` | `@UseTransaction` + Force | `{ APPROVED_BY, CHANGE_REASON? }` | `{ quotation, pricingSync }` (`400` if not `PENDING`) |
| `POST` | `/pursys/quotations/:id/reject` | `@UseTransaction` | `{ REASON, REJECTED_BY? }` | `Quotation` (`400` if not `PENDING`) |
| `GET` | `/pursys/products/:id/prices` | — | `?activeOnly=true` | `ProductPrice[]` (with `quotationItem.quotation`) |
| `GET` | `/pursys/products/:id/price-history` | — | Path `id` | `ProductPriceHistory[]` |
| `PATCH` | `/pursys/product-prices/:priceId/preferred` | `@UseTransaction` + Force | `{ IS_PREFERRED_VENDOR, syncDefaultVendor? }` | `ProductPrice` (`404` if missing) |
| `POST` | `/pursys/product-prices/resolve` | — | `{ productId, vendorCode?, quantity, asOfDate? }` | `ResolvedPriceResult` (`404` if no eligible price) |

---

## 6. Test Coverage & Verification Commands

| Test File (`../api/test/pursys/`) | Scope |
| :--- | :--- |
| `quotations/quotations.service.spec.ts` | Date range guard, unique `(QUOTATION_NO, VENDOR_CODE)`, DRAFT-only edit/delete, submit/approve/reject transitions, expiry guard |
| `quotations/pricing-sync.service.spec.ts` | Overlap deactivation, preferred-vendor flag preservation, immutable audit history, base-tier cache sync |
| `quotations/product-prices.service.spec.ts` | Single preferred vendor toggle + `DEFAULT_VENDOR_CODE` sync, PR/PO tier resolution precedence |
| `product-pricing-flow.spec.ts` | Live MySQL 8.0 end-to-end flow: Category → Product → Quotation → Submit → Approve → Active Prices + History + Tier Resolve |

```bash
cd ../api
npx jest test/pursys/quotations/ test/pursys/product-pricing-flow.spec.ts
```
