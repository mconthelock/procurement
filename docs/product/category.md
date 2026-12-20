---
title: Category Taxonomy & Dynamic Attributes
roles: ['ADMIN', 'BUYER']
outline: deep
---

# Category Taxonomy & Dynamic Attributes

ระบบจัดการหมวดหมู่สินค้า (Taxonomy) ใช้โครงสร้าง **Adjacency List (`PARENT_ID`)** เพื่อแยกประเภทสินค้าตามลักษณะทางกายภาพและงานบริการ แทนการผูกติดกับรหัสงบประมาณ (Expense Type) แบบเดิม และเปิดให้แต่ละหมวดหมู่กำหนด **Dynamic Technical Attributes** ที่สืบทอดลงไปยังหมวดหมู่ลูกได้

## ภาพรวมหน้าจอการใช้งาน

### หน้าทะเบียนหมวดหมู่และโครงสร้างต้นไม้ (`/procurement/Categories`)

<AnnotatedImage
  src="/images/product/categories-index.png"
  alt="หน้าจอ Category & Dynamic Attributes"
  caption="ภาพรวมหน้าจอ Category & Dynamic Attributes — ชี้เมาส์หรือคลิกที่หมายเลขเพื่อดูคำอธิบายแต่ละส่วน"
  :markers="[
    { x: 89, y: 13, title: 'แถบปุ่มคำสั่งหลัก (Refresh / + New Category)', desc: 'ปุ่มรีเฟรชข้อมูลล่าสุดและปุ่ม + New Category สำหรับเปิดหน้าต่างสร้างหมวดหมู่สินค้าใหม่' },
    { x: 34, y: 37, title: 'ช่องค้นหาใน Category Tree', desc: 'พิมพ์ชื่อเพื่อกรองโหนดในโครงสร้างต้นไม้แบบเรียลไทม์ พร้อมปุ่มล้างตัวกรองด้านขวา' },
    { x: 35, y: 55, title: 'โครงสร้างต้นไม้หมวดหมู่ (Category Tree)', desc: 'แสดงลำดับชั้นหมวดแม่–หมวดลูก คลิกที่โหนดเพื่อกรองตารางด้านขวาเฉพาะกิ่งนั้น หรือคลิกปุ่ม + เพื่อสร้างหมวดหมู่ย่อยทันที' },
    { x: 90, y: 31, title: 'ช่องค้นหาตาราง (Search Category)', desc: 'ค้นหาชื่อหมวดหมู่ในตาราง Category Directory' },
    { x: 73, y: 55, title: 'ตาราง Category Directory และปุ่มจัดการ', desc: 'แสดงรหัส, ชื่อพร้อม Hierarchy Path, หมวดแม่, จำนวนหมวดย่อย และปุ่มตั้งค่า Dynamic Attributes / แก้ไข / ลบ' }
  ]"
/>

### หน้ารายละเอียดหมวดหมู่และสเปกเฉพาะทาง (`/procurement/Categories/detail/{id}`)

<AnnotatedImage
  src="/images/product/categories-detail.png"
  alt="หน้าจอ Category Detail & Dynamic Attributes"
  caption="หน้ารายละเอียดหมวดหมู่ (Hex Bolts) — แสดงการแก้ไขหมวดแม่และตาราง Dynamic Attributes รวมที่สืบทอดจากหมวดแม่"
  :markers="[
    { x: 88, y: 13, title: 'ปุ่มนำทางและบันทึก (Back / Save Category)', desc: 'กลับไปหน้าทะเบียนหมวดหมู่ หรือบันทึกการแก้ไขชื่อและหมวดแม่' },
    { x: 42, y: 38, title: 'ชื่อหมวดหมู่ (Category Name)', desc: 'แก้ไขชื่อหมวดหมู่สินค้า (ฟิลด์บังคับ)' },
    { x: 76, y: 38, title: 'ตัวเลือกหมวดหมู่แม่ (Parent Category)', desc: 'ย้ายตำแหน่งในโครงสร้างต้นไม้ผ่าน Select2 โดยระบบจะป้องกันการตั้ง Parent วนซ้ำ (Cycle Guard) อัตโนมัติ' },
    { x: 84, y: 52, title: 'ตัวเลือกแสดงสเปกที่สืบทอด & ปุ่ม + Add Attribute', desc: 'สลับเปิด/ปิดการแสดง Attribute ที่สืบทอดจากหมวดแม่ และปุ่มเพิ่ม Dynamic Attribute ใหม่ให้หมวดหมู่นี้' },
    { x: 58, y: 70, title: 'ตาราง Dynamic Attributes', desc: 'แสดงชื่อ Attribute, ป้าย Inherited (สีเหลือง), Data Type, Required, Option Source และปุ่ม Override / แก้ไข / ลบ' }
  ]"
/>

---

## 1. Adjacency List Tree & Subtree Traversal

