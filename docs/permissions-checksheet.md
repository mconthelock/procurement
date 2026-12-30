# AMEC Procurement — Permissions Check Sheet

เอกสารอ้างอิงสำหรับตั้งค่า **RBAC Permissions** ใน `itadmin` (`/apps/amecweb/permissions/:id`) และผูก UI Policy ใน `assets/config/permissions-policy.json`

---

## 1. กลุ่มผู้ใช้งานหลัก (User Groups)

| Group Code | บทบาทหลัก | ลักษณะสิทธิ์โดยรวม |
| :--- | :--- | :--- |
| **`admin`** | System / IT Admin | เห็นและจัดการได้ทุกโมดูล (`ALL`) |
| **`pur`** | Buyer — Direct Product (จัดซื้อวัตถุดิบ/ชิ้นส่วนผลิต) | จัดการ Vendor, PR, PO, Quotation, Product, Item Master, Part Shortage ครบ |
| **`pad`** | Buyer — Indirect Product (จัดซื้อสินค้าทั่วไป/บริการ/Subcon) | จัดการ Vendor, PR, PO, Quotation, Product, Item Master ครบ |
| **`acc`** | Account User (บัญชีและการเงิน) | ดู Vendor ครบ (รวมข้อมูลบัญชี Tax/Bank/CA/BA), ดูราคา PO/Quotation/Product, จัดการ Budget GL Mapping & ดูรายงานงบ |
| **`bp`** | Budget User (ผู้ดูแลงบประมาณ / IE / Finance) | จัดการ Budget ครบทุกส่วน (Cycle, Category, Rule, Shared Pool, GL Mapping, Plan, Reports) |
| **`wh`** | Warehouse User (คลังสินค้า / รับสินค้า / ตรวจสต็อก) | ดูข้อมูล PO (ไม่เห็นราคา), Product, Item Master, Part Shortage เพื่อรับของ/ตรวจสต็อก และดู Vendor เฉพาะ Indirect |
| **`usr`** | General User (ผู้ใช้งานทั่วไปแต่ละแผนก) | ดู Vendor เฉพาะ Indirect (ไม่เห็นบัญชี), เปิด/แก้ไข PR และทำแผน Budget ของแผนกตัวเอง |
| **`viw`** | Read-Only User (ดูข้อมูลได้อย่างเดียว) | ดูข้อมูลพื้นฐานได้เท่านั้น **ไม่มีสิทธิ์สร้าง / แก้ไข / ลบ / จัดการใดๆ** และไม่เห็นข้อมูลบัญชี/ราคา |

> **หลักจำ:**
> - **ระดับเมนู (เข้าหน้าได้/ไม่ได้)** → ตั้งใน `itadmin` เมนูเดิม (`APP_MENU_USERS`)
> - **ระดับปุ่ม / แท็บ / ข้อมูลภายในหน้า** → ตั้งใน `itadmin` แท็บ **Permissions (RBAC)** ตามตารางด้านล่าง
> - **ข้อยกเว้นรายบุคคล** (เช่น User `24008` อยู่ `usr` แต่อยากให้เห็น Vendor ทุกประเภท หรือ `viw` บางคนอยากให้เห็นราคา/ข้อมูลบัญชี) → ใช้แท็บ **User Overrides** (`ALLOW` / `DENY`)

---

## 2. Check Sheet แยกตามโมดูล (10 โมดูลจริงในระบบ)

