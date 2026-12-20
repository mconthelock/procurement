---
title: Module Design & File Structure
roles: ['ADMIN']
outline: deep
---

# Product Module — Module Design & File Structure

::: info สำหรับนักพัฒนา (Developer Reference)
สรุปโครงสร้างไฟล์จริงทั้งฝั่ง **NestJS Backend (`../api`)** และ **CodeIgniter 3 Frontend (`procurement`)** พร้อมความรับผิดชอบของแต่ละไฟล์และ Mapping ของ `@amec/webasset`
:::

---

## 1. Backend (NestJS) File Tree (`../api`)

```text
api/
├── src/
│   ├── common/
│   │   ├── Entities/pursys/table/
│   │   │   ├── CATEGORIES.entity.ts                  # Category (CATEGORY_ID, CATEGORY_NAME, PARENT_ID)
│   │   │   ├── CATEGORY_ATTRIBUTES.entity.ts         # CategoryAttribute + AttributeDataType / OptionSource enums
│   │   │   ├── PRODUCTS.entity.ts                    # Product + ProductType / ProductStatus enums
│   │   │   ├── QUOTATIONS.entity.ts                  # Quotation + QuotationStatus enum
│   │   │   ├── QUOTATION_ITEMS.entity.ts             # QuotationItem
│   │   │   ├── PRODUCT_PRICES.entity.ts              # ProductPrice (Price Master)
│   │   │   └── PRODUCT_PRICE_HISTORY.entity.ts       # ProductPriceHistory (Audit Log)
│   │   └── databases/
│   │       ├── data-source.ts                        # TypeORM CLI DataSource (MySQL dev / Oracle prod)
│   │       └── migrations/
│   │           ├── 1766200000000-CreateProductPricingSchema.ts
│   │           ├── 1766200001000-SeedCategoriesAndAttributes.ts
│   │           └── 1766200002000-AlignCategoriesOracleColumns.ts
│   └── pursys/
│       ├── pursys.module.ts                          # Registers CategoriesModule, ProductsModule, QuotationsModule
│       ├── categories/
│       │   ├── dto/{create,update}-category.dto.ts
│       │   ├── dto/{create,update}-category-attribute.dto.ts
│       │   ├── option-function-registry.service.ts   # Whitelist lookup registry (no eval)
│       │   ├── categories.service.ts                 # CRUD, getTree, getDescendantIds, cycle guard, delete guard
│       │   ├── category-attributes.service.ts        # CRUD, ancestor inheritance, option resolution
│       │   ├── categories.controller.ts              # /pursys/categories/*
│       │   ├── category-attributes.controller.ts     # /pursys/categories/:id/attributes*
│       │   └── categories.module.ts
│       ├── products/
│       │   ├── dto/{create,update}-product.dto.ts
│       │   ├── dto/update-product-status.dto.ts
│       │   ├── dto/product-query.dto.ts              # DataTables server-side query DTO
│       │   ├── extra-attributes-validator.service.ts # Dynamic spec validation + legacy_tracking preservation
│       │   ├── products.service.ts                   # CRUD, soft-delete, server-side search, KPI summary, price write block
│       │   ├── products.controller.ts                # /pursys/products/*
│       │   └── products.module.ts
│       └── quotations/
│           ├── dto/{create,update}-quotation.dto.ts
│           ├── dto/quotation-item.dto.ts
│           ├── dto/{approve,reject}-quotation.dto.ts
│           ├── dto/{quotation-query,resolve-price,set-preferred-vendor}.dto.ts
│           ├── quotations.repository.ts              # extends BaseRepository (mitsuConnection)
│           ├── product-prices.repository.ts          # extends BaseRepository (mitsuConnection)
│           ├── pricing-sync.service.ts               # Transactional Price Master + History + Cache sync
│           ├── quotations.service.ts                 # DRAFT-only CRUD, submit/approve/reject, @Cron expiry
│           ├── product-prices.service.ts             # List prices/history, preferred vendor, PR/PO resolve
│           ├── quotations.controller.ts              # /pursys/quotations/* (@UseTransaction)
│           ├── product-prices.controller.ts          # /pursys/products/:id/prices*, /pursys/product-prices/*
│           └── quotations.module.ts
├── scripts/etl/
│   ├── rules.ts                                      # Stage 1 keyword & Stage 2 regex taxonomy rules
│   ├── transform.ts                                  # Cleansing, tagging, taxonomy & EXTRA_ATTRIBUTES builder
│   └── migrate-products.ts                           # Streaming exceljs CLI loader (--dry-run, --limit, --batch-size)
└── test/
    ├── database/verify-product-schema.ts             # Rollback-safe MySQL 8.0 constraint verifier
    └── pursys/
        ├── categories/{categories,category-attributes}.service.spec.ts
        ├── products/{products,extra-attributes-validator}.service.spec.ts
        ├── quotations/{quotations,pricing-sync,product-prices}.service.spec.ts
        ├── etl/transform.spec.ts
        └── product-pricing-flow.spec.ts              # Live MySQL E2E flow test
```

