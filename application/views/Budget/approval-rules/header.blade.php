<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-BUDGET
            </span>
            <span class="badge badge-outline font-mono text-xs font-bold uppercase">
                PR APPROVAL MATRIX
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Budget Approval Rules
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            ตั้งค่าผู้อนุมัติงบประมาณสำหรับ PR ตามหมวดงบประมาณและช่วงวงเงิน (THB) • หมวดงบที่ไม่ได้ตั้งค่า Rule จะข้ามขั้นตอนอนุมัติงบไปยังฝ่ายจัดซื้อโดยอัตโนมัติ
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="btn-refresh-rules" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
        </button>
        <button type="button" id="btn-add-rule" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>Add Approval Rule</span>
        </button>
    </div>
</div>