### 2.1 Vendors (`menuTitle`: `nav-vendors`, `nav-vendors-users`) — ✅ ทำแล้ว (Index & Detail)

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `vendor:read_basic` | เข้าดูรายการและรายละเอียด Vendor พื้นฐาน (เฉพาะ Indirect รหัสขึ้นต้น `6` ไม่เห็นบัญชี) | Policy + JS | `ALL` | `admin`, `pur`, `pad`, `acc`, `bp`, `wh`, `usr`, `viw` |
| ✅ | `vendor:read_full` | ดู Vendor ได้ **ทุกประเภท** (Direct Domestic / Oversea / Subcon / Indirect) + ข้อมูลบัญชีทั้งหมด (KPI การเงิน, Currency, Tax/CA/BA, แท็บ Financial & Tax, Export CSV) | Policy (`.vendor-accounting-only`) + JS (`index-table.js`, `detail.js`) | `ALL` | `admin`, `pur`, `pad`, `acc` |
| ✅ | `vendor:write` | จัดการ Vendor Group (`#btn-open-group-manager`, `.btn-open-group-from-scm`) และแก้ไขข้อมูล | Policy (`.vendor-write-only`) | `ALL` | `admin`, `pur`, `pad` |
| ✅ | `vendor:manage_users` | จัดการบัญชีผู้ใช้งาน E-SCM (`nav-vendors-users`) — เพิ่ม/แก้ไข/ลบผ่านฟอร์มขออนุมัติ `PUR-VUSR` | Policy + JS | `ALL` | `admin`, `pur`, `pad` |

---

### 2.2 Purchase Requisition — PR (`menuTitle`: `pr-list`, `pr-create`, `pr-edit`, `pr-detail`, `pr-purchaser-map`) — ✅ ทำแล้ว (All 4 Pages)

> **กติกาหลัก (Confirmed):**
> - **การดู PR (`pr:read`):** เฉพาะ `admin`, `pad` เห็น PR **ทั้งหมด (`ALL`)**, กลุ่มอื่นทั้งหมด (`pur`, `acc`, `bp`, `wh`, `usr`, `viw`) เห็นเฉพาะตาม **Cost Center / แผนกตัวเอง (`DEPT`)** *(หรือ Override เป็น `DIV`/`ALL` รายบุคคล)*
> - **การสร้าง / จัดการ PR (`pr:write`):** ทุกกลุ่มยกเว้น `viw` สร้าง PR ของแผนก/Cost Center ตัวเองได้ ส่วนการ **แก้ไข / ส่งอนุมัติ / ยกเลิก / Recreate** ทำได้เฉพาะ **ผู้สร้าง (`INPUTER_EMPNO`)** เท่านั้น
> - **Purchaser Map (`pr:assign_purchaser`):** เฉพาะ `admin`, `pad` เข้าจัดการหน้า `PurchaseReq/purchaser_map` ได้

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `pr:read` | ดูรายการและรายละเอียด PR + KPI (กรองตาม Cost Center / `DEPT` / `DIV` / `ALL`) | JS + API | `ALL` (`admin/pad`) / `DEPT` (กลุ่มอื่น) | ทุกกลุ่ม |
| ✅ | `pr:write` | สร้าง PR (`New PR from Quotation`) และแก้ไข / Submit / Cancel / Recreate PR *(เฉพาะผู้สร้าง `INPUTER_EMPNO`)* | Policy + JS | `ALL` (`admin/pad`) / `DEPT` (กลุ่มอื่น) | `admin`, `pur`, `pad`, `acc`, `bp`, `wh`, `usr` *(ไม่ให้ `viw`)* |
| ✅ | `pr:assign_purchaser` | เห็นปุ่ม `Purchaser Map` และจัดการหน้า `PurchaseReq/purchaser_map` | Policy + JS | `ALL` | `admin`, `pad` |

---

### 2.3 Purchase Orders — PO (`menuTitle`: `nav-orders`, `nav-orders-report`) — ✅ ทำแล้ว (Index, Detail & Report)