---

## 2. Frontend (`procurement`) File Tree

```text
procurement/
├── application/
│   ├── controllers/
│   │   ├── Categories.php                            # index(), detail($id = '')
│   │   ├── Products.php                              # index(), detail($id = '')
│   │   └── Quotations.php                            # index(), detail($id = '')
│   └── views/
│       ├── Categories/
│       │   ├── index.blade.php + index/{header,tree,table,modal-category}.blade.php
│       │   └── detail.blade.php + detail/{header,info,attributes-table,modal-attribute}.blade.php
│       ├── Products/
│       │   ├── index.blade.php + index/{header,kpi,filters,table,modal-product}.blade.php
│       │   └── detail.blade.php + detail/{header,summary,tab-specs,tab-prices,tab-history,tab-legacy}.blade.php
│       └── Quotations/
│           ├── index.blade.php + index/{header,filters,table}.blade.php
│           └── detail.blade.php + detail/{header,form-header,items-table,approval-bar}.blade.php
└── assets/script/
    ├── service/
    │   ├── categories.js                             # fetchUtils -> /pursys/categories/*
    │   ├── products.js                               # fetchUtils -> /pursys/products/*
    │   ├── quotations.js                             # fetchUtils -> /pursys/quotations/*
    │   ├── product-prices.js                         # fetchUtils -> /pursys/product-prices/*
    │   └── index.js                                  # Barrel exports
    ├── categories/
    │   └── _entry.js, index.js, detail.js, data.js, shared.js, tree.js, attributes-table.js, modal-category.js, modal-attribute.js
    ├── products/
    │   └── _entry.js, index.js, detail.js, data.js, shared.js, table.js, dynamic-specs.js, pricing-tab.js, modal-product.js
    └── quotations/
        └── _entry.js, index.js, detail.js, data.js, shared.js, table.js, items-grid.js, approval.js
```

---

## 3. Route → Controller → View → Rspack Bundle Mapping

| URL Path | PHP Controller | Blade View | Rspack Bundle (`assets/dist/js/`) |
| :--- | :--- | :--- | :--- |
| `/procurement/Categories` | `Categories::index()` | `Categories/index.blade.php` | `categories.js` |
| `/procurement/Categories/detail/{id}` | `Categories::detail($id)` | `Categories/detail.blade.php` | `categories_detail.js` |
| `/procurement/Products` | `Products::index()` | `Products/index.blade.php` | `products.js` |
| `/procurement/Products/detail/{id}` | `Products::detail($id)` | `Products/detail.blade.php` | `products_detail.js` |
| `/procurement/Quotations` | `Quotations::index()` | `Quotations/index.blade.php` | `quotations.js` |
| `/procurement/Quotations/detail/{id}` | `Quotations::detail($id)` | `Quotations/detail.blade.php` | `quotations_detail.js` |

---

## 4. `@amec/webasset` Component Usage Matrix

| Module | `@amec/webasset` Imports | หน้าที่ |
| :--- | :--- | :--- |
| **HTTP API** | `@amec/webasset/api/fetch-utils` | เรียก NestJS REST API (`process.env.APP_API`) ในทุก service |
| **Auth Identity** | `@amec/webasset/api/amec` (`currentUser`) | ดึงรหัสพนักงานผู้อนุมัติ/ปฏิเสธใบเสนอราคา (`APPROVED_BY` / `REJECTED_BY`) |
| **DataTables** | `@amec/webasset/dataTable` (`createTable`, `destroyTable`) | ตาราง Categories, Attributes, Products (Server-side), Vendor Prices, Price History, Quotations |
| **Select2** | `@amec/webasset/select2` (`setSelect2`, `destroySelect2`) | Parent Category, Function Lookup, Filter Dropdowns, Dynamic Option Specs, Vendor & Product Selectors (พร้อม `dropdownParent` ใน `<dialog>`) |
| **Date Picker** | `@amec/webasset/flatpickr` (`setDatePicker`) | `QUOTATION_DATE`, `VALID_FROM`, `VALID_TO` และ Date Range Filters |
| **Excel Export** | `@amec/webasset/excel` (`defaultExcel`, `exportExcel`) | Export Product Master Catalog เป็น `.xlsx` |
| **PDF Preview** | `@fancyapps/ui` (`Fancybox`) | แสดงตัวอย่างเอกสารใบเสนอราคา PDF (`DOCUMENT_URL`) |
| **Alerts & Form** | `@amec/webasset/utils` (`showMessage`, `showErrorMessage`, `showConfirm`, `requiredForm`, `formRemoveError`) | ยืนยันการลบ/อนุมัติ, แจ้งเตือน, และตรวจสอบฟิลด์บังคับ |
| **Preloader** | `@amec/webasset/preloader` (`showLoader`) | Loading overlay ระหว่างเรียก API |
