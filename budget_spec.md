# Budget Management & Planning System Specification

**Version:** 1.6  
**Last Updated:** 2026-12-20  
**Status:** ✅ Requirements Complete (with Frontend Sitemap, `IEIBR_` Key Structure & Report Visibility Rules)

---

## 1. ภาพรวมระบบและเป้าหมาย (System Overview & Objectives)
ระบบจัดการและวางแผนงบประมาณของบริษัท (Enterprise Budget Planning & Management System) เพื่อรองรับการวางแผนงบประมาณระยะกลาง 5 ปี การทบทวนงบประมาณระหว่างปี การวางแผนกระแสเงินสดจ่าย (Payment Plan) สำหรับฝ่ายบัญชี และการติดตามควบคุมการใช้งบประมาณร่วมกับระบบจัดซื้อ โดยมีขอบเขตความสามารถหลักดังนี้:
- วางแผนงบประมาณล่วงหน้า 5 ปีงบประมาณ รวมปีปัจจุบัน (`Y0` ถึง `Y4`)
- รองรับระดับความละเอียดของแผนที่แตกต่างกันตามระยะเวลา (Progressive Granularity)
- รองรับการวางแผน **2 มิติ** ในปีที่ลงรายเดือน (`Y0`, `Y1`) ได้แก่ **แผนการใช้งบ/เปิด PR-PO (Budget Plan)** และ **แผนการจ่ายเงิน (Payment Plan)** โดยคำนวณอัตโนมัติตาม Payment Offset / Credit Term และปรับแก้เองได้ เพื่อช่วยฝ่ายบัญชีวางแผนสำรองเงินสด
- รองรับรอบการจัดทำและทบทวนงบประมาณปีละ 3 รอบ (`OB`, `MYR`, `FYR`) พร้อมเก็บ Snapshot เปรียบเทียบย้อนหลัง
- รองรับหมวดหมู่งบประมาณแบบลำดับชั้น (รหัส 2 หลัก + หมวดย่อยไม่จำกัดชั้น) ที่แต่ละแผนกจัดการเองได้ และฝ่ายบัญชีผูกกับรหัสบัญชีกลาง (GL Account) แบบ `N:1`
- รองรับทั้งหมวดหมู่เฉพาะแผนก, หมวดหมู่มาตรฐานที่ใช้ร่วมกัน (Shared Category Definition) และงบกองกลางที่ใช้ร่วมกันข้ามแผนก (Shared Pool)
- เชื่อมสายการอนุมัติผ่านระบบ **Documents Form** (`@amec/webasset`) โดยแยกเก็บข้อมูลฟอร์มอนุมัติงบประมาณในกลุ่มตาราง Prefix **`IEIBR_`** (ใช้ Composite Key 5 ฟิลด์: `nno`, `vorgno`, `cyear`, `cyear2`, `runno`) และเชื่อมการจอง/ตัดงบกับระบบจัดซื้อ (**PR/PO**)
- รองรับการ Import/Export Excel และรายงานวิเคราะห์งบประมาณครบทุกมิติ

---

## 2. โครงสร้างเวลาและความละเอียดของแผน (Planning Horizon & Granularity)

### 2.1 รอบปีบัญชีและกรอบเวลา (Fiscal Year & Horizon)
- **รอบปีบัญชี (Fiscal Year):** เมษายน – มีนาคม (Apr – Mar)
  - เดือนที่ 1 = เมษายน (Apr), เดือนที่ 2 = พฤษภาคม (May), ..., เดือนที่ 12 = มีนาคม (Mar)
- **ระยะเวลาการวางแผน (Planning Horizon):** **5 ปีรวมปีปัจจุบัน (`Y0` – `Y4`)**
  - `Y0`: ปีงบประมาณปัจจุบัน (Current Fiscal Year)
  - `Y1`: ปีงบประมาณถัดไป (Next Fiscal Year)
  - `Y2` – `Y4`: ปีงบประมาณที่ 3 ถึง 5

### 2.2 ระดับความละเอียดในแต่ละปี (Progressive Granularity)
| ช่วงปี | ระดับความละเอียดด้านเวลา | รายละเอียดการกรอกข้อมูล |
| :--- | :--- | :--- |
| **Y0 (ปีปัจจุบัน)** | รายเดือน (12 เดือน: เม.ย.–มี.ค.) | ระบุ **แผนการใช้งบ (PR/PO)** รายเดือน พร้อมคำนวณ **แผนการจ่ายเงิน (Payment Plan)** อัตโนมัติและปรับแก้ได้ |
| **Y1 (ปีถัดไป)** | รายเดือน (12 เดือน: เม.ย.–มี.ค.) | ระบุ **แผนการใช้งบ (PR/PO)** รายเดือน พร้อมคำนวณ **แผนการจ่ายเงิน (Payment Plan)** อัตโนมัติและปรับแก้ได้ |
| **Y2 – Y4 (อีก 3 ปีถัดไป)** | รายปี (Annual Total) | ระบุเป็นยอดรวมทั้งปีแยกตามหมวดย่อย |

