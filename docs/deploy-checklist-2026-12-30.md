# Deployment Checklist — Procurement, IT Admin & SCM (2026-12-30)

> **คำเตือนสำคัญ:** ตรวจพบงานที่ทำเพิ่มใหม่ (Uncommitted) ใน 5 repositories (`api`, `backend-scm`, `form`, `procurement`, `scm`) — รวมถึงการเปลี่ยน `QC-SCL` → `QA-SCL`, ลบตาราง `QC_CLAIM_SLIPS` ออกจาก `PURSYS`, เพิ่ม Security/CSV Import ใน `backend-scm` และยกเครื่อง UI ใน `scm` **อย่าลืม Commit & Push อีกรอบก่อนไปที่ทำงาน**

---

## A. ภาพรวมแยกฝั่ง: เครื่อง Mac ที่บ้าน (MySQL) vs ที่ทำงาน (Oracle / MSSQL)

| สภาพแวดล้อม | Database | วัตถุประสงค์ / สคริปต์ที่ใช้ |
| :--- | :--- | :--- |
| **Mac ที่บ้าน (Local Dev)** | MySQL (`webform`, `docinv`, `pursys`, `amecscm`) | ใช้พัฒนาและทดสอบ logic — รันไฟล์ใน `sql/migrations/mysql/*`, `backend-scm/sql/migrations/mysql/*`, `20261230_claims_tables.sql` *(ไม่ต้องนำไปรันที่ทำงาน)* |
| **ที่ทำงาน — Test Env** | Oracle Test (`DOCINV`, `PURSYS`, `WEBFORM`, `WORKLOAD`, `AMECMFG`) + MSSQL Test (`AMECSCM`) | รัน Oracle/MSSQL DDL, ตั้ง `.env` ชี้ Test, deploy code, ทดสอบทุกหัวข้อให้ผ่านก่อน |
| **ที่ทำงาน — Production Env** | Oracle Prod + MSSQL Prod | รันเฉพาะสคริปต์และ config ที่ผ่าน Test แล้วเท่านั้น + เปิด scheduler (`AS400_ITH_SYNC_ENABLED`) หลัง verify `AMECMFG.ITH` ผ่าน |

### สิ่งที่ต้องทำบนเครื่อง Mac ที่บ้านก่อนออกไปทำงาน
- [ ] **Commit & Push งานที่เพิ่งทำเพิ่มใน 5 repos:**
  - [ ] `api` (`webform/is-dev`): เปลี่ยน `QC-SCL` → `QA-SCL`, ลบ `QC_CLAIM_SLIPS*` ออกจาก `PURSYS`, อัปเดต `receiving`, `debit-notes`, `wh-receiving-hub-migration.sql`, `phase0-webform-rbac-seed.sql`
  - [ ] `backend-scm` (`auth`): เพิ่ม `RolesGuard`, `vendor-scope.helper`, `orders-csv-import.scheduler`, `bulk-acknowledge-orders`, `query-asn`, security tests
  - [ ] `form` (`homepage`): เปลี่ยน `qaform/QC-SCL` → `qaform/QA-SCL` และอัปเดต `PUR-DBN`
  - [ ] `procurement` (`vendors`): อัปเดต `receiving` UI, `tab-receiving`, `permissions-checksheet.md`, `wh-receiving-roadmap.md`
  - [ ] `scm` (`tailwind`): ยกเครื่อง Portal UI & ESM (`Home`, `Orders`, `Orders Detail`, `Claim`, `CN`, `Drawing`, `Profile`, `Auth`, `AI_GUIDE.md`)
- [ ] ตรวจสอบ `@amec/webasset` ว่า publish เวอร์ชันที่มี app-level permissions แล้ว (`procurement` commit `8f672a8`)
- [ ] ตรวจสอบ `backend-scm/package.json` (มีการแก้ dependency ล่าสุด → ที่ทำงานต้องรัน `npm install`)

