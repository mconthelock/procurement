---
title: Quotation-Controlled Pricing & Audit Trail
roles: ['ADMIN', 'BUYER', 'APPROVER']
outline: deep
---

# Quotation-Controlled Pricing & Audit Trail Logic

ระบบราคารองรับ **Multi-Vendor**, **Validity Date Windows**, **Volume/Tier Pricing (`MIN_QUANTITY`)** และ **Immutable Audit Trail** โดยทุกราคาที่มีผลใช้งานใน `PRODUCT_PRICES` ต้องผ่านการอนุมัติจาก **Quotation** เท่านั้น

## ภาพรวมหน้าจอการใช้งาน

### หน้าทะเบียนใบเสนอราคาผู้ขาย (`/procurement/Quotations`)

<AnnotatedImage
  src="/images/product/quotations-index.png"
  alt="หน้าจอ Vendor Quotations & Price Control"
  caption="ภาพรวมหน้าจอทะเบียนใบเสนอราคาผู้ขาย — ชี้เมาส์หรือคลิกที่หมายเลขเพื่อดูคำอธิบายแต่ละส่วน"
  :markers="[
    { x: 89, y: 13, title: 'ปุ่มคำสั่งหลัก (Refresh / + New Quotation)', desc: 'รีเฟรชรายการล่าสุดหรือสร้างใบเสนอราคาฉบับร่าง (DRAFT) ใหม่' },
    { x: 60, y: 35, title: 'แถบตัวกรองใบเสนอราคา (Filter Strip)', desc: 'กรองตามคำสำคัญ (เลขที่เอกสาร/ผู้ขาย), Vendor (Select2), Status และช่วงวันที่มีผล (Valid From – Valid To ด้วย DatePicker)' },
    { x: 55, y: 62, title: 'วันที่มีผลและตัวนับถอยหลัง (Validity & Countdown)', desc: 'แสดงช่วงวันคุ้มครองราคา พร้อมป้ายเตือนสีเหลืองเมื่อใกล้หมดอายุ (<= 14 วัน) หรือสีแดงเมื่อหมดอายุแล้ว' },
    { x: 73, y: 71, title: 'ป้ายสถานะเวิร์กโฟลว์ (Status Badge)', desc: 'แยกสถานะชัดเจน: DRAFT (แก้ไขได้), PENDING (รออนุมัติ), APPROVED (ใช้งานใน Price Master), REJECTED และ EXPIRED' },
    { x: 95, y: 60, title: 'ปุ่มเปิดรายละเอียดและลบฉบับร่าง', desc: 'คลิกเพื่อเปิดหน้า Quotation Detail (ปุ่มลบสีแดงจะแสดงเฉพาะเอกสารสถานะ DRAFT เท่านั้น)' }
  ]"
/>

### หน้ารายละเอียดใบเสนอราคาและการอนุมัติ (`/procurement/Quotations/detail/{id}`)

<AnnotatedImage
  src="/images/product/quotations-detail.png"
  alt="หน้าจอ Quotation Detail & Approval"
  caption="หน้ารายละเอียดใบเสนอราคา (สถานะ PENDING) — ระบบล็อกการแก้ไขและแสดงรายการสินค้าพร้อมราคาแบบขั้นบันได"
  :markers="[
    { x: 31, y: 13, title: 'ป้ายรหัสและสถานะใบเสนอราคา', desc: 'แสดงรหัสอ้างอิงเอกสารและสถานะปัจจุบันในเวิร์กโฟลว์' },
    { x: 92, y: 31, title: 'ป้ายสถานะล็อกแก้ไข (READ-ONLY LOCKED)', desc: 'เมื่อส่งอนุมัติแล้ว (STATUS !== DRAFT) ระบบจะล็อกทุกช่องอัตโนมัติเพื่อป้องกันการเปลี่ยนแปลงราคา' },
    { x: 60, y: 44, title: 'ข้อมูลหัวเอกสารและช่วงเวลาคุ้มครองราคา', desc: 'ระบุเลขที่ใบเสนอราคา, รหัสและชื่อผู้ขาย, วันที่เสนอราคา, Valid From และ Valid To' },
    { x: 68, y: 60, title: 'เอกสารแนบ PDF และปุ่ม Preview PDF', desc: 'ระบุลิงก์ไฟล์ใบเสนอราคาจากผู้ขายและคลิก Preview PDF เพื่อเปิดดูเอกสารผ่าน Fancybox' },
    { x: 58, y: 92, title: 'ตารางรายการสินค้าและราคาขั้นบันได (Line Items)', desc: 'แสดงรายการสินค้า, หน่วยนับ, ราคาต่อหน่วยทศนิยม 4 ตำแหน่ง, สกุลเงิน, Min Qty (Tier) และ Lead Time (วัน)' }
  ]"