### 2.3 แผนการจ่ายเงินเพื่อการสำรองเงินสด (Payment Plan / Cash Flow Forecast)
- แยกข้อมูล **เดือนที่ใช้งบ/เปิด PR-PO (Budget Usage Month)** ออกจาก **เดือนที่คาดว่าจะจ่ายเงินจริง (Payment Month)**
  - ตัวอย่าง: วางแผนเปิด PR/PO ในเดือนที่ 3 แต่กำหนดจ่ายเงินจริงอยู่ในเดือนที่ 4 หรือเดือนที่ 5 (รวมถึงรองรับกรณีเปิด PR/PO ปลายปีบัญชี เช่น มี.ค. แต่จ่ายเงินข้ามไปต้นปีบัญชีถัดไป เม.ย.–พ.ค.)
- **กลไกการคำนวณและแก้ไข (Auto-Offset + Manual Override):**
  - ผู้ใช้งานกำหนด **Credit Term / Payment Offset** (เช่น `+0 เดือน`, `+1 เดือน`, `+2 เดือน` หรือ 30/60 วัน) เพื่อให้ระบบคำนวณเลื่อนเดือนจ่ายเงินให้อัตโนมัติ (รองรับการข้ามปีงบประมาณ)
  - ผู้ใช้งานสามารถ **ปรับแก้ไขยอด/เดือนจ่ายเงินเอง (Manual Override)** ได้ในกรณีที่มีเงื่อนไขพิเศษหรือแบ่งจ่ายหลายงวด
- **วัตถุประสงค์:** ให้ฝ่ายบัญชีสามารถดูประมาณการกระแสเงินสดจ่าย (Cash Outflow) รายเดือนเพื่อวางแผนสำรองเงินได้อย่างแม่นยำ โดยไม่กระทบการคุมงบประมาณตามเดือนที่เปิด PR/PO

### 2.4 รอบการจัดทำและทบทวนงบประมาณ (Budget Review Cycles)
แต่ละปีงบประมาณมีรอบการจัดทำและทบทวน **3 รอบ**:

| รอบ | ชื่อเต็ม | ช่วงเวลาจัดทำ | ขอบเขตปีที่แก้ไขได้ | กฎการจัดการข้อมูล |
| :--- | :--- | :--- | :--- | :--- |
| **OB** | Original Budget | มกราคม – มีนาคม (ก่อนเริ่มปีบัญชี เม.ย.) | **Y0 – Y4 (ครบทั้ง 5 ปี)** | จัดทำแผนตั้งต้นล่วงหน้า รองรับการ Roll-over จากแผน OB ปีก่อนมาเป็น Draft และแก้ไขได้ทุกปี |
| **MYR** | Mid-Year Review | มิถุนายน – กรกฎาคม (เดือน 6–7) | **Y0 เท่านั้น** | Lock เดือนที่ผ่านมาเป็นยอดใช้จริง (Actual) แก้ไขได้เฉพาะเดือนที่เหลือของปี (Forecast) |
| **FYR** | Full-Year Review | ตุลาคม – พฤศจิกายน (เดือน 10–11) | **Y0 เท่านั้น** | Lock เดือนที่ผ่านมาเป็นยอดใช้จริง (Actual) แก้ไขได้เฉพาะเดือนที่เหลือของปี (Forecast) |

- **Snapshot & Versioning:** บันทึก Snapshot แยกทุกรอบ (`OB`, `MYR`, `FYR`) เมื่อได้รับอนุมัติ เพื่อใช้เปรียบเทียบย้อนหลัง (`OB` vs. `MYR` vs. `FYR` vs. `Actual`)
- **Annual Roll-over (เมื่อเปิดรอบ OB ปีงบประมาณใหม่):** ดึงข้อมูลจากแผน `OB` ของปีก่อนมาเป็นค่าตั้งต้น (Draft) ดังนี้:
  - `Y0` ใหม่ (รายเดือน) ← ยกยอดรายเดือนมาจาก `Y1` ของ OB ปีก่อน
  - `Y1` ใหม่ (รายเดือน) ← แสดงยอดรวมรายปีจาก `Y2` ของ OB ปีก่อนเป็น **ตัวเลขอ้างอิง (Reference Total)** เพื่อให้ผู้ใช้งานกระจายลงรายเดือนเอง
  - `Y2` ใหม่ (รายปี) ← ยกยอดรายปีมาจาก `Y3` ของ OB ปีก่อน
  - `Y3` ใหม่ (รายปี) ← ยกยอดรายปีมาจาก `Y4` ของ OB ปีก่อน
  - `Y4` ใหม่ (รายปี) ← ค่าตั้งต้น 0 / ว่าง ให้ผู้ใช้งานกรอกใหม่