> **กติกาหลัก (Confirmed — เชื่อมโครงสร้างร่วมกับ `backend-scm`):**
> - **การดู PO (`po:read`):** `admin`, `pur`, `pad`, `acc`, `wh` เห็นทั้งหมด (`ALL`), ส่วน `usr`, `viw` เห็นเฉพาะตามขอบเขต (`DEPT` — ปัจจุบันกรองตาม `BUYER/BUYERCODE` จนกว่าตาราง `ORDERS` จะมี `DEPT_CODE`)
> - **การดูราคา / PDF / EDI (`po:read_price`):** เฉพาะ `admin`, `pur`, `pad`, `acc` เห็นมูลค่า KPI, คอลัมน์ราคา/ยอดรวม, เงื่อนไขชำระเงิน และดาวน์โหลด PO PDF / EDI 850 ได้ (`wh`, `usr`, `viw` ไม่เห็นราคาและซ่อนปุ่ม PDF/EDI + ตัดคอลัมน์ราคาออกจาก CSV)
> - **การแก้ไข / Revise PO (`po:write`):** เฉพาะ `admin`, `pur`, `pad` กดปุ่ม `Revise PO` (สร้าง `DOCREV` ใหม่ส่ง Webform) ได้
> - **รายงานและส่งออก (`po:report`):** เฉพาะ `admin`, `pur`, `pad`, `acc` เข้าหน้า `Orders/report` (`nav-orders-report`) และส่งออก CSV / Print ได้

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `po:read` | ดูรายการและรายละเอียด PO + Shipment Schedules / ASN / Audit Logs | JS + API | `ALL` (`admin/pur/pad/acc/wh`) / `DEPT` (`usr/viw`) | `admin`, `pur`, `pad`, `acc`, `wh`, `usr`, `viw` |
| ✅ | `po:read_price` | ดูราคาต่อหน่วย / มูลค่ารวม / เงื่อนไขการจ่ายเงิน / PO PDF / Export EDI | Policy (`.po-price-only`) + JS | `ALL` | `admin`, `pur`, `pad`, `acc` |
| ✅ | `po:write` | กด `Revise PO` สร้าง Revision Draft ส่งเข้า Webform | Policy (`.po-write-only`) + JS | `ALL` | `admin`, `pur`, `pad` |
| ✅ | `po:report` | เข้าดูและส่งออกรายงาน PO (`nav-orders-report`) และปุ่ม Export CSV | Policy (`.po-report-only`) + JS | `ALL` | `admin`, `pur`, `pad`, `acc` |

---

### 2.4 Quotations (`menuTitle`: `quotations`) — ✅ ทำแล้ว (Index & Detail)

> **กติกาหลัก (Confirmed):**
> - **การดู Quotation (`quotation:read`):** `admin`, `pad` เห็นทั้งหมด (`ALL`), กลุ่มอื่นทั้งหมด (`pur`, `acc`, `bp`, `wh`, `usr`, `viw`) เห็นเฉพาะของแผนกตัวเอง (`DEPT` — กรองจาก `QUOTATIONS.DEPT_CODE`)
> - **การสร้าง / แก้ไข / ส่งอนุมัติ (`quotation:write`):** ทุกกลุ่มยกเว้น `viw` (`admin`, `pur`, `pad`, `acc`, `bp`, `wh`, `usr`) สร้าง/แก้ Draft/Submit ของแผนกตัวเองได้
> - **การลบ Draft:** ต้องเป็น **ผู้สร้าง (`CREATED_BY`)** เท่านั้นจึงจะลบ Draft ของตัวเองได้
> - **การอนุมัติ / ปฏิเสธ (`quotation:approve`):** เฉพาะ `admin`, `pad` กด `Approve & Sync Prices` และ `Reject` ได้

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `quotation:read` | ดูรายการและรายละเอียดใบเสนอราคา + Preview ไฟล์แนบ (กรองตาม `DEPT_CODE`) | JS + API | `ALL` (`admin/pad`) / `DEPT` (`pur/acc/bp/wh/usr/viw`) | ทุกกลุ่ม |
| ✅ | `quotation:write` | สร้าง `New Quotation`, อัปโหลด OCR, แก้ไข `DRAFT`, ส่งอนุมัติ (`Submit`) และลบ `DRAFT` *(เฉพาะผู้สร้าง `CREATED_BY`)* | Policy + JS + API | `ALL` (`admin/pad`) / `DEPT` (`pur/acc/bp/wh/usr`) | `admin`, `pur`, `pad`, `acc`, `bp`, `wh`, `usr` *(ไม่ให้ `viw`)* |
| ✅ | `quotation:approve` | กด `Approve & Sync Prices` และ `Reject` ใบเสนอราคาที่สถานะ `PENDING` | Policy + JS | `ALL` | `admin`, `pad` |

---

### 2.5 Products & Categories — Indirect Product (`menuTitle`: `nav-products`, `nav-product-category`) — ✅ ทำแล้ว (Index & Detail)

