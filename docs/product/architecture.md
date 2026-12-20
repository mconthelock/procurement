---
title: System Architecture & Database Reference
roles: ['ADMIN']
outline: deep
---

# Product Module — System Architecture & Database Reference

::: danger สำหรับผู้ดูแลระบบและทีมพัฒนาเท่านั้น (Admin / Developer)
เอกสารหน้านี้อธิบายสถาปัตยกรรมระบบ, โครงสร้างฐานข้อมูลทั้ง 7 ตาราง (`PURSYS` / `pursys`), และโครงสร้าง JSON ของ `EXTRA_ATTRIBUTES` ตามโค้ดที่ใช้งานจริงใน `procurement` (Frontend) และ `api` (NestJS Backend)
:::

---

## 1. สถาปัตยกรรมระบบ (High-Level System Architecture)

| Layer | เทคโนโลยีที่ใช้ | หมายเหตุ |
| :--- | :--- | :--- |
| **Web Framework** | PHP CodeIgniter 3 (`MY_Controller`) | Routing, Breadcrumbs และ Render Blade Views เท่านั้น (**ห้ามมี PHP Data API**) |
| **Template Engine** | Laravel Blade (`duncan3dc/blade`) | Modular partials ใต้ `application/views/{Categories,Products,Quotations}/` |
| **UI / Styling** | Tailwind CSS v4 + DaisyUI v5 (`mitsubishi` theme) + Material Symbols | Strict `0px` border radius, Build ด้วย `npm run build:css` → `assets/dist/css/tailwind.css` |
| **JS Bundler** | Rspack (`rspack.config.js`) | ES Modules (`import`/`export`), Auto-discover `assets/script/**/_entry.js` → `assets/dist/js/[name].js` |
| **Shared Corporate Lib** | `@amec/webasset` | `fetchUtils`, `select2`, `flatpickr`, `dataTable`, `excel`, `preloader`, `utils`, `api/amec` |
| **Backend API** | NestJS 11 + TypeScript (`../api`) | REST API ใต้ `/pursys/{categories,products,quotations,product-prices}` (`APP_API` ใน `.env`) |
| **ORM & Transactions** | TypeORM 0.3 (`mitsuConnection`) | Multi-table writes ใช้ `BaseRepository` + `@UseTransaction('mitsuConnection')` + `@UseForceTransaction()` |
| **Database** | MySQL 8.0 (`database: 'pursys'`) ใน Dev / Oracle 19c (`schema: 'PURSYS'`) ใน AMEC Prod | ทุก Entity กำหนดทั้ง `schema: 'PURSYS'` และ `database: 'pursys'` |