---

## 3. โครงสร้างองค์กรและหมวดหมู่งบประมาณ (Organization & Budget Categories)

### 3.1 โครงสร้างหน่วยงาน (Organization Hierarchy)
โครงสร้างองค์กร 3 ระดับ:
1. **ฝ่าย (Division)**
2. **แผนก (Department)**
3. **Cost Center**

### 3.2 ประเภทและโครงสร้างหมวดหมู่งบประมาณ (Budget Types & Category Tree)
- **ประเภทหลัก (Main Budget Type):** รหัสตัวอักษร/ตัวเลข **2 หลัก** เช่น `10`, `20`, `30`, ... (จัดการ Master โดยฝ่ายบัญชี)
- **หมวดย่อย (Sub-Categories):**
  - แตกเป็นโครงสร้างลำดับชั้นแบบ **Tree ไม่จำกัดชั้น** (Unlimited Depth) ใต้แต่ละประเภทหลัก
  - **สิทธิ์การจัดการหมวดย่อย:** แต่ละแผนกสามารถสร้าง แก้ไข และจัดการหมวดย่อยเฉพาะของแผนกตนเองได้โดยตรง (Department Self-Service)
- **ระดับการกรอกตัวเลขงบประมาณ (Budget Input Level):**
  - กรอกตัวเลขได้เฉพาะ **หมวดย่อยล่างสุด (Leaf Node)** เท่านั้น
  - ระบบคำนวณรวมยอด (Auto-Rollup / Sum) ขึ้นไปหาหมวดแม่และรหัสประเภทหลัก 2 หลักให้อัตโนมัติ
- **การผูกบัญชีกลาง (GL Account Mapping):**
  - ความสัมพันธ์แบบ **N:1** (หลายหมวดย่อยสามารถผูกรวมเข้ากับรหัสบัญชีกลาง GL Account เดียวกันได้)
  - **สิทธิ์การจัดการ GL:** สงวนสิทธิ์เฉพาะ **ฝ่ายบัญชี (Accounting)** เป็นผู้จัดการและผูก GL Account เท่านั้น

### 3.3 กลไกหมวดหมู่ที่ใช้ร่วมกัน (Shared Categories)
รองรับ 2 รูปแบบควบคู่กัน:
1. **Shared Pool (งบกองกลาง):**
   - มีหน่วยงานเจ้าของงบ (Pool Owner) เป็นผู้ตั้งแผนงบประมาณก้อนกลาง
   - **สิทธิ์การใช้งาน:** เปิดให้ **ทุกแผนก / Cost Center** สามารถดึงงบจาก Shared Pool ไปใช้ได้
   - **การบันทึกผู้เบิกใช้จริง (Consumer Tracking):** ทุกครั้งที่มีการจอง/ตัดงบจาก Shared Pool ระบบต้องบันทึกหน่วยงานผู้ใช้จริง (Consumer Division / Department / Cost Center และผู้ทำรายการ) เพื่อใช้ออกรายงานสรุปการใช้งานแยกตามผู้เบิกใช้
2. **Shared Category Definition (Master Data ร่วมกัน):**
   - แชร์โครงสร้าง/ชื่อหมวดหมู่กลางเดียวกันให้หลายแผนกเลือกใช้งานได้ แต่วงเงินงบประมาณแยกอิสระของแต่ละแผนก/Cost Center

---

