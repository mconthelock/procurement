---
title: API Reference & Developer Extension Guide
roles: ['ADMIN']
outline: deep
---

# Product Module — REST API Reference & Developer Guide

::: danger สำหรับทีมพัฒนา (Developer Guide)
คู่มืออ้างอิง REST API ฉบับสมบูรณ์, วิธีต่อยอดระบบ (Recipes), และคำสั่งสำหรับ Build / Test / Migration / ETL
:::

---

## 1. REST API Reference (`${APP_API}/pursys/...`)

### Categories & Dynamic Attributes

| Method | Endpoint | Purpose | Key Payload / Errors |
| :--- | :--- | :--- | :--- |
| `GET` | `/pursys/categories` | รายการหมวดหมู่แบบ Flat | — |
| `GET` | `/pursys/categories/tree` | โครงสร้างหมวดหมู่แบบ Tree (`PATH`, `DEPTH`, `CHILDREN`) | — |
| `GET` | `/pursys/categories/:id` | รายละเอียดหมวดหมู่ตาม `CATEGORY_ID` | `404` if not found |
| `GET` | `/pursys/categories/:id/descendants` | คืน array ของ `CATEGORY_ID` ตัวเอง + ลูกหลานทั้งหมด | `404` if not found |
| `POST` | `/pursys/categories` | สร้างหมวดหมู่ใหม่ | `{ CATEGORY_NAME, PARENT_ID? }` |
| `PATCH` | `/pursys/categories/:id` | แก้ไขชื่อ/ย้าย Parent (มี Cycle Guard) | `400` on circular parent |
| `DELETE` | `/pursys/categories/:id?force=true` | ลบหมวดหมู่ | `409` if referenced & `!force` |
| `GET` | `/pursys/categories/attribute-functions` | รายชื่อ Whitelist Lookup Functions | `string[]` |
| `GET` | `/pursys/categories/:id/attributes` | Attributes เฉพาะของหมวดหมู่นี้ | — |
| `GET` | `/pursys/categories/:id/attributes/resolved` | Attributes รวมที่สืบทอด + `RESOLVED_OPTIONS` | — |
| `POST` | `/pursys/categories/:id/attributes` | เพิ่ม Dynamic Attribute | `409` duplicate `(CATEGORY_ID, NAME)` |
| `PATCH` | `/pursys/categories/attributes/:attributeId` | แก้ไข Dynamic Attribute | `400` unregistered `FUNCTION_NAME` |
| `DELETE` | `/pursys/categories/attributes/:attributeId` | ลบ Dynamic Attribute | `404` if not found |

### Product Master

| Method | Endpoint | Purpose | Key Payload / Errors |
| :--- | :--- | :--- | :--- |
| `GET/POST` | `/pursys/products/server-side` | DataTables Server-Side Search & Filter | `draw, start, length, keyword, CATEGORY_ID, PRODUCT_TYPE, STATUS, DEFAULT_VENDOR_CODE, LEGACY_EXPENSE_TYPE, LEGACY_CATALOG_ID` |
| `GET` | `/pursys/products/summary` | KPI Summary แยกตาม Status และ Type | `{ total, byStatus, byType }` |
| `GET` | `/pursys/products` | รายการสินค้าทั้งหมด (ไม่รวม Soft-Deleted) | — |
| `GET` | `/pursys/products/:id` | รายละเอียดสินค้าพร้อม `category` | `404` if not found |
| `POST` | `/pursys/products` | สร้างสินค้าใหม่ (Validate `EXTRA_ATTRIBUTES`) | `409` duplicate `SKU`; `400` if `LAST_PURCHASE_*` sent |
| `PATCH` | `/pursys/products/:id` | แก้ไขสินค้า (คง `legacy_tracking` อัตโนมัติ) | `400` if `LAST_PURCHASE_*` sent |
| `PATCH` | `/pursys/products/:id/status` | เปลี่ยนสถานะ `ACTIVE \| INACTIVE \| DISCONTINUED` | `{ STATUS }` |
| `DELETE` | `/pursys/products/:id` | Soft Delete (`DELETED_AT = CURRENT_TIMESTAMP`) | `404` if not found |

### Quotations, Price Master & Audit Trail