- **Tree Building (`CategoriesService.getTree()`)**:
  - โหลดรายการทั้งหมดจาก `CATEGORIES` แล้วประกอบเป็น Tree ใน O(n) พร้อมคำนวณ `DEPTH` และ `PATH` (เช่น `Fasteners & Hardware > Hex Bolts`)
- **Subtree Descendant Resolution (`CategoriesService.getDescendantIds(categoryId)`)**:
  - ใช้ BFS แบบป้องกัน cycle (`visited` Set) เพื่อคืนค่า `[categoryId, ...allDescendantIds]`
  - หน้า **Product Catalog** ใช้รายการ IDs นี้ในการกรองสินค้าแบบทั้งกิ่ง (เลือกหมวดแม่ `Fasteners & Hardware` จะเห็นสินค้าใน `Hex Bolts`, `Socket Cap Screws`, `Nuts & Washers` ทั้งหมด)
- **Circular-Reference Guard (`CategoriesService.update()`)**:
  - ปฏิเสธด้วย `400 Bad Request` หากตั้ง `PARENT_ID` เป็นตัวเอง (`nextParentId === id`) หรือเป็นลูกหลานใดๆ ของตัวเอง (`descendantIds.includes(nextParentId)`)
- **Delete Protection (`CategoriesService.remove(id, force)`)**:
  - ตรวจสอบจำนวน Child Categories และ Active Products (`DELETED_AT IS NULL`) ก่อนลบ
  - หากมีการอ้างอิงอยู่และไม่ส่ง `?force=true` จะคืน `409 Conflict` พร้อม `{ childCount, productCount }` เพื่อให้ UI แจ้งเตือนก่อนยืนยัน Force Delete

---

## 2. Attribute Inheritance Rules (`CATEGORY_ATTRIBUTES`)

เมื่อเรียก `GET /pursys/categories/:id/attributes/resolved`:

```text
Root Category (e.g. Fasteners & Hardware)
  ├── thread_size     [text, optional]
  └── material_grade  [option/fixed: ["SUS304", "Steel 8.8"], optional]
        │
        ▼  (สืบทอดลงมา — Child overrides Parent by NAME)
Sub-Category (e.g. Hex Bolts)
  ├── thread_size     [IS_INHERITED: true,  SOURCE: Fasteners & Hardware]
  └── material_grade  [IS_INHERITED: false, SOURCE: Hex Bolts, IS_REQUIRED: true,
                       FIXED_OPTIONS: ["SUS304", "SUS316", "Steel 10.9"]]
```

1. เดินสายตระกูลตั้งแต่ Root ลงมายังหมวดหมู่เป้าหมายผ่าน `getAncestorChain(categoryId)`
2. Merge attributes ตามลำดับจากบนลงล่างโดยใช้ `NAME` เป็นคีย์ — **หมวดลูกสามารถ Override หมวดแม่ได้** (เช่น เปลี่ยนเป็น `IS_REQUIRED = true` หรือเพิ่มตัวเลือกใน `FIXED_OPTIONS`)
3. คืน Metadata เพิ่มเติมในแต่ละรายการ: `IS_INHERITED`, `SOURCE_CATEGORY_ID`, `SOURCE_CATEGORY_NAME`, และ `RESOLVED_OPTIONS`

---

## 3. Dynamic Option Resolution (`OPTION_SOURCE`)

| `OPTION_SOURCE` | พฤติกรรม Backend (`CategoryAttributesService`) | การแสดงผล Frontend (`dynamic-specs.js`) |
| :--- | :--- | :--- |
| **`none`** | คืน `RESOLVED_OPTIONS: []` | แสดง `<input type="text">` หรือ `<input type="number">` ตาม `DATA_TYPE` |
| **`fixed`** | แปลง `FIXED_OPTIONS` (JSON Array) เป็น `[{ value, label }]` | แสดง Select2 Dropdown ที่มีรายการตาม `FIXED_OPTIONS` |
| **`function`** | เรียกฟังก์ชันจาก Whitelist ใน `OptionFunctionRegistryService` (**ไม่ใช้ `eval` เด็ดขาด**) | แสดง Select2 Dropdown จากผลลัพธ์ของฟังก์ชันที่ลงทะเบียนไว้ |

### Whitelisted Lookup Functions (`GET /pursys/categories/attribute-functions`)
- `getUnitCodes` — หน่วยนับมาตรฐาน (`Pce`, `Set`, `Box`, `Kg`, `M`, `L`, `Job`, `Month`, `Year`)
- `getCurrencies` — สกุลเงินมาตรฐาน (`Bt.`, `USD`, `JPY`, `EUR`, `SGD`)
- `getProductTypes` — ประเภทสินค้า (`GOODS`, `SERVICE`, `RENTAL`)
- `getActiveVendors` — รายชื่อผู้ขายที่ใช้งานอยู่จาก `VENDORS` (`VND_STATUS = 1`)
