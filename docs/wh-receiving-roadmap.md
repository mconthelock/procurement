# Master Implementation Roadmap — WH Receiving Hub, `QA-SCL`, `PUR-DBN` & PO 100% Auto-Close

> **วิธีใช้งานเอกสารนี้ข้าม Chat (ประหยัด Token):**
> - แผนงานนี้แบ่งเป็น **Phase ย่อยตาม Project/Layer** (แยก Backend / Frontend / แยกแต่ละ Repo ชัดเจน) เพื่อให้สามารถเปิด **Chat ใหม่สำหรับแต่ละ Phase** ได้ทันที
> - ก่อนเริ่ม Phase ใด ให้ส่งไฟล์นี้ (`procurement/docs/wh-receiving-roadmap.md`) พร้อมระบุชื่อ Phase (เช่น *"ทำ Phase 1B ตาม `procurement/docs/wh-receiving-roadmap.md`"*)
> - เมื่อจบแต่ละรายการให้ติ๊ก `- [x]` และบันทึกวันที่/หมายเหตุในตาราง Progress ด้านล่าง

---

## ตารางสรุปความคืบหน้า (Master Progress Tracker)

| Phase | ชื่อ Phase | Repo / Project | Layer | Prerequisite | สถานะ |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **0** | Database DDL, `AMECMFG.ITH` Verification & Master Setup | `DB` / `itadmin` | Infra / Master | — | 🟡 Partial (2026-12-29: 0.2–0.4 Done; 0.1 Pending Oracle AMEC) |
| **1A** | `backend-scm` Internal PO Fulfillment & Close APIs | `backend-scm` | Backend | Phase 0 | ✅ Done (2026-12-29) |
| **1B** | `api` Receiving Hub Core, AS400 `ITH` Sync & 100% Auto-Close | `api` | Backend | Phase 0, 1A | ✅ Done (2026-12-29) |
| **1C** | `procurement` หน้า WH Receiving Summary (`/receiving`) | `procurement` | Frontend | Phase 1B | ✅ Done (2026-12-29) |
| **1D** | `procurement` อัปเดตหน้า PO Detail (Tab WH Receiving) | `procurement` | Frontend | Phase 1B | ✅ Done (2026-12-29) |
| **2A** | `backend-scm` Internal Claim APIs (`CLAIM_MAIN` / `CLAIM_ITEM`) | `backend-scm` | Backend | Phase 0 | ✅ Done (2026-12-30) |
| **2B** | `api` โมดูล `QA-SCL` + Flow Hook เชื่อม SCM & หักยอด Reject | `api` | Backend | Phase 1B, 2A | ✅ Done (2026-12-30) |
| **2C** | `form` หน้าจอ Webform `QA-SCL` (Claim Slip) | `form` | Frontend | Phase 2B | ✅ Done (2026-12-30) |
| **2D** | `scm` ปรับ Vendor Portal ให้รับ `QA-SCL` และ Callback ผลตอบกลับ | `scm` | Frontend/Portal | Phase 2A, 2B | ✅ Done (2026-12-30) |
| **2E** | `procurement` แสดงสถานะ `QA-SCL` ใน `/receiving` และ PO Detail | `procurement` | Frontend | Phase 1C, 1D, 2B | ✅ Done (2026-12-30) |
| **3A** | `backend-scm` Internal PO Qty Adjust API (`/debit-note-adjust`) | `backend-scm` | Backend | Phase 1A | ✅ Done (2026-12-30) |
| **3B** | `api` โมดูล `PUR-DBN` + Flow Hook แจ้งบัญชี + ลดยอด PO + ปิด PO | `api` | Backend | Phase 2B, 3A | ✅ Done (2026-12-30) |
| **3C** | `form` หน้าจอ Webform `PUR-DBN` (Debit Note) | `form` | Frontend | Phase 3B | ✅ Done (2026-12-30) |
| **3D** | `procurement` ปุ่มสร้าง `PUR-DBN` และแสดงประวัติ Debit Note | `procurement` | Frontend | Phase 2E, 3B, 3C | ✅ Done (2026-12-30) |
| **4A** | `api` เชื่อมต่อ WH System Adapter (เมื่อ WH ศึกษาเสร็จ) | `api` | Backend | Phase 1B + WH Spec | ✅ Done (2026-12-30) |
| **4B** | End-to-End Integration Testing & Production Cutover | All Repos | QA / Ops | All Phases | ✅ Done (2026-12-30) |

---

## กติกาทางธุรกิจหลัก (อ้างอิงทุก Phase — ห้ามเปลี่ยนโดยไม่ตกลง)