## 4. กระบวนการจัดทำและอนุมัติงบประมาณ (Budgeting Workflow & Approval)
- **สายการอนุมัติ (Approval Flow):** เชื่อมต่อและใช้งานร่วมกับระบบ **Documents Form** (สร้างฟอร์มและวิ่งสายอนุมัติผ่าน `@amec/webasset`) ไม่สร้าง Approval Engine แยกใหม่
- **การแยกเก็บข้อมูลฟอร์มอนุมัติ (`IEIBR_` Prefix & 5-Field Composite Key):**
  - เมื่อสร้างฟอร์มขออนุมัติงบประมาณ (Approved Budget Form) ให้แยกเก็บข้อมูลของฟอร์ม (Header / รายการคำขอ / แผนจ่ายเงินตามรอบการอนุมัติ) ลงในกลุ่มตารางที่ใช้ Prefix **`IEIBR_`** (แยกออกจากตาราง Master / Active Budget หลัก)
  - ตารางในกลุ่ม `IEIBR_*` ใช้ **Composite Key หลัก 5 ฟิลด์** ตามมาตรฐาน Documents Form ได้แก่:
    1. `nno`
    2. `vorgno`
    3. `cyear`
    4. `cyear2`
    5. `runno`
  - **การอัปเดตลงตารางจริง (Publish on Approval):** ข้อมูลจะถูกอัปเดต/บันทึกลงตารางจริง (`BUDGET_PLAN`, `BUDGET_LINE`, `BUDGET_PAYMENT_PLAN`) และสร้าง Snapshot ของรอบนั้น **เฉพาะเมื่อฟอร์มใน `IEIBR_*` ได้รับอนุมัติครบถ้วน (`Approved`) แล้วเท่านั้น** โดยอ้างอิงกลับไปยัง Composite Key 5 ฟิลด์ของฟอร์มต้นทาง
- **สถานะเอกสาร:** อ้างอิงสถานะจาก Documents Form (`Draft` → `Submitted / In Review` → `Approved (Locked)` หรือ `Rejected`)

---

## 5. การควบคุมและติดตามการใช้งบประมาณ (Budget Control & Tracking)

### 5.1 การติดตามยอดจองงบและยอดใช้จริง (Commitment & Actual Tracking)
- เชื่อมต่อโดยตรงกับ **ระบบจัดซื้อ (Procurement: PR / PO)**:
  - **Commitment (ยอดจองงบ):** ตัดจองงบเมื่อมีการสร้าง/อนุมัติเอกสาร PR/PO (และคืนยอดอัตโนมัติเมื่อเอกสารยกเลิกหรือปรับลดจำนวน/ราคา)
  - **Actual (ยอดใช้จริง):** รับรู้ยอดใช้จริงเมื่อมีการรับสินค้า/บริการหรือตั้งหนี้ (GR/Invoice) พร้อมล้างยอด Commitment ที่เกี่ยวข้อง
  - **Available Budget (งบคงเหลือ):** `Budget - Commitment - Actual`

### 5.2 รูปแบบการควบคุมวงเงิน (Budget Control Rules)
- **Control Mode:** **Warning Mode (Soft Control)** — แจ้งเตือนเมื่อยอด PR/PO เกินวงเงินงบประมาณ แต่ยังอนุญาตให้ทำรายการต่อได้
- **เกณฑ์ช่วงเวลาที่ใช้ตรวจสอบ:** เปรียบเทียบกับ **งบสะสม YTD (Year-to-Date)** ตั้งแต่ต้นปีบัญชี (เม.ย.) จนถึงเดือนที่ทำรายการ (อ้างอิงตามแผนการใช้งบ PR/PO)
- **การปรับปรุงงบระหว่างปี:** **ไม่มี** ฟังก์ชันโอนงบ (Budget Transfer) หรือขอเพิ่มงบพิเศษ (Supplement) ระหว่างปี การปรับแผนทั้งหมดดำเนินการผ่านรอบ **MYR** และ **FYR** เท่านั้น

---

## 6. สกุลเงิน สิทธิ์ผู้ใช้งาน และการเชื่อมต่อระบบ (Currency, Roles & Integrations)

### 6.1 สกุลเงิน (Currency)
- ใช้ **THB (บาท)** เป็นสกุลเงินหลักเพียงสกุลเดียวในการวางแผนและบริหารงบประมาณ
- กรณีเอกสาร PR/PO เป็นสกุลเงินต่างประเทศ ให้แปลงเป็นเงินบาท (THB) ตามอัตราแลกเปลี่ยนที่ระบุในเอกสาร PR/PO เพื่อนำมาตัดยอด Commitment/Actual