> **กติกาหลัก (Confirmed):**
> - โมดูล Products & Categories เป็นหมวด **Indirect Product**
> - **Products:** เฉพาะ `admin`, `pad` ที่เพิ่ม/แก้ไข/ลบสินค้าในหน้า Catalog ได้โดยตรง (กลุ่มอื่นเพิ่มสินค้าใหม่ผ่านโมดูล **Quotation** เท่านั้น)
> - **ขอบเขตการดูสินค้าและราคา:** `admin`, `pad`, `acc`, `wh` ดูได้ทั้งหมด (`ALL`), กลุ่มอื่น (`pur`, `bp`, `usr`, `viw`) ดูได้เฉพาะของแผนกตัวเอง (`DEPT`) — **เปิดดูราคาได้ตามขอบเขตสินค้าที่มีสิทธิ์ดู ไม่ต้องปิดราคา**
> - **Categories:** `admin`, `pad`, `acc`, `wh` เห็นหมวดหมู่ทั้งหมด (`ALL`), กลุ่มอื่นเห็นเฉพาะหมวดของแผนกตัวเอง (`DEPT`); เฉพาะ `admin`, `pad` สร้าง/จัดการหมวด **Root** ได้ ส่วนกลุ่มอื่นเพิ่มได้เฉพาะ **หมวดย่อย (Sub-category)** *(ยกเว้น `viw` ที่เป็น Read-Only)*
> - **กลไก `DATA_SCOPE = DEPT` (ยึด `CATEGORIES.OWNERS`):**
>   - เก็บรหัสหน่วยงานได้หลายค่าและหลายระดับปนกัน (`SDIVCODE` / `SDEPCODE` / `SSECCODE`) เช่น `["050101"]` (ทั้ง Division) หรือ `["050601"]` (เฉพาะ Department)
>   - หมวดกลางใช้ค่า `"ALL"` (ทุกหน่วยงานเห็นได้)
>   - หมวดย่อยที่ไม่ระบุ `OWNERS` จะสืบทอดจากหมวดแม่ (Root → Sub-category) และสินค้าใน `PRODUCTS` ยึดสิทธิ์ตาม `CATEGORY_ID`
>   - เงื่อนไขจับคู่ผู้ใช้: ถ้า `OWNERS` มี `"ALL"` หรือตรงกับอย่างน้อย 1 รหัสใน `[user.SDIVCODE, user.SDEPCODE, user.SSECCODE]` → ถือว่ามีสิทธิ์เห็นหมวดนั้นและสินค้าใต้หมวดนั้นทั้งหมด

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `product:read` | ดูรายการสินค้า, Spec, รูปภาพ, ราคา, ประวัติราคา และ Legacy Tracking (กรองตาม `DATA_SCOPE`: `ALL` vs `DEPT`) | JS + API | `ALL` (`admin/pad/acc/wh`) / `DEPT` (`pur/bp/usr/viw`) | ทุกกลุ่ม |
| ✅ | `product:write` | สร้าง / แก้ไข / Soft Delete สินค้า (`New Product`, `Save`, `Delete`), อัปโหลด/ลบรูป และ `Set Preferred Vendor` | Policy + JS | `ALL` | `admin`, `pad` *(กลุ่มอื่นเพิ่มสินค้าผ่าน Quotation เท่านั้น)* |
| ✅ | `category:read` | ดูโครงสร้างหมวดหมู่สินค้า (Tree) และ Dynamic Attributes (กรองตาม `DATA_SCOPE`: `ALL` vs `DEPT`) | JS + API | `ALL` (`admin/pad/acc/wh`) / `DEPT` (`pur/bp/usr/viw`) | ทุกกลุ่ม |
| ✅ | `category:write_root` | สร้าง / แก้ไข / ลบ **หมวด Root** และจัดการหมวดหมู่/Attributes ทั้งหมด | Policy + JS | `ALL` | `admin`, `pad` |
| ✅ | `category:write_sub` | เพิ่ม **หมวดย่อย (Sub-category)** ภายใต้หมวดที่ตัวเองเห็นได้ (ไม่สามารถสร้างหมวด Root ได้) | Policy + JS | `ALL` (`admin/pad/acc/wh`) / `DEPT` (`pur/bp/usr`) | `admin`, `pad`, `acc`, `wh`, `pur`, `bp`, `usr` *(ไม่ให้ `viw`)* |