| Method | Endpoint | Purpose | Key Payload / Errors |
| :--- | :--- | :--- | :--- |
| `GET` | `/pursys/quotations` | ค้นหาใบเสนอราคา (รัน Auto-Expiry Guard ก่อน) | Query: `VENDOR_CODE, STATUS, VALID_FROM, VALID_TO, keyword` |
| `GET` | `/pursys/quotations/:id` | รายละเอียดใบเสนอราคา + `items` | `404` if not found |
| `POST` | `/pursys/quotations` | สร้างใบเสนอราคา (`DRAFT`) | `409` duplicate `(QUOTATION_NO, VENDOR_CODE)`; `400` invalid dates |
| `PATCH` | `/pursys/quotations/:id` | แก้ไขใบเสนอราคา + แทนที่ `items` | `400` if `STATUS !== 'DRAFT'` |
| `DELETE` | `/pursys/quotations/:id` | ลบใบเสนอราคา `DRAFT` | `400` if `STATUS !== 'DRAFT'` |
| `POST` | `/pursys/quotations/:id/submit` | ส่งอนุมัติ (`DRAFT → PENDING`) | `400` if empty `items` or not `DRAFT` |
| `POST` | `/pursys/quotations/:id/approve` | อนุมัติ (`PENDING → APPROVED`) + Sync Price Master + Audit | `{ APPROVED_BY, CHANGE_REASON? }` (Atomic Tx) |
| `POST` | `/pursys/quotations/:id/reject` | ปฏิเสธ (`PENDING → REJECTED`) | `{ REASON, REJECTED_BY? }` |
| `GET` | `/pursys/products/:id/prices` | ดูราคาผู้ขายของสินค้า (`?activeOnly=true`) | — |
| `GET` | `/pursys/products/:id/price-history` | ดู Audit Trail การเปลี่ยนราคา | — |
| `PATCH` | `/pursys/product-prices/:priceId/preferred` | สลับ Preferred Vendor + Sync `DEFAULT_VENDOR_CODE` | `{ IS_PREFERRED_VENDOR, syncDefaultVendor? }` (Atomic Tx) |
| `POST` | `/pursys/product-prices/resolve` | คำนวณราคา Active ตาม Vendor/Date/Quantity Tier สำหรับ PR/PO | `{ productId, vendorCode?, quantity, asOfDate? }` |

---

## 2. How-to-Extend Recipes

### Recipe 1: เพิ่ม Root/Sub-Category และ Dynamic Attributes
1. ผ่าน UI ที่ `/procurement/Categories` → กด **New Category** หรือคลิกปุ่ม `+` บนโหนดแม่ใน Category Tree
2. เปิดหน้า Detail ของหมวดหมู่นั้น → กด **Add Attribute** เลือก `DATA_TYPE` (`text`, `number`, `option`) และ `OPTION_SOURCE` (`none`, `fixed`, `function`)
3. สำหรับ Seed ข้อมูลถาวร ให้เพิ่มรายการใน TypeORM Migration ใหม่ใต้ `../api/src/common/databases/migrations/`

### Recipe 2: ลงทะเบียน Lookup Function ใหม่ (`OPTION_SOURCE = 'function'`)
1. เปิด `../api/src/pursys/categories/option-function-registry.service.ts`
2. ลงทะเบียนใน `registerBuiltins()` ด้วย `this.register('getMyOptions', async () => [{ value: 'A', label: 'Option A' }])`
3. ฟังก์ชันใหม่จะปรากฏอัตโนมัติใน Dropdown ของ Modal Attribute (`GET /pursys/categories/attribute-functions`) และหน้า Product Detail (`dynamic-specs.js`)

### Recipe 3: เชื่อมต่อหน้า PR / PO กับ Price Resolution API
```js
import { resolveProductPrice } from "../service/product-prices.js";

const price = await resolveProductPrice({
  productId: 101,
  vendorCode: selectedVendor || undefined,
  quantity: Number(qtyInput),
  asOfDate: new Date().toISOString().slice(0, 10),
});
// price => { unitPrice, currencyCode, vendorCode, minQuantity, quotationItemId, ... }
```

### Recipe 4: เพิ่ม Tab ใหม่ในหน้า Product Detail (ตาม `AGENTS.md`)
1. สร้าง Partial ใหม่ที่ `application/views/Products/detail/tab-<name>.blade.php` (ห้ามใช้ `rounded-*`, `<style>`, `onclick`, หรือ `-xs` controls)
2. เพิ่มปุ่ม Tab และ `@include('Products/detail/tab-<name>')` ใน `application/views/Products/detail.blade.php`
3. เขียน Logic แยกเป็น ES Module ใหม่ใน `assets/script/products/` แล้ว import ใน `detail.js` และรัน `npm run build`

### Recipe 5: รัน Legacy ETL Pipeline (`procurement_products.xlsx`)
```bash
cd ../api

# 1. ทดสอบแบบ Dry-Run (ไม่เขียนลง DB + ออกไฟล์ Exception CSV ที่ tmp/etl-unmatched-products.csv)
npx ts-node -r tsconfig-paths/register scripts/etl/migrate-products.ts \
  --dry-run --limit=5000 \
  --file=../procurement/design/procurement_products.xlsx

# 2. รันโหลดจริงแบบ Batch (500 rows/batch, Idempotent ON DUPLICATE KEY UPDATE)
npx ts-node -r tsconfig-paths/register scripts/etl/migrate-products.ts \
  --batch-size=500 \
  --file=../procurement/design/procurement_products.xlsx
```

---

## 3. Local Development, Build & Test Commands

### Frontend (`procurement/`)
```bash
npm run watch         # Watch Tailwind CSS + Rspack JS
npm run build:css     # Build Tailwind CSS v4 + DaisyUI v5
npm run build:js      # Build Rspack production bundles
npm run build         # Build both CSS & JS
npm run docs:dev      # Run VitePress dev server
npm run docs:build    # Build VitePress static site -> docs/dist/
```

### Backend (`../api/`)
```bash
npm run migration:run                                    # Run pending TypeORM migrations
npm run build                                            # Compile NestJS TypeScript
npx jest test/pursys/categories/ test/pursys/products/ \
         test/pursys/quotations/ test/pursys/etl/        # Run all unit tests
npx jest test/pursys/product-pricing-flow.spec.ts        # Run live MySQL E2E flow test
```