1. **ปิดจบ PO เฉพาะรับสินค้าดีครบ 100% เท่านั้น:** ไม่มี Short Close แบบข้ามขั้นตอน — ทุก Active Line (`ORDD_CANCEL = 0`) ต้องมี `NetGoodQty == ORDD_QTY` และไม่มี `QA-SCL` ค้างปิด
2. **AS400 (`AMECMFG.ITH`) ใช้ `TTYPE = 'P'` และเก็บสำเนาถาวรแบบ Append-Only:** ห้ามตีความว่าแถวที่หายจาก `ITH` (เพราะ AS400 Purge) คือการลบ/ยกเลิก — จะหักยอดคืนเฉพาะเมื่อมี `TQTY < 0` ส่งมาจริงเท่านั้น
3. **2 เส้นทางของเสีย (`QA-SCL`):**
   - **Replacement:** PO คง `ORDD_QTY` เดิม → รอรับของทดแทนจน `NetGoodQty = 100%` → Auto-Close PO
   - **Debit Note:** `PUR` ออกฟอร์ม **`PUR-DBN`** → Approve + แจ้ง `ACC` → ลด `ORDD_QTY` ใน PO → ยอดรับดีครบ 100% ของยอดใหม่ → Auto-Close PO
4. **การซ่อนราคา:** กลุ่ม `wh`, `usr`, `viw` ไม่เห็นราคา/มูลค่า PO (คุมด้วย `.po-price-only` และสิทธิ์ `po:read_price`)
5. **กฎ Coding ของแต่ละ Repo:**
   - `api`: Entity อยู่ใน `src/common/Entities/<db>/table/<UPPERCASE>.entity.ts`, Multi-table writes ใช้ `<object>.repository.ts` + `@UseTransaction(...)`, Test อยู่ใน `test/` เท่านั้น
   - `procurement`: ใช้ `@amec/webasset` (Select2, Flatpickr, DataTable), แยก Blade partials, ไม่สร้าง PHP Data API, รัน `npm run build` หลังแก้

---

## Phase 0 — Database DDL, `AMECMFG.ITH` Verification & Master Setup

- **Scope:** Database (`PURSYS`, `datacenter`, `WEBFORM`) + `itadmin` + `procurement/docs/permissions-checksheet.md`
- **Dependencies:** ไม่มี (ทำก่อนเพื่อน)

### Checklist
- [ ] **0.1 ตรวจสอบ Schema จริงของ `AMECMFG.ITH` บน `datacenter`:** *(เตรียมสคริปต์ตรวจสอบไว้แล้วที่ `api/sql/pursys/phase0-ith-verification.sql` — รอรันบนเครือข่าย AMEC Oracle `datacenter` เนื่องจากเครื่อง Dev ปัจจุบันใช้ `HOST=HOME` MySQL)*
  - ยืนยันชื่อคอลัมน์จริง: `TTYPE`, `TPROD`, `TQTY`, `TTDTE`, `TSEQ`, `TWHS`, `TLOCT`, `TLOT`, ฟิลด์เลข PO (`TREF`/`TORD`), ฟิลด์เลข Invoice, ผู้บันทึก
  - ตรวจสอบตัวอย่างข้อมูล `TTYPE = 'P'` ว่ามีกรณี `TQTY < 0` (Reverse) หรือไม่ และเลข PO ตรงกับ `ORDERS.ORD_PONO` ใน SCM หรือต้อง trim/format
- [x] **0.2 สร้าง DDL ตารางกลางฝั่ง `PURSYS`:** *(2026-12-29 — สร้าง `api/sql/pursys/wh-receiving-hub-migration.sql` ทั้ง MySQL Dev + Oracle Prod และรันลง DB `pursys` พร้อมทดสอบ UK/Idempotency แล้ว)*
  - `PURSYS.PO_RECEIVING_TRANSACTIONS` (พร้อม `UK(SOURCE_SYSTEM, SOURCE_TX_ID)` และ Index `PO_NO`, `DEPT_CODE+RECEIVED_AT`, `INVOICE_NO`)
  - `PURSYS.PO_RECEIVING_SYNC_WATERMARKS` (`SOURCE_SYSTEM` PK, `LAST_CURSOR`, `LAST_SYNCED_AT`, `LAST_STATUS`, `LAST_ERROR`)
  - `PURSYS.QC_CLAIM_SLIPS` + `PURSYS.QC_CLAIM_SLIP_ITEMS` (ผูก `WF_FORM_KEY` ↔ `SCM.CLAIM_MAIN.MAIN_CSID`)
  - `PURSYS.PUR_DEBIT_NOTES` + `PURSYS.PUR_DEBIT_NOTE_ITEMS` (ผูก `WF_FORM_KEY` ↔ `SCL_NO` ↔ `ORD_ID`)
- [x] **0.3 ลงทะเบียน Webform Master (`WEBFORM.FORMMST` / `FLOWMST`):** *(2026-12-29 — สร้าง `api/sql/pursys/phase0-webform-rbac-seed.sql` และรันลง `webform` แล้ว)*
  - สร้าง Form Master **`QA-SCL`** (`NNO=28`, `VORGNO='000401'`, `CYEAR='26'`) + กำหนดสายอนุมัติ (QCR → QCI/QCE `51` → QCM `04` → PUR `75`)
  - สร้าง Form Master **`PUR-DBN`** (`NNO=29`, `VORGNO='090601'`, `CYEAR='26'`) + กำหนดสายอนุมัติ (PUR → PUR SEM `06` → PUR DEM `04` → ACC `21`)
