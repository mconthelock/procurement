---
title: Product Master & Core Procurement Logic
roles: ['ADMIN', 'BUYER', 'WAREHOUSE']
outline: deep
---

# Product Master & Core Procurement Logic

โมดูล **Product Master** (`PRODUCTS`) แยกฟิลด์หลักที่ใช้ร่วมกันในระบบจัดซื้อออกเป็น First-Class Columns และเก็บสเปกเฉพาะทางไว้ใน `EXTRA_ATTRIBUTES` (JSON) โดย **ห้ามแก้ไขราคาโดยตรงบนตารางสินค้า**

## ภาพรวมหน้าจอการใช้งาน

### หน้าทะเบียนสินค้าหลัก (`/procurement/Products`)

<AnnotatedImage
  src="/images/product/products-index.png"
  alt="หน้าจอ Product Master Catalog"
  caption="ภาพรวมหน้าจอ Product Master Catalog — ชี้เมาส์หรือคลิกที่หมายเลขเพื่อดูคำอธิบายแต่ละส่วน"
  :markers="[
    { x: 88, y: 13, title: 'แถบปุ่มคำสั่งหลัก (Export Excel / + New Product)', desc: 'ส่งออกรายการสินค้าตามตัวกรองปัจจุบันเป็นไฟล์ .xlsx หรือเปิดหน้าต่างสร้างสินค้าใหม่' },
    { x: 60, y: 35, title: 'แถบสรุป KPI 5 การ์ด (Summary KPI Ribbon)', desc: 'สรุปจำนวนสินค้าแบบเรียลไทม์แยกตาม Total Active, Goods, Services, Rentals และ Discontinued' },
    { x: 58, y: 54, title: 'แถบตัวกรองละเอียด (Filter Strip)', desc: 'ค้นหาด้วย Keyword (SKU/Name), กรองตามหมวดหมู่แบบรวมทั้งกิ่ง (Subtree Select2), Product Type, Status และ Default Vendor' },
    { x: 56, y: 78, title: 'ตาราง Product Catalog (Server-Side)', desc: 'แสดง SKU, ชื่อสินค้า, หมวดหมู่, หน่วยนับ (UOM), ประเภท, สถานะ, ผู้ขายหลัก และ Last Price (Read-Only) ที่ซิงก์จากใบเสนอราคาที่อนุมัติแล้ว' },
    { x: 95, y: 78, title: 'ปุ่มจัดการรายการสินค้า (Edit / Soft Delete)', desc: 'คลิกไอคอนดินสอเพื่อเปิดหน้า Product Detail หรือคลิกถังขยะเพื่อทำ Soft Delete โดยไม่ลบประวัติราคา' }
  ]"
/>

### หน้ารายละเอียดสินค้าและสเปกเฉพาะทาง (`/procurement/Products/detail/{id}`)

<AnnotatedImage
  src="/images/product/products-detail.png"
  alt="หน้าจอ Product Detail"
  caption="หน้ารายละเอียดสินค้า — แสดงราคาล่าสุดแบบ Read-Only, ข้อมูลผู้ขายหลัก และแท็บข้อมูลทั้ง 4 แท็บ"
  :markers="[
    { x: 83, y: 13, title: 'แถบปุ่มคำสั่งหน้า Detail', desc: 'กลับหน้า Catalog, กด Manage Quotations เพื่อจัดการใบเสนอราคา และกด Save Product เพื่อบันทึกข้อมูลหลักและสเปก' },
    { x: 32, y: 33, title: 'การ์ด Last Purchase Price (Read-Only)', desc: 'แสดงราคาล่าสุดที่ซิงก์อัตโนมัติจากใบเสนอราคาที่อนุมัติแล้ว (ล็อกห้ามแก้ไขโดยตรง)' },
    { x: 77, y: 33, title: 'สรุปผู้ขายหลักและราคาที่ใช้งานอยู่', desc: 'แสดงรหัสผู้ขายหลัก (Default Vendor) และจำนวนราคาผู้ขายที่ยังใช้งานได้ (Active Vendor Prices)' },
    { x: 60, y: 48, title: 'แถบแท็บข้อมูล 4 แท็บ', desc: 'สลับดู 01. Core & Dynamic Specs, 02. Active Vendor Prices (สลับ Preferred Vendor), 03. Price History (Audit) และ 04. Legacy Tracking' },
    { x: 56, y: 72, title: 'ฟอร์มข้อมูลหลักและ Dynamic Technical Specs', desc: 'กรอกข้อมูลหลัก (SKU, ชื่อ, UOM, ประเภท, สถานะ) เมื่อเลือก Category ระบบจะโหลดฟิลด์สเปกเฉพาะหมวดหมู่ขึ้นมาให้กรอกอัตโนมัติ' }
  ]"
/>

---

## 1. Core Columns vs. Dynamic Attributes