### Data Flow Overview

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ Frontend: CodeIgniter 3 + Blade + Tailwind v4 / DaisyUI v5 + Rspack ESM    │
│   /Categories  |  /Products  |  /Quotations                                │
│   assets/script/service/{categories,products,quotations,product-prices}.js │
└─────────────────────────────────┬──────────────────────────────────────────┘
                                  │ fetchUtils (@amec/webasset/api/fetch-utils)
                                  │ HTTP JSON -> ${process.env.APP_API}/pursys/*
                                  ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ Backend: NestJS (../api/src/pursys/)                                       │
│   ├── CategoriesModule  (/pursys/categories/*)                             │
│   ├── ProductsModule    (/pursys/products/*)                               │
│   └── QuotationsModule  (/pursys/quotations/*, /pursys/product-prices/*)   │
│                                                                            │
│   TransactionInterceptor (@UseTransaction('mitsuConnection'))              │
│   BaseRepository (AsyncLocalStorage transactionContext)                    │
└─────────────────────────────────┬──────────────────────────────────────────┘
                                  │ TypeORM (mitsuConnection)
                                  │ Oracle: PURSYS.<TABLE> | MySQL: pursys.<TABLE>
                                  ▼
┌────────────────────────────────────────────────────────────────────────────┐
│ Database (7 Core Tables)                                                   │
│   CATEGORIES ──< CATEGORY_ATTRIBUTES                                       │
│       │                                                                    │
│       └──< PRODUCTS ──< QUOTATION_ITEMS >── QUOTATIONS                     │
│                │              │                                            │
│                └──< PRODUCT_PRICES ──< PRODUCT_PRICE_HISTORY (Immutable)   │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. โครงสร้างฐานข้อมูลทั้ง 7 ตาราง (Complete Database Schema)

Entity ทุกตัวอยู่ที่ `../api/src/common/Entities/pursys/table/<TABLE_NAME>.entity.ts` และจัดการ Schema ด้วย TypeORM Migrations ใต้ `../api/src/common/databases/migrations/`:
- `1766200000000-CreateProductPricingSchema.ts` — สร้าง/อัปเกรดทั้ง 7 ตารางพร้อม Constraints & Indexes
- `1766200001000-SeedCategoriesAndAttributes.ts` — Seed 11 Root Categories, 10 Sub-Categories และ 19 Default Attributes (Idempotent)
- `1766200002000-AlignCategoriesOracleColumns.ts` — คงชื่อคอลัมน์ `CATEGORY_ID` และ `CATEGORY_NAME` ให้ตรงกับ Oracle `PURSYS.CATEGORIES`

### Relationship Diagram

```text
CATEGORIES (CATEGORY_ID PK, PARENT_ID FK -> CATEGORIES.CATEGORY_ID CASCADE)
  │
  ├──(1:N CASCADE)──> CATEGORY_ATTRIBUTES (ID PK, CATEGORY_ID FK, UK(CATEGORY_ID, NAME))
  │
  └──(1:N SET NULL)─> PRODUCTS (ID PK, SKU UK, CATEGORY_ID FK, DELETED_AT soft-delete)
                        │
                        ├──(1:N CASCADE)──> QUOTATION_ITEMS (ID PK, QUOTATION_ID FK, PRODUCT_ID FK)
                        │                         ▲                          │
                        │                         │ (1:N CASCADE)            │ (1:N SET NULL)
                        │                   QUOTATIONS (ID PK,               ▼
                        │                    UK(QUOTATION_NO, VENDOR_CODE))  PRODUCT_PRICES (ID PK,
                        │                                                     PRODUCT_ID FK CASCADE,
                        └──(1:N CASCADE)────────────────────────────────────> QUOTATION_ITEM_ID FK)
                                                                                   │
                                                                                   ▼ (Audit Ref)
                                                                             PRODUCT_PRICE_HISTORY (ID PK)
```

### Data Dictionary Summary

| Table | Primary Key | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- | :--- |
| **`CATEGORIES`** | `CATEGORY_ID` | `CATEGORY_NAME`, `PARENT_ID` | `FK_CATEGORIES_PARENT` (`ON DELETE CASCADE`), `IDX_CATEGORIES_PARENT` |
| **`CATEGORY_ATTRIBUTES`** | `ID` | `CATEGORY_ID`, `NAME`, `DATA_TYPE`, `IS_REQUIRED`, `OPTION_SOURCE`, `FIXED_OPTIONS` (`JSON`), `FUNCTION_NAME` | `UK_CAT_ATTR_NAME(CATEGORY_ID, NAME)`, `FK_CAT_ATTR_CATEGORY` (`CASCADE`), `CHK_CAT_ATTR_DATA_TYPE` (`text\|number\|option`), `CHK_CAT_ATTR_IS_REQ` (`0\|1`), `CHK_CAT_ATTR_OPT_SRC` (`none\|fixed\|function`), `IDX_CAT_ATTR_CATEGORY` |
| **`PRODUCTS`** | `ID` | `SKU`, `NAME`, `DESCRIPTION`, `UNIT_CODE`, `PRODUCT_TYPE`, `STATUS`, `CATEGORY_ID`, `DEFAULT_VENDOR_CODE`, `LAST_PURCHASE_PRICE`, `LAST_PURCHASE_CURRENCY`, `LAST_PURCHASE_DATE`, `EXTRA_ATTRIBUTES` (`JSON`), `DELETED_AT` | `UK_PRODUCTS_SKU(SKU)`, `FK_PRODUCTS_CATEGORY` (`ON DELETE SET NULL`), `CHK_PRODUCTS_TYPE` (`GOODS\|SERVICE\|RENTAL`), `CHK_PRODUCTS_STATUS` (`ACTIVE\|INACTIVE\|DISCONTINUED`), Indexes on `CATEGORY_ID`, `PRODUCT_TYPE`, `STATUS`, `DEFAULT_VENDOR_CODE`, `DELETED_AT` |
| **`QUOTATIONS`** | `ID` | `QUOTATION_NO`, `VENDOR_CODE`, `VENDOR_NAME`, `QUOTATION_DATE`, `VALID_FROM`, `VALID_TO`, `STATUS`, `APPROVED_BY`, `APPROVED_AT`, `DOCUMENT_URL`, `REMARKS` | `UK_QUOTATION_NO_VENDOR(QUOTATION_NO, VENDOR_CODE)`, `CHK_QUOTATION_STATUS` (`DRAFT\|PENDING\|APPROVED\|REJECTED\|EXPIRED`), `CHK_QUOTATION_VALID_DATES` (`VALID_FROM <= VALID_TO`), Indexes on `VENDOR_CODE`, `STATUS` |
| **`QUOTATION_ITEMS`** | `ID` | `QUOTATION_ID`, `PRODUCT_ID`, `UNIT_CODE`, `UNIT_PRICE` (`DECIMAL(14,4)`), `CURRENCY_CODE`, `MIN_QUANTITY` (`DECIMAL(12,2)`), `LEAD_TIME_DAYS`, `REMARKS` | `FK_QT_ITEMS_QUOTATION` (`CASCADE`), `FK_QT_ITEMS_PRODUCT` (`CASCADE`), `CHK_QT_ITEMS_UNIT_PRICE` (`> 0`), `CHK_QT_ITEMS_MIN_QTY` (`>= 1`), Indexes on `QUOTATION_ID`, `PRODUCT_ID` |
| **`PRODUCT_PRICES`** | `ID` | `PRODUCT_ID`, `VENDOR_CODE`, `QUOTATION_ITEM_ID`, `UNIT_CODE`, `UNIT_PRICE`, `CURRENCY_CODE`, `MIN_QUANTITY`, `VALID_FROM`, `VALID_TO`, `IS_ACTIVE`, `IS_PREFERRED_VENDOR` | `FK_PROD_PRICES_PRODUCT` (`CASCADE`), `FK_PROD_PRICES_QT_ITEM` (`SET NULL`), `CHK_PROD_PRICES_ACTIVE`, `CHK_PROD_PRICES_PREF`, `CHK_PROD_PRICES_VALID_DATES`, `CHK_PROD_PRICES_UNIT_PRICE`, `CHK_PROD_PRICES_MIN_QTY`, Composite Index **`IDX_PROD_PRICES_LOOKUP(PRODUCT_ID, VENDOR_CODE, IS_ACTIVE, VALID_FROM, VALID_TO)`** |
| **`PRODUCT_PRICE_HISTORY`** | `ID` | `PRODUCT_PRICE_ID`, `PRODUCT_ID`, `VENDOR_CODE`, `QUOTATION_ID`, `OLD_PRICE`, `NEW_PRICE`, `CURRENCY_CODE`, `CHANGE_REASON`, `EFFECTIVE_DATE`, `CHANGED_BY`, `CHANGED_AT` | Immutable audit log (no cascade delete), `IDX_PRICE_HIST_PROD(PRODUCT_ID, VENDOR_CODE)` |

---

## 3. โครงสร้าง JSON ของ `EXTRA_ATTRIBUTES`

คอลัมน์ `PRODUCTS.EXTRA_ATTRIBUTES` จัดเก็บข้อมูล 2 ส่วนร่วมกันใน JSON Object เดียว:

1. **Dynamic Technical Specs** — คีย์ที่ถูกกำหนดโดย `CATEGORY_ATTRIBUTES` ของหมวดหมู่และหมวดหมู่แม่ที่สืบทอดมา (เช่น `thread_size`, `pitch`, `material_grade`, `drawing_no`, `voltage`, `hazard_status`)
2. **Reserved `legacy_tracking` Object** — เก็บรหัสงบประมาณและรหัสบัญชีเดิมจากระบบ `PPRODUCT` เพื่อให้ฝ่ายบัญชีตรวจสอบย้อนหลังได้ 100%

```json
{
  "thread_size": "M10",
  "pitch": 1.5,
  "length": 120,
  "material_grade": "SUS304",
  "legacy_tracking": {
    "expense_type": "56",
    "expense_desc": "Factory Maintenance",
    "category_type": "561",
    "catalog_id": "56101",
    "account_code": "56101"
  }
}
```

::: warning กฎการปกป้อง `legacy_tracking`
`ExtraAttributesValidatorService.validateAndMerge()` จะ **คงค่า `existing.legacy_tracking` เดิมไว้เสมอ** ทุกครั้งที่มีการ `PATCH /pursys/products/:id` แม้ว่า payload ใหม่จะไม่ได้ส่ง `legacy_tracking` มา หรือส่งค่าที่ถูกแก้ไขมาก็ตาม
:::