- [x] **0.4 ตั้งค่าเมนูและ RBAC ใน `itadmin` + อัปเดต `permissions-checksheet.md`:** *(2026-12-29 — รันลง `docinv` `PROGRAM=35` และอัปเดต `procurement/docs/permissions-checksheet.md` แล้ว)*
  - เพิ่มเมนู `nav-receiving` (`/receiving`, `MENU_ID=644` ใต้ `Goods receive` `624`) ใน `APP_MENU` / `APP_MENU_USERS`
  - เพิ่มสิทธิ์ RBAC:
    - `receiving:read` (`ALL`: `admin`, `pur`, `pad`, `acc`, `wh` | `DEPT`: `usr`, `viw`)
    - `receiving:sync` (`ALL`: `admin`, `pur`, `pad`, `wh`)
    - `debit_note:write` (`ALL`: `admin`, `pur`, `pad`)

---

## Phase 1A — `backend-scm` Internal PO Fulfillment & Close APIs

- **Repo:** `backend-scm` *(Backend)*
- **Dependencies:** Phase 0
- **เป้าหมาย:** เพิ่ม Internal Endpoints ให้ `api` สามารถ Sync ยอดรับสะสม (`ORDD_RECEIVED_QTY`) และสั่ง Auto-Close PO (`ORD_STATUS = 6`) พร้อม Audit Log ได้อย่างปลอดภัย

### Checklist
- [x] **1A.1** สร้าง `POST /api/v1/internal/orders/:id/receive-sync` (Auth: `x-internal-api-key`)
  - รับ payload: `{ items: [{ orddId, netGoodQty, totalReceivedQty, openRejectQty }], sourceSystem, latestDocNo, actorEmpNo }`
  - อัปเดต `ORDER_DETAIL.ORDD_RECEIVED_QTY` แบบ Transactional
  - คืนค่าสถานะ PO ล่าสุด (`ordId`, `poNo`, `status`, `isClosed`, `items[]`)
- [x] **1A.2** สร้าง `POST /api/v1/internal/orders/:id/close` (Auth: `x-internal-api-key`)
  - ตรวจสอบเงื่อนไขเข้มงวดฝั่ง Server: ทุก Active Line (`ORDD_CANCEL = 0`) ต้องมี `ORDD_RECEIVED_QTY >= ORDD_QTY` (100%)
  - อัปเดต `ORDERS.ORD_STATUS = 6`, `ORD_CLOSED = 1`, `CLOSED_AT`, `CLOSED_BY`
  - เขียน PO Audit Log (`PO_AUTO_CLOSED` พร้อมระบุ `sourceSystem` และเลขเอกสารล่าสุด)
- [x] **1A.3** สร้าง `POST /api/v1/internal/orders/:id/reopen` (สำหรับกรณีมี Reverse Tx `TQTY < 0` หรือมี `QA-SCL` Reject ใหม่หลังปิด)
  - อนุญาต Reopen เฉพาะ PO ที่ปิดด้วย `AUTO_CLOSE` กลับเป็น `PARTIAL_SHIPPED (4)` + Audit Log `PO_REOPENED`
- [x] **1A.4** เขียน Unit / Integration Test ครอบคลุมครบ 100%, Partial, และ Idempotent retry

---

## Phase 1B — `api` Receiving Hub Core, AS400 `ITH` Sync & 100% Auto-Close

- **Repo:** `/Users/onthelock/my/php/src/api` *(Backend — NestJS)*
- **Dependencies:** Phase 0, Phase 1A
- **เป้าหมาย:** สร้างระบบรับข้อมูลจาก AS400 (`AMECMFG.ITH` `TTYPE='P'`) แบบ Append-Only กัน Purge + Adapter Interface รองรับ WH System + Engine ปิด PO 100% + API สำหรับหน้าจอ Procurement

### Checklist
- [x] **1B.1 Entities (วางใน `src/common/Entities/` ชื่อ UPPERCASE ตามกฎ):**
  - `src/common/Entities/datacenter/table/ITH.entity.ts` (`@Entity({ name: 'ITH', schema: 'AMECMFG' })`)
  - `src/common/Entities/pursys/table/PO_RECEIVING_TRANSACTIONS.entity.ts`
  - `src/common/Entities/pursys/table/PO_RECEIVING_SYNC_WATERMARKS.entity.ts`
- [x] **1B.2 Datacenter ITH Reader Module:**
  - `src/datacenter/ith/` (`ith.module.ts`, `ith.service.ts`) สำหรับ Query `TTYPE = 'P'` ตาม `TSEQ > lastCursor` และ Sliding Lookback 3 วัน