---

## B. Checklist แยกตามหัวข้อระบบ (เช็กทั้ง Test และ Production)

### หมวด 1: IT Admin & Workload (`itadmin` + `api` + `form`)

#### 1.1 ปริ้น ID Tag (`api` + `itadmin`)
- **สิ่งที่ทำ:** Daily print report templates สำหรับ AMEC ID Tag (`api` commit `a7f7fec6`, `c626e733`), ตาราง `WORKLOAD.IDTAGS_FILES`, `IDTAGS_ORDERS`, `IDTAGS_PAGES`
- **SQL (Oracle — Schema `WORKLOAD`):** `itadmin/files/IDTAGS_FILES.sql`, `IDTAGS_orders.sql`, `IDTAGS_pages.sql`
- [ ] `[TEST]` ตรวจ/รัน Oracle DDL ตาราง `IDTAGS_*` + ทดสอบปริ้นรายงาน ID Tag ประจำวัน
- [ ] `[PROD]` ตรวจ/รัน Oracle DDL ตาราง `IDTAGS_*` + ทดสอบปริ้นรายงาน ID Tag ประจำวัน

#### 1.2 ปริ้น PIS (`api` + `itadmin`)
- **สิ่งที่ทำ:** Daily print report templates สำหรับ PIS (`api` commit `a7f7fec6`), ตาราง `WORKLOAD.PIS_FILES`, `PIS_PAGES` (`itadmin` commit `0e2255c`)
- **SQL (Oracle — Schema `WORKLOAD`):** `itadmin/files/pis_pages.sql` (และ `PIS_FILES`)
- [ ] `[TEST]` ตรวจ/รัน Oracle DDL ตาราง `PIS_FILES`, `PIS_PAGES` + ทดสอบปริ้นรายงาน PIS ประจำวัน
- [ ] `[PROD]` ตรวจ/รัน Oracle DDL ตาราง `PIS_FILES`, `PIS_PAGES` + ทดสอบปริ้นรายงาน PIS ประจำวัน

#### 1.3 งาน Annual Plan, IS-DEV & Completion Gates (`itadmin` + `api` + `form`)
- **สิ่งที่ทำ:**
  - Annual Development Status Report, Developer Workload Report, Program Master (`api/sql/docinv_program_master.sql`)
  - IS-DEV: Approver แก้ plan year ได้, Pending approvals check ก่อนสร้าง `FORM-1`/`IS-DEV`, Auto-complete `IS-DEV` เมื่อ Completion Gates (`IS-SPEC`, `IS-UAT`, `IS-RLS`) ผ่านครบ (`api` commit `1cf63523`, `2050f42a`)
  - **จุดระวัง Oracle:** ไฟล์ `api/sql/migrations/mysql/012_add_confirm_sheet_no_to_isdev_developer.sql` **ไม่มีไฟล์ในโฟลเดอร์ `oracle/`** ต้องรันคำสั่งนี้เพิ่มเองบน Oracle: `ALTER TABLE WEBFORM.ISDEV_DEVELOPER ADD (CONFIRM_SHEET_NO VARCHAR2(100));`
- **SQL (Oracle):** `api/sql/docinv_program_master.sql`, `api/docs/IS_COMPLETION_GATES.sql`, `itadmin/files/database/check_is_dev_schema_oracle.sql`
- [ ] `[TEST]` รัน Oracle DDL (`PROGRAM_MST`, `IS_COMPLETION_GATES`, `CONFIRM_SHEET_NO`) + ทดสอบหน้า Annual Plan, Workload Report และ auto-complete `IS-DEV`
- [ ] `[PROD]` รัน Oracle DDL (`PROGRAM_MST`, `IS_COMPLETION_GATES`, `CONFIRM_SHEET_NO`) + ทดสอบหน้า Annual Plan และ `IS-DEV`