/>

---

## คู่มือขั้นตอนการใช้งาน (Step-by-Step User Guide)

### ขั้นตอนที่ 1: สร้างใบเสนอราคาใหม่ (Buyer)
1. ไปที่เมนู **Quotations** (`/procurement/Quotations`) แล้วคลิกปุ่ม **+ New Quotation**
2. กรอกข้อมูลหัวเอกสารใน **Quotation Header**:
   - **Quotation No** *(บังคับ)*: เลขที่ใบเสนอราคาจากผู้ขาย (ห้ามซ้ำกันภายใต้ผู้ขายเดียวกัน)
   - **Vendor Code / Vendor Name** *(บังคับ)*: เลือกหรือพิมพ์รหัสผู้ขายผ่าน Select2
   - **Quotation Date, Valid From, Valid To** *(บังคับ)*: เลือกวันที่ผ่าน DatePicker (`Valid From` ต้องน้อยกว่าหรือเท่ากับ `Valid To`)
   - **Reference Quotation Document (PDF URL)**: แนบลิงก์เอกสารใบเสนอราคาต้นฉบับจากผู้ขาย (คลิก **Preview PDF** เพื่อตรวจดูเอกสารทันที)
3. เพิ่มรายการสินค้าในตาราง **Quotation Line Items**:
   - คลิก **+ Add Product Row** แล้วเลือกสินค้า (ระบบจะเติม `UOM` ให้อัตโนมัติ)
   - ระบุ **Unit Price** (รองรับทศนิยม 4 ตำแหน่ง), **Currency**, **Min Qty** (สามารถเพิ่มหลายแถวสำหรับสินค้าตัวเดียวกันเพื่อทำราคาขั้นบันได เช่น `Min Qty = 1` และ `Min Qty = 100`), และ **Lead Time (วัน)**
4. คลิก **Save Draft** เพื่อบันทึกฉบับร่าง (สถานะ **`DRAFT`** ยังสามารถกลับมาแก้ไขหรือลบได้)

### ขั้นตอนที่ 2: ส่งขออนุมัติราคา (Buyer)
1. ตรวจสอบความถูกต้องของรายการสินค้า ช่วงวันที่คุ้มครอง และเอกสาร PDF
2. คลิกปุ่ม **Submit for Approval** และยืนยัน
3. สถานะจะเปลี่ยนเป็น **`PENDING`** และหน้าจอจะถูกล็อกเป็น **`READ-ONLY (LOCKED)`** ทันที

### ขั้นตอนที่ 3: ตรวจสอบและอนุมัติ / ปฏิเสธ (Approver)
1. เปิดรายการสถานะ **`PENDING`** จากหน้า **Quotation Register**
2. ตรวจสอบเอกสาร PDF ต้นฉบับเทียบกับราคาต่อหน่วยและเงื่อนไขในตาราง Line Items
3. เลือกดำเนินการ:
   - **Approve & Sync Prices**: ยืนยันการอนุมัติ → สถานะเปลี่ยนเป็น **`APPROVED`**, ระบบซิงก์ราคาทั้งหมดเข้าสู่ `PRODUCT_PRICES`, บันทึก Audit Trail ลง `PRODUCT_PRICE_HISTORY`, และอัปเดต `Last Purchase Price` บนหน้า Product Detail อัตโนมัติ
   - **Reject**: กรอกเหตุผลการปฏิเสธ *(บังคับ)* → สถานะเปลี่ยนเป็น **`REJECTED`** พร้อมบันทึกเหตุผลไว้ในช่อง `Remarks`

