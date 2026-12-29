<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-PR
            </span>
            <span class="badge badge-outline font-mono text-xs font-bold uppercase">
                QUOTATION-DRIVEN • 3-GROUP WEBFORM
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Purchase Requisitions (PR)
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            ระบบขอซื้ออ้างอิงใบเสนอราคาที่อนุมัติแล้ว • เชื่อมต่อระบบงบประมาณและสายอนุมัติ 3 กลุ่ม (Requestor → Budget → Purchaser) ร่วมกับ Project Form
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/PurchaseReq/purchaser_map" class="btn btn-sm btn-outline border-base-300 gap-1.5 pr-purchaser-map-only">
            <span class="material-symbols-outlined text-[18px]">assignment_ind</span>
            <span>Purchaser Map</span>
        </a>
        <button type="button" id="btn-refresh-pr" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
        </button>
        <a href="{{ $_ENV['APP_ENV'] }}/PurchaseReq/create" class="btn btn-sm btn-primary gap-1.5 pr-write-only">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>New PR from Quotation</span>
        </a>
    </div>
</div>