#### 1.4 งาน Special Project (`itadmin` + `api`)
- **สิ่งที่ทำ:** Annual planning, Task breakdown, Task Items & PICs, Work Log, Bulk Import Task จาก Excel, ปรับ column type เป็น decimal (`api` commit `56113264`, `17bed8a9`, `ea7c9797`; `itadmin` commit `75e6d42`, `7d76683`, `cba14a8`)
- **SQL (Oracle — Schema `DOCINV`):** `api/sql/docinv_special_project.sql`
- [ ] `[TEST]` รัน `docinv_special_project.sql` + ทดสอบสร้างโปรเจกต์, นำเข้า Excel, อัปเดต progress & work log
- [ ] `[PROD]` รัน `docinv_special_project.sql` + ทดสอบหน้า Special Project

#### 1.5 งาน Routine Work & Quick Support Log / Support Ticket (`itadmin` + `api`)
- **สิ่งที่ทำ:** Routine Task Master & Check-in Logs + Support Ticket (Phone/Email/Walk-in/Chat) (`api` commit `1cf63523`, `c626e733`; `itadmin` commit `fb9dc60`, `d49460b`, `1b2ae65`)
- **SQL (Oracle — Schema `DOCINV`):** `api/sql/docinv_routine_work.sql`, `api/sql/docinv_support_ticket.sql`
- [ ] `[TEST]` รัน `docinv_routine_work.sql` + `docinv_support_ticket.sql` + ทดสอบบันทึกงาน Routine และ Support Ticket
- [ ] `[PROD]` รัน `docinv_routine_work.sql` + `docinv_support_ticket.sql` + ทดสอบหน้า Routine & Support

#### 1.6 งาน IS-MO (Support & Maintenance Requests) (`form` + `itadmin` + `api`)
- **สิ่งที่ทำ:** ฟอร์ม `IS-MO` พร้อม Step 01 Schedule Assignment และหน้าดูใน Workload (`api` commit `2f5123b9`; `form` commit `483d48ef`, `6b6a6966`; `itadmin` commit `7cade50`)
- **จุดระวัง:** ตรวจ `form` controller ของ `IS-MO` ว่าปิด debug mode แล้ว (commit `702a2e69` เคยเปิด debug mode ไว้)
- [ ] `[TEST]` ตรวจ `FORMMST`/`FLOWMST` ของ `IS-MO` + ปิด debug mode + ทดสอบสร้างและ assign schedule
- [ ] `[PROD]` ตรวจ `FORMMST`/`FLOWMST` ของ `IS-MO` + ยืนยันปิด debug mode + smoke test

#### 1.7 งาน App-Level Permissions / RBAC (`itadmin` + `api` + `procurement`)
- **สิ่งที่ทำ:** ตารางสิทธิ์ระดับปุ่ม/เมนู (`DOCINV.APP_PERMISSIONS*`), `PermissionGuard`, หน้าจัดการสิทธิ์ใน IT Admin (Catalog / Groups / Users)
- **SQL (Oracle — Schema `DOCINV`):** `api/sql/docinv/app-permissions-migration.sql` + ส่วน DOCINV RBAC ใน `api/sql/pursys/phase0-webform-rbac-seed.sql`
- [ ] `[TEST]` รัน `app-permissions-migration.sql` + seed RBAC (`APP_ID = 35`) + ทดสอบหน้า App Permissions ใน IT Admin
- [ ] `[PROD]` รัน `app-permissions-migration.sql` + seed RBAC (`APP_ID = 35`) + ตรวจสิทธิ์ผู้ใช้จริง