---

## 1. Quotation State Machine

```text
               submit()               approve() [Atomic Tx]
  ┌───────┐ ──────────────► ┌─────────┐ ────────────────────► ┌──────────┐
  │ DRAFT │                 │ PENDING │                       │ APPROVED │
  └───────┘                 └─────────┘                       └──────────┘
  (Editable /                    │                                 │
   Deletable)                    │ reject(reason)                  │ VALID_TO < TODAY
                                 ▼                                 │ (@Cron 01:00 / On-Read)
                            ┌──────────┐                           ▼
                            │ REJECTED │                      ┌─────────┐
                            └──────────┘                      │ EXPIRED │
                                                              └─────────┘
```

### กฎควบคุมสถานะ (`QuotationsService`)
- แก้ไข (`PATCH`) หรือลบ (`DELETE`) ได้เฉพาะสถานะ **`DRAFT`** เท่านั้น (Unique Key: `(QUOTATION_NO, VENDOR_CODE)`)
- ห้าม `submit()` หากไม่มี Line Item อย่างน้อย 1 รายการ และต้องผ่านเงื่อนไข `VALID_FROM <= VALID_TO`, `UNIT_PRICE > 0` (สูงสุดทศนิยม 4 ตำแหน่ง), `MIN_QUANTITY >= 1`
- **Auto-Expiry Guard**: รันทั้งแบบ `@Cron(CronExpression.EVERY_DAY_AT_1AM)` และแบบ On-Read Guard เพื่อเปลี่ยน `APPROVED` ที่หมดอายุเป็น `EXPIRED` และตั้ง `PRODUCT_PRICES.IS_ACTIVE = 0`

---

## 2. Transactional Price Master Sync (`PricingSyncService`)

เมื่อเรียก `POST /pursys/quotations/:id/approve` (ตกแต่งด้วย `@UseTransaction('mitsuConnection')` + `@UseForceTransaction()`):

1. เปลี่ยนสถานะ `QUOTATIONS.STATUS = 'APPROVED'`, บันทึก `APPROVED_BY` และ `APPROVED_AT`
2. วนทุก `QUOTATION_ITEMS` ภายใน Transaction เดียวกัน:
   - ค้นหา `PRODUCT_PRICES` ที่ `IS_ACTIVE = 1` ของ `(PRODUCT_ID, VENDOR_CODE, MIN_QUANTITY)` ที่มีช่วงวันที่ทับซ้อน (`VALID_FROM <= qt.VALID_TO AND VALID_TO >= qt.VALID_FROM`)
   - เก็บ `OLD_PRICE` และคงสถานะ `IS_PREFERRED_VENDOR` เดิมไว้ (ถ้ามี)
   - Deactivate ราคาที่ถูกแทนที่ (`IS_ACTIVE = 0`)
   - Insert แถวใหม่ลง `PRODUCT_PRICES` (`IS_ACTIVE = 1`) ผูก `QUOTATION_ITEM_ID`
   - Insert Snapshot ถาวรลง `PRODUCT_PRICE_HISTORY` (`PRODUCT_PRICE_ID`, `PRODUCT_ID`, `VENDOR_CODE`, `QUOTATION_ID`, `OLD_PRICE`, `NEW_PRICE`, `CURRENCY_CODE`, `CHANGE_REASON`, `EFFECTIVE_DATE`, `CHANGED_BY`)
3. ซิงก์ `PRODUCTS.LAST_PURCHASE_PRICE`, `LAST_PURCHASE_CURRENCY`, `LAST_PURCHASE_DATE` โดยใช้ราคาจาก Tier ต่ำสุด (เช่น `MIN_QUANTITY = 1`) ของแต่ละสินค้าในใบเสนอราคานั้น
4. หากขั้นตอนใดล้มเหลว **Transaction จะ Rollback ทั้งหมดอัตโนมัติ**