### 6.2 ตารางสิทธิ์ผู้ใช้งาน (Roles & Permissions Matrix)
| บทบาท (Role) | ขอบเขตการมองเห็น | สิทธิ์การใช้งานหลัก |
| :--- | :--- | :--- |
| **แผนก / Cost Center** | เฉพาะแผนก/Cost Center ตนเอง + ยอดคงเหลือ Shared Pool | สร้าง/แก้ไขหมวดย่อยของแผนกตนเอง, กรอกแผนงบและแผนจ่ายเงิน (UI / Excel Import), ส่งอนุมัติรอบ OB/MYR/FYR |
| **ระดับฝ่าย (Division)** | ทุกแผนก/Cost Center ภายใต้ฝ่ายของตนเอง | ดูภาพรวมแผนงบประมาณ, ติดตามผลการใช้จ่าย และออกรายงานระดับฝ่าย |
| **ฝ่ายบัญชี (Accounting)** | ทั้งบริษัท | จัดการ Master ประเภทหลัก 2 หลัก, Shared Category Definition, ผูก GL Account (`N:1`), เปิด-ปิดรอบ OB/MYR/FYR, ดูแผนการจ่ายเงิน (Cash Flow), กด Preview ยอด `In Review` ในรายงาน และออกรายงานทั้งบริษัท |
| **ผู้บริหาร (Management)** | ทั้งบริษัท | ดูภาพรวม Dashboard, กด Preview ยอด `In Review` ในรายงาน และดูรายงานเปรียบเทียบทั้งบริษัท (Read-only) |
| **แอดมินระบบ (System Admin)** | ทั้งบริษัท | ตั้งค่าระบบ, จัดการสิทธิ์ผู้ใช้งาน และการเชื่อมต่อระบบ |

### 6.3 การเชื่อมต่อระบบภายนอกและเครื่องมือ (Integrations)
1. **Documents Form (`@amec/webasset`):** สร้างฟอร์มเอกสารอนุมัติงบประมาณและเดิน Approval Flow โดยเก็บข้อมูลฟอร์มแยกในกลุ่มตาราง Prefix **`IEIBR_`** ที่ใช้ Composite Key 5 ฟิลด์ (`nno`, `vorgno`, `cyear`, `cyear2`, `runno`)
2. **ระบบจัดซื้อ (Procurement PR/PO):** ตรวจสอบวงเงิน (YTD Warning), บันทึก Commitment, รับรู้ Actual และบันทึก Consumer ของ Shared Pool
3. **Excel Import / Export:**
   - Export Template สำหรับกรอกแผน 5 ปี (`Y0–Y1` รายเดือนทั้งแผนใช้งบ, Payment Offset และแผนจ่ายเงิน, `Y2–Y4` รายปี) พร้อมโครงสร้างหมวดหมู่ของแผนก
   - Import กลับเข้าระบบพร้อม Validation (ตรวจสอบเฉพาะ Leaf Node, เดือนที่ถูก Lock ในรอบ MYR/FYR, และรูปแบบตัวเลข)

---

## 7. รายงานและการวิเคราะห์ (Reporting & Analytics)

### 7.1 กฎการแสดงผลข้อมูลในรายงาน (Report Data Visibility Rule)
- **ค่าเริ่มต้น (Default — Approved Only):** รายงานทุกชุดจะดึงเฉพาะข้อมูลที่ได้รับอนุมัติแล้วจากตารางจริง (`BUDGET_PLAN` / `BUDGET_LINE` / `BUDGET_PAYMENT_PLAN`) เพื่อความถูกต้องของตัวเลขทางการ
- **โหมด Preview รายการรออนุมัติ (`Include In Review` Toggle):**
  - เปิดให้เฉพาะสิทธิ์ **ฝ่ายบัญชี (Accounting)** และ **ผู้บริหาร (Management)** สามารถกดเปิด Toggle เพื่อนำข้อมูลฟอร์มที่อยู่ระหว่างรออนุมัติ (สถานะ `IN_REVIEW` จากตาราง `IEIBR_*`) มารวมแสดงภาพรวมล่วงหน้าได้
  - ข้อมูลที่ดึงมาจาก `IEIBR_*` ต้องแสดงป้ายกำกับชัดเจนว่าเป็นยอด **`[Pending Approval]`** และ **ไม่นับรวม** รายการที่เป็น `DRAFT` หรือ `REJECTED`

### 7.2 รายงานหลัก 5 ชุด (รองรับ Dashboard และ Export Excel)
1. **Budget vs. Commitment vs. Actual Report:** แสดงงบประมาณ, ยอดจองงบ, ยอดใช้จริง และงบคงเหลือ แบบรายเดือน / YTD / ทั้งปี กรองและรวมยอดได้ตาม Division, Department, Cost Center, หมวดหมู่งบประมาณ และรหัสบัญชี GL
2. **Variance Analysis Report:** เปรียบเทียบแผนข้ามรอบ (`OB` vs. `MYR` vs. `FYR` vs. `Actual`) พร้อมผลต่าง (Variance จำนวนเงิน และ %)
3. **5-Year Budget Plan Overview:** ภาพรวมและแนวโน้มงบประมาณระยะกลาง 5 ปี (`Y0–Y4`) แยกตามฝ่าย/แผนก/ประเภทงบ
4. **Shared Pool Usage Report:** สรุปวงเงินและยอดการเบิกใช้งบกองกลางแยกตามแผนก/Cost Center ผู้เบิกใช้จริง (Consumer)
5. **Cash Flow / Payment Plan Report:** สรุปประมาณการจ่ายเงินสดรายเดือน (Cash Outflow Forecast) สำหรับฝ่ายบัญชีเพื่อวางแผนสำรองเงิน แยกตามเดือนที่คาดว่าจะจ่ายเงิน, ฝ่าย/แผนก, และรหัสบัญชี GL