#### 1.8 งาน Webform IS อื่น ๆ (`FORM-2`, `FORM-3`, `FORM-4`, `IS-PUR`) (`form` + `api`)
- **สิ่งที่ทำ:** `FORM-2` checklist & approval flow, `FORM-3` task progress, `FORM-4` Actual Benefit & Project Cost Summary view, `IS-PUR` ขอสิทธิ์เข้าใช้งาน Procurement + อีเมลแจ้งผล (`is-pur-approved.mjml.hbs`)
- **SQL (Oracle — Schema `WEBFORM`):** `api/sql/migrations/oracle/003`–`009`, `013`–`014`, `api/src/webform/isform/is-pur/sql/ISPUR_REQUEST.sql`
- [ ] `[TEST]` รัน Oracle DDL (`FORM-2/3/4`, `ISPUR_REQUEST`) + ตรวจ `FORMMST`/`FLOWMST` + ทดสอบอนุมัติ `IS-PUR`
- [ ] `[PROD]` รัน Oracle DDL (`FORM-2/3/4`, `ISPUR_REQUEST`) + ตรวจ `FORMMST`/`FLOWMST` + ทดสอบ `IS-PUR`

---

### หมวด 2: Procurement (`procurement` + `api` + `form`)

#### 2.1 Categories, Products & Quotations (Master + OCR + Multi-Vendor + Owners)
- **สิ่งที่ทำ:** Category `OWNERS` multi-level org scoping, Product ETL, Quotation `CREATED_BY`/`DEPT_CODE`, Multi-vendor per line item, Quotation Document Parsing & Matching (`api` commit `85d5515d`)
- **SQL (Oracle — Schema `PURSYS`):** `categories-owners-migration.sql`, `quotations-owner-migration.sql`, `multi-vendor-quotation-pr-migration.sql`
- [ ] `[TEST]` รัน Oracle ALTER ทั้ง 3 ไฟล์ + ทดสอบ Categories/Products/Quotations และ OCR parse
- [ ] `[PROD]` รัน Oracle ALTER ทั้ง 3 ไฟล์ + ทดสอบหน้า Categories/Products/Quotations

#### 2.2 Budget Management (`IEBGP`)
- **สิ่งที่ทำ:** Budget core tables + `IEBGP` form payload builder & views (`api` commit `e1804e99`; `procurement` commit `bd0f3a5`, `d1ec5ab`, `b69c46d`)
- **SQL (Oracle):** `api/sql/migrations/oracle/010_create_budget_core_tables.sql`, `011_create_iebgp_form_tables.sql`
- [ ] `[TEST]` รัน Oracle DDL `010`–`011` + ทดสอบหน้า Budget Management & IEBGP
- [ ] `[PROD]` รัน Oracle DDL `010`–`011` + ทดสอบหน้า Budget Management & IEBGP

#### 2.3 Purchase Requisition (`PUR-PR`) & Purchaser Mapping
- **สิ่งที่ทำ:** PR workflow (`PUR-PR`), `BUDGET_REQ_FORM_NO` (บังคับเมื่อ >= 100,000 THB), Multi-vendor PR items, Purchaser mapping (`procurement` commit `9e32ec7`)
- **SQL (Oracle):** `api/sql/migrations/oracle/015`–`017`, `api/sql/pursys/pr-budget-req-form-migration.sql`
- [ ] `[TEST]` รัน Oracle DDL `015`–`017` + `pr-budget-req-form-migration.sql` + ทดสอบ flow `PUR-PR` → สร้าง PO ใน `backend-scm`
- [ ] `[PROD]` รัน Oracle DDL `015`–`017` + `pr-budget-req-form-migration.sql` + ทดสอบ `PUR-PR`