---

### 2.6 Item Master (`menuTitle`: `item-master`) — ✅ ทำแล้ว

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `item_master:read` | ดูรายการและ Spec ของ Item Master | JS + API | `ALL` | `admin`, `pur`, `pad`, `wh`, `usr`, `viw` |
| ✅ | `item_master:write` | เพิ่ม / แก้ไข / Import Excel Item Master | Policy + JS | `ALL` | `admin`, `pur`, `pad` |

---

### 2.7 Part Shortage (`menuTitle`: `partshortage`)

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ⬜ | `partshortage:read` | ดูรายงาน Part Shortage | JS + API | `ALL` | `admin`, `pur`, `pad`, `wh`, `usr`, `viw` |
| ⬜ | `partshortage:write` | อัปเดตสถานะ / บันทึกการติดตาม / Export | Policy + JS | `ALL` | `admin`, `pur` *(Direct Buyer)* |

---

### 2.8 Budget Management (`menuTitle`: `budget-*`) — ✅ ทำแล้ว (All 13 Pages)

> **กติกาหลัก (Confirmed):**
> - **GL Mapping (`budget:gl_map`):** เฉพาะ `admin`, `acc`
> - **Cycles & Roll-over (`budget:cycle_manage`) และ Approval Rules (`budget:rule_manage`):** เฉพาะ `admin` ในระดับ Group (เพิ่มรายบุคคลผ่าน **User Override**)
> - **Budget Categories:** เฉพาะ `admin` (+ User Override) เพิ่ม/จัดการ **หมวด Root / Main Types / Shared Pool** ได้ (`budget:category_root`), ส่วน `bp` จัดการได้เฉพาะ **หมวดย่อย** (`budget:category_sub`)
> - **Budget Plan (`budget:plan_write`):** เฉพาะ `admin`, `bp`
> - **ขอบเขตการดูข้อมูล (`DATA_SCOPE` — แบบที่ 1 ยึดโครงสร้าง HR `SDEPCODE` / `SDIVCODE` ตรงกับ Cost Center):**
>   - ระดับ Group: `admin` = `ALL`, กลุ่มอื่นตั้งเป็น `DEPT`
>   - **คนที่เห็นระดับฝ่าย (`DIV`) หรือเห็นทั้งบริษัท (`ALL`):** ตั้งผ่าน **User Override** รายบุคคล
>   - **Cash Flow Report:** เปิดดูตามขอบเขตเหมือนรายงานอื่น (รวมใน `budget:read`)

| สถานะ | `PERM_KEY` | หน้า (`menuTitle`) | ความหมาย / สิ่งที่ควบคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `budget:read` | `budget-dashboard`, `budget-plans`, `budget-plan-edit`, `budget-shared-pools`, `budget-transactions`, `budget-report-*` *(รวม Cash Flow)* | ดูภาพรวม Dashboard, แผนงบ 5 ปี, Shared Pool, Ledger (PR/PO) และรายงานทุกตัวรวม Cash Flow (กรองตาม `DATA_SCOPE`: `ALL` / `DIV` / `DEPT`) | `ALL` (`admin` + Override) / `DEPT` หรือ `DIV` (กลุ่มอื่น) | ทุกกลุ่ม |
| ✅ | `budget:plan_write` | `budget-plans`, `budget-plan-edit` | สร้าง / แก้ไข / Import Excel / ส่งอนุมัติแผนงบประมาณ 5 ปี (`IEBGP_`) | `ALL` (`admin`) / `DEPT` หรือ `DIV` (`bp`) | `admin`, `bp` |
| ✅ | `budget:category_root` | `budget-categories` | สร้าง / แก้ไข / ลบ **หมวด Root (Main Types) และ Shared Pool Categories** | `ALL` | `admin` *(+ User Override)* |
| ✅ | `budget:category_sub` | `budget-categories` | สร้าง / แก้ไข / ลบ **หมวดย่อย (Sub-categories)** ภายใต้หมวดหลัก | `ALL` (`admin`) / `DEPT` หรือ `DIV` (`bp`) | `admin`, `bp` |
| ✅ | `budget:cycle_manage` | `budget-cycles` | เปิด/ปิดรอบปีงบประมาณ `OB`/`MYR`/`FYR` + Lock Actual + Roll-over (`#cyc-new-btn`, `#cyc-rollover-btn`) | `ALL` | `admin` *(+ User Override)* |
| ✅ | `budget:rule_manage` | `budget-approval-rules` | ตั้งค่าเงื่อนไขสายอนุมัติ PR ตามหมวดงบและวงเงิน (Approval Rules) | `ALL` | `admin` *(+ User Override)* |
| ✅ | `budget:gl_map` | `budget-gl-mapping` | จับคู่ GL Account (`#gl-bulk-assign-btn`, `#gl-bulk-unmap-btn`) | `ALL` | `admin`, `acc` |