| กลุ่มข้อมูล | คอลัมน์ / ตำแหน่งจัดเก็บ | เหตุผลทางธุรกิจ |
| :--- | :--- | :--- |
| **Identity** | `SKU` (Unique), `NAME`, `DESCRIPTION` | รหัสอ้างอิงกลางและรายละเอียดสินค้า |
| **Core Procurement** | `UNIT_CODE`, `PRODUCT_TYPE`, `STATUS`, `CATEGORY_ID`, `DEFAULT_VENDOR_CODE` | ใช้สำหรับค้นหา, กรอง, รวมใบสั่งซื้อ (PO Consolidation), และแยกการตัดสต็อก |
| **Read-Only Price Cache** | `LAST_PURCHASE_PRICE`, `LAST_PURCHASE_CURRENCY`, `LAST_PURCHASE_DATE` | **System-Managed Cache เท่านั้น** — อัปเดตอัตโนมัติเมื่ออนุมัติใบเสนอราคา (`PricingSyncService`) |
| **Dynamic Specs** | `EXTRA_ATTRIBUTES` (`JSON`) | สเปกเฉพาะหมวดหมู่ เช่น `thread_size`, `bearing_number`, `voltage`, `drawing_no` |
| **Legacy Traceability** | `EXTRA_ATTRIBUTES.legacy_tracking` | รักษาข้อมูล `expense_type`, `expense_desc`, `category_type`, `catalog_id`, `account_code` จากระบบเดิม |

---

## 2. ประเภทสินค้า (`PRODUCT_TYPE`)

- **`GOODS`**: สินค้าทางกายภาพ — เข้ากระบวนการรับของ (GR) และตัดสต็อกคลังสินค้า
- **`SERVICE`**: งานบริการ/ค่าจ้าง/ค่าสอบเทียบ/ค่าบำบัดของเสีย — ตรวจรับงานจ้าง ไม่ตัดสต็อก
- **`RENTAL`**: สัญญาเช่าเครื่องจักร/รถโฟล์คลิฟท์/อุปกรณ์ — ตรวจรับตามงวดสัญญา ไม่ตัดสต็อก

---

## 3. Lifecycle, Soft Delete & Price Lock Rules

1. **Status Lifecycle (`PATCH /pursys/products/:id/status`)**:
   - `ACTIVE` → เปิด PR/PO ได้ปกติ
   - `INACTIVE` → ระงับใช้งานชั่วคราว
   - `DISCONTINUED` → เลิกผลิต/เลิกใช้งาน (ยังคงประวัติราคาและใบเสนอราคาไว้ตรวจสอบย้อนหลัง)
2. **Soft Delete (`DELETE /pursys/products/:id`)**:
   - ไม่ลบแถวออกจากฐานข้อมูลจริง แต่บันทึก `DELETED_AT = CURRENT_TIMESTAMP` ผ่าน `productRepo.softDelete(id)`
3. **Strict Price Write Protection**:
   - `ProductsService.create()` และ `ProductsService.update()` เรียก `assertNoDirectPriceWrite()` หากมีการส่ง `LAST_PURCHASE_PRICE`, `LAST_PURCHASE_CURRENCY`, หรือ `LAST_PURCHASE_DATE` เข้ามา จะปฏิเสธทันทีด้วย `400 Bad Request`

---

## 4. `ExtraAttributesValidatorService` & `legacy_tracking` Preservation

ทุกครั้งที่มีการสร้างหรือแก้ไขสินค้าที่มี `CATEGORY_ID`:
1. ดึง Resolved Attributes (รวมที่สืบทอดจากหมวดแม่) ผ่าน `CategoryAttributesService.getResolvedAttributes(categoryId)`
2. ตรวจสอบทีละ Attribute:
   - `IS_REQUIRED = true` → ห้ามเป็นค่าว่าง (`undefined`, `null`, `''`)
   - `DATA_TYPE = 'number'` → ต้องเป็นตัวเลขที่ถูกต้องและแปลงเป็น `Number`
   - `DATA_TYPE = 'option'` (`fixed` / `function`) → ค่าที่ส่งมาต้องอยู่ใน `RESOLVED_OPTIONS`
3. **Preserve `legacy_tracking`**: คัดลอก `existing.EXTRA_ATTRIBUTES.legacy_tracking` กลับเข้าไปในผลลัพธ์เสมอ เพื่อป้องกันการสูญหายของข้อมูลบัญชีเดิม

---

## 5. Server-Side Catalog & KPI Summary

- **KPI Summary (`GET /pursys/products/summary`)**: สรุปจำนวนสินค้าไม่รวมที่ถูกลบแยกตาม `byStatus` (`ACTIVE`, `INACTIVE`, `DISCONTINUED`) และ `byType` (`GOODS`, `SERVICE`, `RENTAL`)
- **Server-Side Search (`POST /pursys/products/server-side`)**: รองรับ DataTables (`draw`, `start`, `length`, `sortBy`, `sortDir`) และตัวกรอง `keyword` (`SKU`/`NAME`), `CATEGORY_ID` (รวมทั้ง Subtree), `PRODUCT_TYPE`, `STATUS`, `DEFAULT_VENDOR_CODE`, `LEGACY_EXPENSE_TYPE`, และ `LEGACY_CATALOG_ID`
- **Excel Export**: หน้า `/procurement/Products` ส่งออกผลลัพธ์ตามตัวกรองเป็นไฟล์ `.xlsx` ผ่าน `@amec/webasset/excel` (`defaultExcel` + `exportExcel`)