#### 2.4 WH Receiving Hub & PO Fulfillment (`procurement` + `api` + `backend-scm`)
- **สิ่งที่ทำ:** `PO_RECEIVING_TRANSACTIONS` (append-only ledger), `PO_RECEIVING_SYNC_WATERMARKS`, `AS400 ITH` adapter (`datacenter/ith`), `WH_SYSTEM` adapter, PO Detail `tab-receiving`, หน้า `Receiving`
- **SQL (Oracle — Schema `PURSYS`):** `api/sql/pursys/phase0-ith-verification.sql` (verify ก่อน!), `api/sql/pursys/wh-receiving-hub-migration.sql`
- [ ] `[TEST]` รัน `phase0-ith-verification.sql` บน `AMECMFG.ITH` + รัน `wh-receiving-hub-migration.sql` + ทดสอบ manual sync (ตั้ง `AS400_ITH_SYNC_ENABLED=false` ก่อน แล้วค่อยเปิด `true`)
- [ ] `[PROD]` รัน `wh-receiving-hub-migration.sql` + ตรวจ manual sync ผ่านก่อนเปิด `AS400_ITH_SYNC_ENABLED=true`

#### 2.5 QA Claim Slips (`QA-SCL`) & Purchase Debit Notes (`PUR-DBN`)
- **สิ่งที่ทำ (อัปเดตล่าสุด!):** เปลี่ยนชื่อจาก `QC-SCL` เป็น **`QA-SCL`** และลบตาราง `QC_CLAIM_SLIPS*` ออกจาก `PURSYS` (ให้ `api` ยิงตรงเข้า `backend-scm` แทน), เพิ่ม `PUR-DBN` (`PUR_DEBIT_NOTES*`) + ปรับยอด PO + แจ้งเตือนบัญชี (`ACC_NOTIFY_EMAIL`)
- **SQL (Oracle):** `wh-receiving-hub-migration.sql` (ส่วน `PUR_DEBIT_NOTES*`), `phase0-webform-rbac-seed.sql` (ตรวจ `FORMMST`/`FLOWMST` ให้เป็น `QA-SCL` และ `PUR-DBN` ด้วย Oracle syntax)
- [ ] `[TEST]` รัน Oracle DDL & Seed (`QA-SCL`, `PUR-DBN`) + ทดสอบ `QA-SCL` → `backend-scm` และ `PUR-DBN` → ปรับยอด PO + เมล ACC
- [ ] `[PROD]` รัน Oracle DDL & Seed (`QA-SCL`, `PUR-DBN`) + smoke test

#### 2.6 Vendor User Requests (`PUR-VUSR`) & Customs Declaration OCR
- **สิ่งที่ทำ:** ฟอร์ม `PUR-VUSR` sync เข้า `SCM.USERS`, Customs Declaration Parsing & OCR template (`api` commit `3952a81b`)
- **SQL (Oracle):** `api/sql/pursys/vendor-user-requests-migration.sql`
- [ ] `[TEST]` รัน `vendor-user-requests-migration.sql` + ทดสอบ `PUR-VUSR` → `SCM.USERS` และ Customs OCR
- [ ] `[PROD]` รัน `vendor-user-requests-migration.sql` + smoke test

---

### หมวด 3: SCM Supplier Portal & Backend (`backend-scm` + `scm`)

#### 3.1 Auth, Security, RBAC & Vendor Scope (`backend-scm` + `scm`)
- **สิ่งที่ทำ:** Server-side login lockout, Reset password flow, `RolesGuard`, `vendor-scope.helper` (กัน IDOR ข้าม vendor), `InternalApiKeyGuard`
- [ ] `[TEST]` ตรวจ `INTERNAL_API_KEY` ให้ตรงกันระหว่าง `api` ↔ `backend-scm` + ทดสอบ login/lockout/vendor isolation
- [ ] `[PROD]` ตั้ง `INTERNAL_API_KEY` ชุด Production (ห้ามใช้ค่า dev) + ทดสอบ login & API key guard