---

## 8. โครงสร้างข้อมูลเชิงแนวคิด (Conceptual Data Model)

```mermaid
erDiagram
    BUDGET_CYCLE ||--o{ IEIBR_FORM : "submits_in"
    COST_CENTER ||--o{ IEIBR_FORM : "requests"
    IEIBR_FORM ||--o{ IEIBR_FORM_DETAIL : "contains"
    IEIBR_FORM_DETAIL ||--o{ IEIBR_PAYMENT_PLAN : "schedules_cash"
    IEIBR_FORM ||--o| BUDGET_PLAN : "publishes_when_approved"

    BUDGET_CYCLE ||--o{ BUDGET_PLAN : "contains"
    COST_CENTER ||--o{ BUDGET_PLAN : "owns"
    BUDGET_PLAN ||--o{ BUDGET_LINE : "has"
    BUDGET_CATEGORY ||--o{ BUDGET_CATEGORY : "parent_of"
    BUDGET_CATEGORY }o--o| GL_ACCOUNT : "mapped_to (N:1)"
    BUDGET_CATEGORY ||--o{ IEIBR_FORM_DETAIL : "targets (Leaf only)"
    BUDGET_CATEGORY ||--o{ BUDGET_LINE : "categorizes (Leaf only)"
    BUDGET_LINE ||--o{ BUDGET_PAYMENT_PLAN : "scheduled_for_cash"
    BUDGET_LINE ||--o{ BUDGET_TRANSACTION : "tracked_by"
    COST_CENTER ||--o{ BUDGET_TRANSACTION : "consumer_of (Shared Pool)"

    BUDGET_CYCLE {
        int fiscal_year
        string cycle_type "OB | MYR | FYR"
        string status "OPEN | CLOSED"
        int locked_until_month
    }

    IEIBR_FORM {
        string nno "PK (Documents Form Key 1)"
        string vorgno "PK (Documents Form Key 2)"
        string cyear "PK (Documents Form Key 3)"
        string cyear2 "PK (Documents Form Key 4)"
        string runno "PK (Documents Form Key 5)"
        int fiscal_year
        string cycle_type "OB | MYR | FYR"
        string cost_center_id
        string status "DRAFT | IN_REVIEW | APPROVED | REJECTED"
    }

    IEIBR_FORM_DETAIL {
        string nno "FK"
        string vorgno "FK"
        string cyear "FK"
        string cyear2 "FK"
        string runno "FK"
        string category_id
        int target_year "Y0..Y4"
        int fiscal_month "1..12 or NULL for Y2..Y4"
        decimal budget_amount_thb
        int payment_offset_months "Default Credit Term offset"
    }

    IEIBR_PAYMENT_PLAN {
        string nno "FK"
        string vorgno "FK"
        string cyear "FK"
        string cyear2 "FK"
        string runno "FK"
        string form_detail_id
        int payment_fiscal_year
        int payment_fiscal_month "1..12"
        decimal payment_amount_thb
        boolean is_manual_override
    }

    BUDGET_CATEGORY {
        string main_type_code "2 chars: 10, 20, 30..."
        string parent_id
        string scope "DEPT | SHARED_DEF | SHARED_POOL"
        string owner_dept_id
        boolean is_leaf
        string gl_account_code
    }

    BUDGET_PLAN {
        string id
        string src_nno "Ref IEIBR_FORM"
        string src_vorgno "Ref IEIBR_FORM"
        string src_cyear "Ref IEIBR_FORM"
        string src_cyear2 "Ref IEIBR_FORM"
        string src_runno "Ref IEIBR_FORM"
        boolean is_snapshot
    }

    BUDGET_LINE {
        int target_year "Y0..Y4"
        int fiscal_month "1..12 or NULL for Y2..Y4"
        decimal amount_thb "PR/PO Budget Usage Plan"
        int payment_offset_months
        decimal reference_total_thb "Y2->Y1 roll-over ref"
    }

    BUDGET_PAYMENT_PLAN {
        int payment_fiscal_year
        int payment_fiscal_month "1..12"
        decimal payment_amount_thb "Cash Outflow Forecast"
        boolean is_manual_override
    }

    BUDGET_TRANSACTION {
        string ref_doc_type "PR | PO | GR | INV"
        string ref_doc_no
        string tx_type "COMMITMENT | ACTUAL"
        decimal amount_thb
        string consumer_cost_center_id
    }
```