---

## 3. Preferred Vendor Toggle (`PATCH /pursys/product-prices/:priceId/preferred`)

- ทำงานภายใน `@UseTransaction('mitsuConnection') @UseForceTransaction()`
- ล้าง `IS_PREFERRED_VENDOR = 0` ของสินค้าชิ้นนั้นทั้งหมดก่อน แล้วตั้ง `IS_PREFERRED_VENDOR = 1` ให้รายการที่เลือก (รับประกันว่ามี Preferred Vendor ได้ไม่เกิน 1 รายการต่อสินค้า)
- เมื่อ `syncDefaultVendor !== false` จะอัปเดต `PRODUCTS.DEFAULT_VENDOR_CODE` ให้ตรงกันอัตโนมัติ

---

## 4. PR/PO Price Resolution Algorithm (`POST /pursys/product-prices/resolve`)

### Input Payload
```json
{
  "productId": 101,
  "vendorCode": "V001",
  "quantity": 60,
  "asOfDate": "2026-12-20"
}
```
*(หากไม่ระบุ `asOfDate` ใช้ วันที่ปัจจุบัน; หากไม่ระบุ `vendorCode` ระบบจะเลือกผู้ขายที่เหมาะสมที่สุดให้อัตโนมัติ)*

### กฎการคัดเลือกราคาตามลำดับความสำคัญ
1. **Filter Eligible**: `PRODUCT_ID = productId`, `IS_ACTIVE = 1`, `VALID_FROM <= asOfDate <= VALID_TO`, `MIN_QUANTITY <= quantity` (และ `VENDOR_CODE = vendorCode` ถ้าระบุ)
2. **Best Tier Per Vendor**: สำหรับแต่ละผู้ขาย เลือก Tier ที่มี **`MIN_QUANTITY` สูงสุดที่เข้าเงื่อนไข** (หากเท่ากัน เลือก `UNIT_PRICE` ต่ำสุด, แล้วจึง `ID` ล่าสุด)
3. **Vendor Selection** (กรณีไม่ระบุ `vendorCode`):
   - ให้ความสำคัญกับ **`IS_PREFERRED_VENDOR = 1`** ก่อนเสมอ
   - หากไม่มี Preferred Vendor ให้เลือก **`UNIT_PRICE` ต่ำที่สุด**

### ตัวอย่างการคำนวณ (Worked Examples)

สมมติสินค้า `#101` มีราคาที่ Active ณ วันที่ `2026-12-20` ดังนี้:

| Vendor | `MIN_QUANTITY` | `UNIT_PRICE` | `IS_PREFERRED_VENDOR` |
| :--- | :---: | :---: | :---: |
| `V_PREF` | `1` | `100.0000` | `1` (Preferred) |
| `V_PREF` | `50` | `88.0000` | `1` (Preferred) |
| `V_CHEAP` | `1` | `92.0000` | `0` |

- **Case A**: `{ productId: 101, quantity: 10 }` (ไม่ระบุ Vendor)
  - `V_PREF` เข้า Tier `MIN_QTY=1 (100.00)`, `V_CHEAP` เข้า Tier `MIN_QTY=1 (92.00)`
  - ผลลัพธ์: **`V_PREF @ 100.0000`** เพราะ `IS_PREFERRED_VENDOR = 1`
- **Case B**: `{ productId: 101, quantity: 60 }` (ไม่ระบุ Vendor)
  - `V_PREF` เข้า Tier สูงสุด `MIN_QTY=50 (88.00)`
  - ผลลัพธ์: **`V_PREF @ 88.0000`**
- **Case C**: `{ productId: 101, vendorCode: "V_CHEAP", quantity: 10 }` (ระบุ Vendor)
  - ผลลัพธ์: **`V_CHEAP @ 92.0000`**