#### 3.2 Purchase Orders, ASN, Bulk Acknowledge & CSV Import Scheduler (`backend-scm` + `scm`)
- **สิ่งที่ทำ:** PO Fulfillment sync (create from PR, receive sync, close/reopen, debit note adjust), Bulk Acknowledge Orders, ASN Query, **Orders CSV Import Scheduler**, ยกเครื่องหน้า `Orders` & `Orders Detail` เป็น ESM
- **SQL (MSSQL — `AMECSCM`):** `backend-scm/sql/migrations/mssql/001` ถึง `005_alter_orders_closed_columns.sql`
- [ ] `[TEST]` รัน MSSQL migrations `001`–`005` + ทดสอบ PO Detail, Bulk Acknowledge, ASN และ CSV Import Scheduler
- [ ] `[PROD]` รัน MSSQL migrations `001`–`005` + ตรวจ path/cron ของ CSV Import Scheduler

#### 3.3 Claims Module & Portal UI Overhaul (`backend-scm` + `scm`)
- **สิ่งที่ทำ:** Claims API (`publish` / `vendor respond` / `close`), ยกเครื่อง UI & ESM หน้า `Home`, `Claim` (List & Detail), `CN`, `Drawing`, `Profile`
- [ ] `[TEST]` ตรวจตาราง `CLAIM_*` บน MSSQL Test + ทดสอบเปิดหน้า `Home`, `Orders`, `Claim Detail`, `CN`, `Drawing`, `Profile`
- [ ] `[PROD]` ตรวจตาราง `CLAIM_*` บน MSSQL Prod + smoke test ทุกหน้าใน SCM Portal

---

## C. Environment Variables (`.env`) & Build Commands (ทำทั้ง Test และ Prod)

### `.env` ที่ต้องตรวจ/เพิ่ม

| Repo | ตัวแปร `.env` | หมายเหตุ |
| :--- | :--- | :--- |
| `api` | `INTERNAL_API_KEY` | ต้องตรงกับ `backend-scm` (แยกค่า Test / Prod) |
| `api` | `SCM_API_URL` | URL ของ `backend-scm` (Test / Prod) |
| `api` | `AS400_ITH_SYNC_ENABLED` | ตั้ง `false` ก่อนจนกว่าจะ verify `AMECMFG.ITH` ผ่าน |
| `api` | `AS400_SYNC_ALERT_EMAIL` | อีเมลแจ้งเตือนเมื่อ AS400 sync error |
| `api` | `ACC_NOTIFY_EMAIL` / `MAIL_ACC` | อีเมลแจ้งเตือนบัญชีสำหรับ `PUR-DBN` |
| `api` | `PROCUREMENT_APP_ID=35`, `PROCUREMENT_URL` | ใช้ในเมลแจ้งผลอนุมัติ `IS-PUR` |
| `backend-scm` | `INTERNAL_API_KEY` | ต้องตรงกับ `api` |
| `backend-scm` | `AMEC_API_URL` (หรือ `PURSYS_API_URL`) | URL ของ `api` (Test / Prod) |
| `backend-scm` | `FRONTEND_URL` | URL ของหน้าเว็บ `scm` (Test / Prod) |

### ลำดับ Build & Deploy ราย Repo

- [ ] **`api`** (`webform/is-dev`): `git pull` → `npm install` → `npm run build` → restart service (`[TEST]` / `[PROD]`)
- [ ] **`backend-scm`** (`auth`): `git pull` → `npm install` → `npm test` → `npm run build` → restart service (`[TEST]` / `[PROD]`)
- [ ] **`form`** (`homepage`): `git pull` → `npm run build` (CSS + JS → `assets/dist/`) → deploy (`[TEST]` / `[PROD]`)
- [ ] **`itadmin`** (`develop`): `git pull` → `npm run build` → deploy (`[TEST]` / `[PROD]`)
- [ ] **`procurement`** (`vendors`): `git pull` → `npm run build` → deploy + `assets/config/permissions-policy.json` (`[TEST]` / `[PROD]`)
- [ ] **`scm`** (`tailwind`): `git pull` → `npm run build` (CSS + JS ใหม่ของ `home`, `claim`, `orders-detail`) → deploy (`[TEST]` / `[PROD]`)