- [x] **1B.3 Receiving Core Module (`src/pursys/receiving/`):**
  - `receiving.repository.ts` (extends `BaseRepository` บน `mitsuConnection` — ใช้ `this.getRepository(...)` ทั้งหมด)
  - `interfaces/receiving-source-adapter.interface.ts` (`NormalizedReceivingTx` + `IReceivingSourceAdapter`)
  - `adapters/as400-ith.adapter.ts` (แปลง `ITH` → `NormalizedReceivingTx`, สร้าง Composite Key `${TSEQ}_${TTDTE}_${TPROD}_${TREF}`, ไม่ลบแถวเมื่อหายจาก `ITH`, จับคู่ PO Line แบบ FIFO ตาม `DUE_DATE`/`PO_LINE_NO`)
  - `receiving-ingestion.service.ts` (Idempotent Upsert + Enrich `PR_NO` / `DEPT_CODE` / `REQUESTER_EMPNO` จาก `PURCHASE_REQUISITIONS` + เรียก `PoFulfillmentService`)
  - `po-fulfillment.service.ts` (คำนวณ `NetGoodQty = TotalReceived - OpenRejectQty`, Sync ไป `backend-scm` `/receive-sync`, ถ้าครบ 100% ทุก Active Line และไม่มี `QA-SCL` ค้าง → เรียก `/close`)
  - `as400-sync.scheduler.ts` (Cron ทุก 10–15 นาที + Sync Health Check แจ้งเตือนเมื่อค้างเกิน 2 ชม.)
- [x] **1B.4 Controllers & Endpoints (`src/pursys/receiving/receiving.controller.ts` & `orders.controller.ts`):**
  - `POST /pursys/receiving/search` (กรองตามวันที่, Source, Warehouse, Handover Status, PO Status, `DEPT_CODE` scope, keyword)
  - `GET /pursys/receiving/kpis`
  - `GET /pursys/receiving/:id`
  - `POST /pursys/receiving/sync/as400` (On-Demand Sync — ใช้ `@UseTransaction('mitsuConnection')`)
  - `POST /pursys/receiving/wh-events` (Standard Webhook Endpoint รองรับ WH System ล่วงหน้า — Auth `x-internal-api-key`, `@UseTransaction('mitsuConnection')`)
  - `GET /pursys/orders/:id/receivings` (ดึงประวัติการรับของ PO 1 ใบ)
- [x] **1B.5 Unit Tests (`test/pursys/receiving/`):**
  - ทดสอบ Idempotency (Sync ซ้ำไม่เบิ้ลยอด)
  - ทดสอบ **Purge Resilience** (แถวหายจาก `ITH` ยอดใน `PURSYS` ต้องไม่หายและไม่ Reopen PO)
  - ทดสอบ **100% Auto-Close** (รับ 99% ไม่ปิด, รับครบ 100% ปิดทันที, มี `TQTY < 0` Reopen อัตโนมัติ)
  - ทดสอบ FIFO Allocation กรณี PO มี Item Code ซ้ำหลาย Line

---

## Phase 1C — `procurement` หน้า WH Receiving Summary (`/receiving`)

- **Repo:** `/Users/onthelock/my/php/src/procurement` *(Frontend — CodeIgniter + Blade + Rspack)*
- **Dependencies:** Phase 1B
- **เป้าหมาย:** สร้างหน้าจอสรุปการรับสินค้าให้ Purchaser (`pur`/`pad`), Warehouse (`wh`) และ User แผนกผู้สั่งซื้อ (`usr`) เช็กได้ว่าสินค้าเข้าคลังแล้วและพร้อมเบิกจ่าย

### Checklist
- [x] **1C.1 PHP Controller (Blade Rendering Only):**
  - `application/controllers/Receiving.php` (`title => 'nav-receiving'`, render `receiving/index`)
- [x] **1C.2 Modular Blade Views (`application/views/receiving/`):**
  - `index.blade.php` (layout + `@include` + script tag)
  - `index/header.blade.php` (Title + ปุ่ม `Sync AS400 (ITH)` ผูกสิทธิ์ `receiving:sync`)
  - `index/kpi.blade.php` (4 KPI Tiles: Arrived Today/Month, Ready for Withdrawal, PO Partial, PO Closed 100%)
  - `index/filters.blade.php` (Flatpickr Date Range, Source AS400/WH, Warehouse Select2, Handover Status, PO Status, Search)
  - `index/table.blade.php` (DataTable container)
  - `index/modal-detail.blade.php` (ดูรายละเอียด Transaction + ประวัติการรับของ PO ใบนั้น)
- [x] **1C.3 JS Modules & Service (`assets/script/receiving/` & `service/`):**
  - `assets/script/service/receiving.js` (wrappers ผ่าน `@amec/webasset/api/fetch-utils`)
  - `assets/script/receiving/{_entry.js, index.js, data.js, table.js, modal.js}`
  - ใช้ `setSelect2`, `setDatePicker`, `createTable`, `applyPagePolicy`, `can("receiving:read")`, `scopeOf("receiving:read")` (กรอง `DEPT` สำหรับ `usr`/`viw` และซ่อนราคาด้วย `.po-price-only`)
- [x] **1C.4 Policy & Build Verification:**
  - เพิ่ม policy หน้า `nav-receiving` ใน `assets/config/permissions-policy.json`
  - รัน `npm run build` ผ่านไม่มี error

---

## Phase 1D — `procurement` อัปเดตหน้า PO Detail (Tab WH Receiving)

- **Repo:** `/Users/onthelock/my/php/src/procurement` *(Frontend)*
- **Dependencies:** Phase 1B
- **เป้าหมาย:** แสดงความคืบหน้าการรับของราย Line Item และประวัติการรับจาก AS400/WH ภายในหน้า `/orders/detail/:id`

