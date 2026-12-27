<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-PR
            </span>
            <span class="badge badge-outline font-mono text-xs font-bold uppercase">
                PURCHASER ASSIGNMENT
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Purchaser by Cost Center
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            กำหนด Purchaser ผู้ดูแลและอนุมัติกลุ่มจัดซื้อ (PUR_GRP) ตามรหัส Cost Center • ใช้ <span class="font-mono font-semibold text-primary">*</span> เป็น Default Fallback สำหรับ Cost Center ที่ยังไม่ได้กำหนดเฉพาะเจาะจง
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="btn-refresh-map" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
        </button>
        <button type="button" id="btn-add-map" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>Add Purchaser Mapping</span>
        </button>
    </div>
</div>