---

## 9. Frontend Sitemap, Routes & Views

ออกแบบแบ่งเป็น **5 กลุ่มเมนูหลัก (13 หน้าจอ)** โดยแต่ละหน้าจอกรองข้อมูลและปุ่มการทำงานตามสิทธิ์ (Role-Based Access Control):

### 9.1 ภาพรวม (Overview)
| Route | ชื่อหน้าจอ (View) | สิทธิ์ที่เข้าถึง | องค์ประกอบและฟังก์ชันหลัก |
| :--- | :--- | :--- | :--- |
| `/budget` | **Budget Dashboard** | ทุกสิทธิ์ (กรองตาม Scope) | KPI Cards (Budget, Commitment, Actual, Available, % YTD), กราฟรายเดือน, แจ้งเตือนหมวดเกินงบ YTD, ปุ่มลัดเข้าสู่รอบ OB/MYR/FYR ที่เปิดอยู่ |

### 9.2 การจัดการข้อมูลหลัก (Master Setup)
| Route | ชื่อหน้าจอ (View) | สิทธิ์ที่เข้าถึง | องค์ประกอบและฟังก์ชันหลัก |
| :--- | :--- | :--- | :--- |
| `/budget/categories` | **Category Tree Manager** | แผนก (หมวดตัวเอง), บัญชี (2 หลัก / Shared) | Tree View ไม่จำกัดชั้น (Expand/Collapse, Add Child, Edit, Deactivate), แสดงป้าย `Leaf Node` และประเภท (`DEPT` / `SHARED_DEF` / `SHARED_POOL`) |
| `/budget/gl-mapping` | **GL Account Mapping** | ฝ่ายบัญชีเท่านั้น | ตาราง Leaf Categories (กรองตัวที่ยังไม่ผูก GL ได้), เลือกผูก GL Account แบบ `N:1`, รองรับ Bulk Mapping |
| `/budget/cycles` | **Budget Cycle & Roll-over** | ฝ่ายบัญชี / Admin | ตั้งค่าปีบัญชี (Apr–Mar), เปิด-ปิดรอบ `OB` / `MYR` / `FYR`, กำหนดเดือนที่ Lock Actual, ปุ่มสั่ง **Annual Roll-over** สำหรับรอบ OB ปีใหม่ |

### 9.3 การวางแผนงบประมาณและอนุมัติ (Planning & `IEIBR_` Forms)
| Route | ชื่อหน้าจอ (View) | สิทธิ์ที่เข้าถึง | องค์ประกอบและฟังก์ชันหลัก |
| :--- | :--- | :--- | :--- |
| `/budget/plans` | **Budget Plan List** | แผนก / ฝ่าย / บัญชี | รายการแผนงบแยกตามปี, รอบ (`OB`/`MYR`/`FYR`), Cost Center, เลขฟอร์ม `IEIBR_` (`nno/vorgno/cyear/cyear2/runno`), สถานะเอกสาร, ปุ่มสร้างแผนใหม่ / ดู Snapshot |
| `/budget/plans/:id/edit` | **5-Year Budget & Payment Workspace** | แผนก / Cost Center | หน้ากรอกงบหลัก: แท็บ `Y0 (รายเดือน)` / `Y1 (รายเดือน)` / `Y2–Y4 (รายปี)`, ตาราง Tree Auto-Rollup (กรอกเฉพาะ Leaf), Lock เดือน Actual ใน MYR/FYR, แสดง Reference Total (`Y2→Y1`), แผงตั้งค่า **Payment Offset & Manual Override**, ปุ่ม Export/Import Excel + Validation, ปุ่ม Save Draft / Submit (`IEIBR_`) |
| `/budget/forms/:nno/:vorgno/:cyear/:cyear2/:runno` | **Approval Form View (`IEIBR_`)** | ผู้ขอ / ผู้อนุมัติ / บัญชี | แสดงสรุปคำขออนุมัติงบ + แผนจ่ายเงิน + เทียบยอดรอบก่อน, ฝังแถบ Approve/Reject/Comment ของ **Documents Form (`@amec/webasset`)** และประวัติการอนุมัติ |