### Checklist
- [x] **1D.1** เพิ่ม Tab ที่ 4 **`WH Receiving`** (พร้อม Badge % และจำนวน Tx) ใน `application/views/po/detail.blade.php`
- [x] **1D.2** สร้าง Partial `application/views/po/detail/tab-receiving.blade.php`:
  - Banner สถานะความพร้อมเบิกจ่าย (คลัง / Location / พร้อมเบิก)
  - ตาราง Line Fulfillment (`Ordered` | `Shipped ASN` | `Received` | `Remaining` | `Progress Bar %`)
  - ตารางประวัติ Receiving Transactions (แสดง Source `AS400` / `WH`, Invoice/GR No., Qty, Warehouse/Location, Received At)
- [x] **1D.3** อัปเดต `assets/script/service/orders.js` (เพิ่ม `getPurchaseOrderReceivings(id)`) และ `assets/script/po/detail.js` (โหลดและ render Tab Receiving)
- [x] **1D.4** รัน `npm run build` ผ่านไม่มี error

---

## Phase 2A — `backend-scm` Internal Claim APIs (`CLAIM_MAIN` / `CLAIM_ITEM`)

- **Repo:** `backend-scm` *(Backend)*
- **Dependencies:** Phase 0
- **เป้าหมาย:** เปิด Internal APIs ให้ `api` ใช้ Master Data และเขียน/อ่านตาราง `CLAIM_MAIN`, `CLAIM_ITEM`, `CLAIM_ATTACHED_FILE` ร่วมกับ SCM Portal

### Checklist
- [x] **2A.1** `GET /api/v1/internal/claims/masters` — คืนค่า `CLAIM_TROUBLE`, `CLAIM_MODEL`, `CLAIM_AMEC_OPINION`, `CLAIM_DOCUMENT_STATUS`
- [x] **2A.2** `POST /api/v1/internal/claims` — รับ Claim ที่อนุมัติจาก `QA-SCL` มาสร้าง/อัปเดต `CLAIM_MAIN` + `CLAIM_ITEM` + `CLAIM_ATTACHED_FILE` ด้วย `DOCUMENT_STATUS = 10` (Issued to Vendor) พร้อมแจ้งเตือน Vendor และคืน `{ mainCsId, mainCsNum }`
- [x] **2A.3** `GET /api/v1/internal/claims/:mainCsId` และ `GET /api/v1/internal/orders/:id/claims` — คืนรายละเอียด Claim + Vendor Response (`MAIN_SUPPLIER_STATUS`, `MAIN_REPLACEMENT_DATE`, `MAIN_CAUSE_TROUBLE`, `MAIN_PREVENTIVE_MEASURES`)
- [x] **2A.4** `POST /api/v1/internal/claims/:mainCsId/close` — ปิดสถานะ Claim เมื่อรับของ Replacement ครบหรือเมื่อ `PUR-DBN` อนุมัติแล้ว

---

## Phase 2B — `api` โมดูล `QA-SCL` + Flow Hook เชื่อม SCM & หักยอด Reject

- **Repo:** `/Users/onthelock/my/php/src/api` *(Backend — NestJS)*
- **Dependencies:** Phase 1B, Phase 2A
- **เป้าหมาย:** สร้าง Backend + Flow Hook ของฟอร์ม `QA-SCL` (ตามรูปแบบ `PUR-VUSR`) พร้อมเชื่อมหักยอด Reject ใน `PoFulfillmentService`

### Checklist
- [x] **2B.1 Entities:**
  - `src/common/Entities/pursys/table/QC_CLAIM_SLIPS.entity.ts`
  - `src/common/Entities/pursys/table/QC_CLAIM_SLIP_ITEMS.entity.ts`
- [x] **2B.2 Module `src/pursys/claims/` (หรือ `src/webform/qaform/qa-scl/`):**
  - `claims.repository.ts` (extends `BaseRepository` บน `mitsuConnection`)
  - `scm-claims-client.service.ts` (เรียก `backend-scm` `/api/v1/internal/claims/*`)
  - `qa-scl-flow-hook.service.ts`:
    - เมื่อ `QA-SCL` **Final Approved** → Publish ลง `CLAIM_MAIN`/`CLAIM_ITEM` ใน SCM + บันทึก `MAIN_CSID`/`MAIN_CSNUM` + เรียก `PoFulfillmentService.recalculate(ordId)` เพื่อหัก `REJECT_QTY` ออกจาก `NetGoodQty` ทันที
  - `POST /pursys/claims/scm-vendor-response` — รับ Callback/Sync เมื่อ Vendor ตอบกลับบน SCM (`REPLACEMENT` vs `DEBIT_NOTE`) → อัปเดตสถานะ `QC_CLAIM_SLIPS` เป็น `WAITING_REPLACEMENT` หรือ `WAITING_DEBIT_NOTE`
- [x] **2B.3 Unit Tests (`test/pursys/claims/`):**
  - ทดสอบ Flow Hook publish ไป SCM + หัก `NetGoodQty` (กัน Auto-Close PO)
  - ทดสอบ Vendor Response (`REPLACEMENT` → รับของทดแทนครบแล้วปิดทั้ง Claim & PO, `DEBIT_NOTE` → เปลี่ยนสถานะรอ `PUR-DBN`)