---

### 2.9 WH Receiving & Debit Note (`menuTitle`: `nav-receiving`) — ✅ ตั้งค่า RBAC แล้ว (Phase 0)

> **กติกาหลัก (Confirmed — อ้างอิง `docs/wh-receiving-roadmap.md`):**
> - **การดูสรุปการรับสินค้า (`receiving:read`):** `admin`, `pur`, `pad`, `acc`, `wh` เห็นทั้งหมด (`ALL`), ส่วน `usr`, `viw` เห็นเฉพาะของแผนกตัวเอง (`DEPT` — กรองจาก `PO_RECEIVING_TRANSACTIONS.DEPT_CODE`)
> - **การซ่อนราคา:** กลุ่ม `wh`, `usr`, `viw` ไม่เห็นราคา/มูลค่า PO (คุมด้วย `.po-price-only` และสิทธิ์ `po:read_price`)
> - **การสั่ง Sync AS400 (`receiving:sync`):** เฉพาะ `admin`, `pur`, `pad`, `wh` กดปุ่ม `Sync AS400 (ITH)` แบบ On-Demand ได้
> - **การสร้างใบลดหนี้ (`debit_note:write`):** เฉพาะ `admin`, `pur`, `pad` สร้างฟอร์ม `PUR-DBN` จาก `QC-SCL` ที่ Vendor ตอบเป็น Debit Note ได้

| สถานะ | `PERM_KEY` | ความหมาย / สิ่งที่ควบคุม | ประเภทการคุม | `DATA_SCOPE` | กลุ่มที่ควรได้ |
| :---: | :--- | :--- | :--- | :---: | :--- |
| ✅ | `receiving:read` | ดูสรุปการรับสินค้า WH Receiving (`/receiving`) และประวัติการรับของ PO (กรองตาม `DEPT_CODE` สำหรับ `DEPT`) | JS + API | `ALL` (`admin/pur/pad/acc/wh`) / `DEPT` (`usr/viw`) | `admin`, `pur`, `pad`, `acc`, `wh`, `usr`, `viw` |
| ✅ | `receiving:sync` | สั่ง Sync ข้อมูลการรับสินค้าจาก AS400 (`AMECMFG.ITH`) แบบ On-Demand | Policy + JS + API | `ALL` | `admin`, `pur`, `pad`, `wh` |
| ✅ | `debit_note:write` | สร้างและส่งอนุมัติใบลดหนี้ `PUR-DBN` จากรายการ `QC-SCL` (`WAITING_DEBIT_NOTE`) | Policy + JS + API | `ALL` | `admin`, `pur`, `pad` |

---

## 3. ตาราง Matrix สรุปสำหรับติ๊กใน `itadmin` (Group Permissions)

เปิดเทียบตารางนี้ตอนติ๊กใน `/apps/amecweb/permissions/:id` แท็บ **Group Permissions** ได้เลย:

| `PERM_KEY` | `admin` | `pur` | `pad` | `acc` | `bp` | `wh` | `usr` | `viw` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Vendors** | | | | | | | | |
| `vendor:read_basic` | ALL | ALL | ALL | ALL | ALL | ALL | ALL | ALL |
| `vendor:read_full` | ALL | ALL | ALL | ALL | — | — | — | — |
| `vendor:write` | ALL | ALL | ALL | — | — | — | — | — |
| `vendor:manage_users` | ALL | ALL | ALL | — | — | — | — | — |
| **PR / PO / Quotation** | | | | | | | | |
| `pr:read` | ALL | DEPT | ALL | DEPT | DEPT | DEPT | DEPT | DEPT |
| `pr:write` | ALL | DEPT | ALL | DEPT | DEPT | DEPT | DEPT | — |
| `pr:assign_purchaser` | ALL | — | ALL | — | — | — | — | — |
| `po:read` | ALL | ALL | ALL | ALL | — | ALL | DEPT | DEPT |
| `po:read_price` | ALL | ALL | ALL | ALL | — | — | — | — |
| `po:write` | ALL | ALL | ALL | — | — | — | — | — |
| `po:report` | ALL | ALL | ALL | ALL | — | — | — | — |
| `quotation:read` | ALL | DEPT | ALL | DEPT | DEPT | DEPT | DEPT | DEPT |
| `quotation:write` | ALL | DEPT | ALL | DEPT | DEPT | DEPT | DEPT | — |
| `quotation:approve` | ALL | — | ALL | — | — | — | — | — |
| **Master Data** | | | | | | | | |
| `product:read` | ALL | DEPT | ALL | ALL | DEPT | ALL | DEPT | DEPT |
| `product:write` | ALL | — | ALL | — | — | — | — | — |
| `category:read` | ALL | DEPT | ALL | ALL | DEPT | ALL | DEPT | DEPT |
| `category:write_root` | ALL | — | ALL | — | — | — | — | — |
| `category:write_sub` | ALL | DEPT | ALL | ALL | DEPT | ALL | DEPT | — |
| `item_master:read` | ALL | ALL | ALL | — | — | ALL | ALL | ALL |
| `item_master:write` | ALL | ALL | ALL | — | — | — | — | — |
| `partshortage:read` | ALL | ALL | ALL | — | — | ALL | ALL | ALL |
| `partshortage:write` | ALL | ALL | — | — | — | — | — | — |
| **Budget** | | | | | | | | |
| `budget:read` | ALL | DEPT | DEPT | DEPT | DEPT | DEPT | DEPT | DEPT |
| `budget:plan_write` | ALL | — | — | — | DEPT | — | — | — |
| `budget:category_root` | ALL | — | — | — | — | — | — | — |
| `budget:category_sub` | ALL | — | — | — | DEPT | — | — | — |
| `budget:cycle_manage` | ALL | — | — | — | — | — | — | — |
| `budget:rule_manage` | ALL | — | — | — | — | — | — | — |
| `budget:gl_map` | ALL | — | — | ALL | — | — | — | — |
| **WH Receiving & Debit Note** | | | | | | | | |
| `receiving:read` | ALL | ALL | ALL | ALL | — | ALL | DEPT | DEPT |
| `receiving:sync` | ALL | ALL | ALL | — | — | ALL | — | — |
| `debit_note:write` | ALL | ALL | ALL | — | — | — | — | — |

---

## 4. Checklist 5 ขั้นเวลาจะเริ่มใส่สิทธิ์ให้โมดูลถัดไป

- [ ] **1. ตรวจ `menuTitle`**: ดูค่า `'title' => '...'` ใน Controller ของหน้านั้น
- [ ] **2. เลือก `PERM_KEY`** จากตารางด้านบน (อะไรที่ซ่อน/แสดงพร้อมกันเสมอให้ยุบเป็นสิทธิ์เดียว)
- [ ] **3. ผูก UI Policy**: เพิ่ม selector (หรือแปะ class เช่น `.po-price-only`) ใน `assets/config/permissions-policy.json` ใต้ `"pages": { "<menuTitle>": { ... } }`
- [ ] **4. ใส่ `can()` ใน JS** (เฉพาะจุดที่ต้องกรองแถว DataTable, ซ่อนคอลัมน์, หรือกันเข้า URL ตรง — และอย่าลืม `await window.appReady;` ก่อนเช็ก)
- [ ] **5. ตั้งค่าใน `itadmin` + ทดสอบ**: เพิ่ม Catalog → ติ๊ก Group Permissions ตาม Matrix → Clear `sessionStorage` → รีเฟรชหน้าทดสอบ