### 9.4 การติดตามงบกองกลางและรายการเคลื่อนไหว (Tracking)
| Route | ชื่อหน้าจอ (View) | สิทธิ์ที่เข้าถึง | องค์ประกอบและฟังก์ชันหลัก |
| :--- | :--- | :--- | :--- |
| `/budget/shared-pools` | **Shared Pool Monitor** | ทุกแผนก / Pool Owner / บัญชี | สรุปวงเงินและยอดคงเหลืองบกองกลางแต่ละหมวด พร้อม Drill-down ดูยอดเบิกใช้แยกตามแผนก/Cost Center ผู้เบิกใช้จริง (Consumer) |
| `/budget/transactions` | **Budget Ledger (PR/PO)** | แผนก / ฝ่าย / บัญชี | ตารางรายการจองงบ (Commitment) และจ่ายจริง (Actual) จาก PR/PO/GR/INV แสดงยอดแปลง THB, Consumer Cost Center และ Flag แจ้งเตือนเกินงบ YTD |

### 9.5 รายงานและการวิเคราะห์ (Reports & Analytics)
*(ทุกหน้ารายงานแสดงยอด `Approved` เป็นค่าเริ่มต้น และมี Toggle `Include In Review` ให้เฉพาะฝ่ายบัญชี/ผู้บริหารกด Preview ยอดรออนุมัติจาก `IEIBR_*` ได้พร้อมป้าย `[Pending Approval]`)*

| Route | ชื่อหน้าจอ (View) | สิทธิ์ที่เข้าถึง | องค์ประกอบและฟังก์ชันหลัก |
| :--- | :--- | :--- | :--- |
| `/budget/reports/actual-vs-budget` | **Budget vs. Actual Report** | ทุกสิทธิ์ (ตาม Scope) | ตาราง + กราฟเทียบ Budget / Commitment / Actual / Available (รายเดือน / YTD / ทั้งปี) กรองตาม Org, หมวดหมู่, GL + Export Excel |
| `/budget/reports/variance` | **Variance Analysis Report** | แผนก / ฝ่าย / บัญชี / ผู้บริหาร | เปรียบเทียบ Snapshot ข้ามรอบ (`OB` vs. `MYR` vs. `FYR` vs. `Actual`) พร้อมผลต่าง THB และ % + Export Excel |
| `/budget/reports/five-year` | **5-Year Plan Overview** | แผนก / ฝ่าย / บัญชี / ผู้บริหาร | ภาพรวมและกราฟแนวโน้มงบ 5 ปี (`Y0–Y4`) แยกตาม Division / Dept / ประเภทงบ 2 หลัก + Export Excel |
| `/budget/reports/cash-flow` | **Cash Flow / Payment Plan** | ฝ่ายบัญชี / ผู้บริหาร | ตารางประมาณการเงินสดจ่ายรายเดือน (รวมยอดเลื่อนข้ามปีบัญชี) แยกตามเดือนที่จ่าย, ฝ่าย/แผนก และ GL Account + Export Excel |

---

## 10. สถานะการเก็บ Requirement (Requirement Gathering Tracker)

| ลำดับ | หัวข้อ | สถานะ | หมายเหตุ |
| :--- | :--- | :--- | :--- |
| 1 | โครงสร้างปีบัญชี ระยะเวลา รอบ OB/MYR/FYR และ Payment Plan | ✅ ครบถ้วน | สรุป 5 ปี, Actual Lock, Roll-over และ Payment Plan (Auto-Offset + Override) แล้ว |
| 2 | โครงสร้างองค์กร ประเภทงบ GL Mapping และ Shared Pool | ✅ ครบถ้วน | สรุป Org 3 ชั้น, Tree ไม่จำกัด, GL N:1 และ Shared Pool แล้ว |
| 3 | กระบวนการจัดทำ สายการอนุมัติ และตารางฟอร์ม `IEIBR_` | ✅ ครบถ้วน | ใช้ Documents Form (`@amec/webasset`) แยกเก็บใน `IEIBR_*` ด้วย Composite Key 5 ฟิลด์ (`nno`, `vorgno`, `cyear`, `cyear2`, `runno`) และ Publish ลงตารางจริงเมื่อ Approved |
| 4 | การติดตามยอดใช้จริง (Actual) การโอนงบ และการคุมวงเงิน | ✅ ครบถ้วน | PR/PO Commitment+Actual, Warning Mode (YTD), ปรับผ่าน MYR/FYR |
| 5 | สิทธิ์ผู้ใช้งาน สกุลเงิน รายงาน และการเชื่อมต่อระบบอื่น | ✅ ครบถ้วน | THB, Roles Matrix, Excel Import/Export, รายงานหลัก 5 ชุด และกฎ Toggle `Include In Review` |
| 6 | Frontend Sitemap, Routes & Views | ✅ ครบถ้วน | ออกแบบครบ 5 กลุ่มเมนู 13 หน้าจอ รองรับทุก Role |