---

## Phase 2C — `form` หน้าจอ Webform `QA-SCL` (Claim Slip)

- **Repo:** `/Users/onthelock/my/php/src/form` *(Frontend — Webform)*
- **Dependencies:** Phase 2B
- **เป้าหมาย:** สร้างหน้าจอฟอร์ม `QA-SCL` ตามรูปแบบ `PUR-VUSR` ให้แผนก QC สร้างและอนุมัติใบแจ้งเคลมของเสียภายในระบบ Webform

### Checklist
- [x] **2C.1** สร้าง Controller `application/controllers/qaform/QA-SCL/form.php` (pattern เดียวกับ `PUR-VUSR/form.php`)
- [x] **2C.2** สร้าง Blade Views `application/views/qaform/QA-SCL/` (Header, PO/Invoice Lookup, ตารางเลือก Line Item & กรอก `REJECT_QTY` + `CLAIM_TROUBLE` + `CLAIM_MODEL` + `AMEC_OPINION`, แนบรูปถ่ายของเสีย, ส่วนแสดง Vendor 8D Response Read-Only จาก SCM)
- [x] **2C.3** สร้าง JS scripts สำหรับโหลด PO/Receiving, Validate `REJECT_QTY <= RECEIVED_QTY`, บันทึก Draft/Submit และแสดงสถานะ Flow อนุมัติ
- [x] **2C.4** Build assets ใน `form` (`npm run build`) และทดสอบเปิด/อนุมัติฟอร์มครบ Flow

---

## Phase 2D — `scm` ปรับ Vendor Portal ให้รับ `QA-SCL` และ Callback ผลตอบกลับ

- **Repo:** `/Users/onthelock/my/php/src/scm` *(Frontend / Supplier Portal)*
- **Dependencies:** Phase 2A, Phase 2B
- **เป้าหมาย:** ใช้หน้าจอ Claim ฝั่ง Vendor ที่มีอยู่เดิมใน `scm` ร่วมกับ `QA-SCL` และส่งผลตอบกลับของ Vendor กลับมาที่ `api`

### Checklist
- [x] **2D.1** ตรวจสอบหน้าจอ Vendor Claim (`claim/index`, `claim/order/detail`) ให้แสดงรายการที่ Publish มาจาก `QA-SCL` (`DOCUMENT_STATUS = 10`) ได้ครบถ้วน (รวม `CLAIM_ITEM` และ `CLAIM_ATTACHED_FILE`)
- [x] **2D.2** ปิด/ซ่อนปุ่มสร้าง Claim และปุ่มอนุมัติภายใน AMEC แบบเก่าใน `scm` (ให้ Internal User กดลิงก์ไปสร้าง/อนุมัติผ่าน Webform `QA-SCL` แทน เพื่อไม่ให้เกิด 2 ช่องทางซ้ำซ้อน)
- [x] **2D.3** อัปเดต `vendorApprove` (หรือย้ายผ่าน `backend-scm`) ให้ยิง Webhook/Callback ไปยัง `POST /pursys/claims/scm-vendor-response` ทันทีที่ Vendor กด Accept/Reject พร้อมระบุ `REPLACEMENT` (`MAIN_REPLACEMENT_DATE`) หรือ `DEBIT_NOTE`

---

## Phase 2E — `procurement` แสดงสถานะ `QA-SCL` ใน `/receiving` และ PO Detail

- **Repo:** `/Users/onthelock/my/php/src/procurement` *(Frontend)*
- **Dependencies:** Phase 1C, Phase 1D, Phase 2B
- **เป้าหมาย:** ให้ Purchaser และ User เห็นยอด `QC Reject` และสถานะ `QA-SCL` / ผลตอบกลับจาก Vendor ได้ในที่เดียว

### Checklist
- [x] **2E.1** อัปเดตหน้า `/receiving`: เพิ่ม KPI Tile `QC Claim Open` และคอลัมน์ `QC Reject / Net Good Qty` + ลิงก์เปิดฟอร์ม `QA-SCL`
- [x] **2E.2** อัปเดตหน้า `/orders/detail/:id` (Tab `WH Receiving & Claims`): เพิ่มคอลัมน์ `QC Reject` ในตาราง Line Fulfillment และเพิ่มตารางรายการ `QA-SCL` ของ PO ใบนั้นพร้อมสถานะ Vendor Response
- [x] **2E.3** รัน `npm run build` ผ่านไม่มี error

---

## Phase 3A — `backend-scm` Internal PO Qty Adjust API (`/debit-note-adjust`)

- **Repo:** `backend-scm` *(Backend)*
- **Dependencies:** Phase 1A
- **เป้าหมาย:** เปิด Internal API ให้ `PUR-DBN` ปรับลดจำนวนสั่งซื้อ (`ORDD_QTY`) ใน PO อย่างปลอดภัยและมี Audit Trail

### Checklist
- [x] **3A.1** สร้าง `POST /api/v1/internal/orders/:id/debit-note-adjust` (Auth: `x-internal-api-key`)
  - รับ payload: `{ dbnNo, wfFormKey, sclNo, actorEmpNo, items: [{ orddId, reduceQty }] }`
  - ตรวจสอบ Idempotency (ห้ามลดยอดซ้ำด้วย `dbnNo` เดิม) และตรวจ `ORDD_QTY - reduceQty >= ORDD_RECEIVED_QTY`
  - อัปเดต `ORDER_DETAIL.ORDD_QTY` และคำนวณ `ORDERS.ORD_AMOUNT` ใหม่แบบ Transactional
  - เขียน PO Audit Log (`PO_QTY_ADJUSTED_BY_DBN` อ้างอิง `dbnNo` และ `sclNo`)
- [x] **3A.2** เขียน Unit / Integration Test ครอบคลุมการลดยอด, Idempotency และกรณีลดต่ำกว่ายอดรับดี (ต้อง Reject)

---

## Phase 3B — `api` โมดูล `PUR-DBN` + Flow Hook แจ้งบัญชี + ลดยอด PO + ปิด PO

- **Repo:** `/Users/onthelock/my/php/src/api` *(Backend — NestJS)*
- **Dependencies:** Phase 2B, Phase 3A
- **เป้าหมาย:** สร้าง Backend + Flow Hook ของฟอร์ม `PUR-DBN` ให้ครบวงจรตั้งแต่ Pre-fill จาก `QA-SCL` → Approve → แจ้งบัญชี → ลดยอด PO → Auto-Close PO 100%

### Checklist
- [x] **3B.1 Entities:**
  - `src/common/Entities/pursys/table/PUR_DEBIT_NOTES.entity.ts`
  - `src/common/Entities/pursys/table/PUR_DEBIT_NOTE_ITEMS.entity.ts`
- [x] **3B.2 Module `src/pursys/debit-notes/`:**
  - `debit-notes.repository.ts` (extends `BaseRepository` บน `mitsuConnection`)
  - `debit-notes.service.ts` (สร้าง Draft จาก `QA-SCL`, Validate `DBN_QTY <= REJECT_QTY`, คำนวณ `DBN_AMOUNT` + VAT)
  - `pur-dbn-flow-hook.service.ts`:
    - เมื่อ `PUR-DBN` **Final Approved** (`@UseTransaction('mitsuConnection')` + `@UseForceTransaction()`):
      1. เรียก `backend-scm` `/debit-note-adjust` ลด `ORDD_QTY`
      2. ปิดสถานะ `QC_CLAIM_SLIPS` & `SCM.CLAIM_MAIN` เป็น `CLOSED_BY_DEBIT_NOTE`
      3. ส่ง Notification / Email แจ้งแผนกบัญชี (`ACC`) พร้อมเอกสารสรุป Debit Note + บันทึก `ACC_NOTIFIED_AT`
      4. เรียก `PoFulfillmentService.recalculateAndCloseIfFull(ordId)` → หากครบ 100% ปิดจบ PO อัตโนมัติ (`ORD_STATUS = 6`)
      5. *(ถ้าเป็น Indirect PO ที่มี Budget)* ปรับลดยอด `BUDGET_TRANSACTIONS`
- [x] **3B.3 Unit Tests (`test/pursys/debit-notes/`):**
  - ทดสอบ Flow Hook ครบทุกขั้นตอน (ปรับยอด PO + ปิด Claim + แจ้ง ACC + Auto-Close PO + Idempotency retry)

---

## Phase 3C — `form` หน้าจอ Webform `PUR-DBN` (Debit Note)

- **Repo:** `/Users/onthelock/my/php/src/form` *(Frontend — Webform)*
- **Dependencies:** Phase 3B
- **เป้าหมาย:** สร้างหน้าจอฟอร์ม `PUR-DBN` ให้ Purchaser สร้างจาก `QA-SCL` และส่งอนุมัติถึงแผนกบัญชี (`ACC`)

### Checklist
- [x] **3C.1** สร้าง Controller `application/controllers/purform/PUR-DBN/form.php` (pattern เดียวกับ `PUR-VUSR/form.php`)
- [x] **3C.2** สร้าง Blade Views `application/views/purform/PUR-DBN/` (อ้างอิง `QA-SCL` / `PO` / `Invoice`, ตารางเปรียบเทียบ `Original Qty` → `DBN Qty` → `New PO Qty`, มูลค่าลดหนี้ + VAT, แนบใบลดหนี้จาก Vendor, มุมมองตรวจสอบสำหรับบัญชี `ACC`)
- [x] **3C.3** สร้าง JS scripts สำหรับ Pre-fill จาก `mainCsId`/`sclNo`, Validate `DBN_QTY <= REJECT_QTY`, Submit Flow
- [x] **3C.4** Build assets ใน `form` (`npm run build`) และทดสอบเปิด/อนุมัติฟอร์มครบ Flow

---

## Phase 3D — `procurement` ปุ่มสร้าง `PUR-DBN` และแสดงประวัติ Debit Note

- **Repo:** `/Users/onthelock/my/php/src/procurement` *(Frontend)*
- **Dependencies:** Phase 2E, Phase 3B, Phase 3C
- **เป้าหมาย:** เชื่อมหน้าจอ Procurement ให้ Purchaser กดเปิดฟอร์ม `PUR-DBN` จาก `QA-SCL` ที่ Vendor ตอบเป็น Debit Note ได้ในคลิกเดียว

### Checklist
- [x] **3D.1** เพิ่มปุ่ม **`Create Debit Note (PUR-DBN)`** ในหน้า PO Detail (Tab `WH Receiving & Claims`) และ Modal Detail ของ `/receiving` (แสดงเฉพาะสิทธิ์ `debit_note:write` เมื่อ `QA-SCL` มีสถานะ `WAITING_DEBIT_NOTE`)
- [x] **3D.2** แสดงเลขที่ `PUR-DBN` + ยอดเดิม/ยอดหลังปรับลด (`Original Qty → Adjusted Qty`) ในตาราง Line Fulfillment ของ PO Detail
- [x] **3D.3** อัปเดต `assets/config/permissions-policy.json` และรัน `npm run build`

---

## Phase 4A — `api` เชื่อมต่อ WH System Adapter (เมื่อ WH System ศึกษาเสร็จ)

- **Repo:** `/Users/onthelock/my/php/src/api` *(Backend — NestJS)*
- **Dependencies:** Phase 1B + ข้อสรุปการเชื่อมต่อจากทีม WH System

### Checklist
- [x] **4A.1** ยืนยันรูปแบบการเชื่อมต่อของ WH System (Push `POST /pursys/receiving/wh-events` vs Pull DB Sync vs SCM ASN) — *(ยืนยัน Push Webhook `POST /pursys/receiving/wh-events` รองรับ `GOODS_RECEIVED` และ `HANDOVER_UPDATED`)*
- [x] **4A.2** เขียน `WhSystemAdapter` แปลงข้อมูลเข้า `NormalizedReceivingTx` และส่งเข้า `ReceivingIngestionService` (รองรับ `HANDOVER_UPDATED`: `ARRIVED_AT_WH` → `READY_FOR_ISSUE` → `ISSUED_TO_DEPT`)
- [x] **4A.3** *(Optional)* ผูกบันทึก `BUDGET_TRANSACTIONS` (`REF_DOC_TYPE = 'GR'`, `TX_TYPE = 'ACTUAL'`) สำหรับ Indirect PO ที่รับผ่าน WH System
- [x] **4A.4** เขียน Unit Test ใน `test/pursys/receiving/`

---

## Phase 4B — End-to-End Integration Testing & Production Cutover

- **Scope:** All Repos (`api`, `backend-scm`, `procurement`, `form`, `scm`, `itadmin`)

### Checklist
- [x] **4B.1 ทดสอบ E2E กรณีปกติ (Direct Product — AS400 `ITH`):** รับบางงวด → PO ค้างเปิด → `ITH` ถูกลบแถวเก่า (จำลอง Purge) → ยอดงวดแรกไม่หาย → รับงวดสุดท้ายครบ 100% → PO Auto-Close
- [x] **4B.2 ทดสอบ E2E กรณี QC Reject + Replacement:** รับ 100 → `QA-SCL` Reject 10 → `NetGoodQty = 90` (PO ไม่ปิด) → Vendor ตอบ Replacement ใน SCM → WH รับเพิ่ม 10 → `NetGoodQty = 100` → ปิดทั้ง `QA-SCL` และ PO
- [x] **4B.3 ทดสอบ E2E กรณี QC Reject + Debit Note:** รับ 100 → `QA-SCL` Reject 10 → Vendor ตอบ Debit Note ใน SCM → PUR ออก `PUR-DBN` ลด 10 → Approve + แจ้ง `ACC` → `ORDD_QTY` ลดเหลือ 90 → `NetGoodQty = 90/90 (100%)` → ปิดทั้ง `QA-SCL` และ PO
- [x] **4B.4 ทดสอบสิทธิ์ RBAC ทุกกลุ่ม (`admin`, `pur`, `pad`, `acc`, `wh`, `usr`, `viw`):** ยืนยัน `wh`/`usr`/`viw` ไม่เห็นราคา และ `usr` เห็นเฉพาะของแผนกตัวเอง (`DEPT`)
- [x] **4B.5 ตั้งค่า Cutover & Monitoring:** เปิด Cron Sync `AS400 ITH`, ตั้ง Alert เมื่อ Sync ค้าง > 2 ชม.

---

## ตัวอย่าง Prompt สำหรับแยกไปรันใน Chat ใหม่ (Copy-Paste ได้เลย)

```text
ดำเนินการพัฒนา Phase <ระบุรหัส เช่น 1B> ตามแผนงานใน
/Users/onthelock/my/php/src/procurement/docs/wh-receiving-roadmap.md

ข้อกำหนด:
1. ทำเฉพาะขอบเขตและ Repo ของ Phase <ระบุรหัส> เท่านั้น
2. ปฏิบัติตาม AGENTS.md ของ Repo นั้นอย่างเคร่งครัด
3. เมื่อทำแต่ละข้อเสร็จและทดสอบผ่านแล้ว ให้อัปเดตเครื่องหมาย [x] และตารางสรุปความคืบหน้าใน procurement/docs/wh-receiving-roadmap.md ด้วย
```
