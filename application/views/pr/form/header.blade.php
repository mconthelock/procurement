<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-PR
            </span>
            <span id="pr-form-status-badge" class="badge badge-ghost font-mono text-xs font-bold uppercase">
                DRAFT
            </span>
        </div>
        <h1 id="pr-form-title" class="text-3xl font-bold tracking-tight text-primary">
            New Purchase Requisition
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            เลือกใบเสนอราคาที่อนุมัติแล้ว (Approved Quotation) ระบุจำนวนสั่งซื้อตาม MOQ และผูกงบประมาณทุกรายการก่อนส่งอนุมัติ 3 กลุ่ม
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/PurchaseReq" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to List</span>
        </a>
        <button type="button" id="btn-preview-approval" class="btn btn-sm btn-outline border-primary text-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">fact_check</span>
            <span>Preview Budget &amp; Flow</span>
        </button>
        <button type="button" id="btn-save-draft" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">save</span>
            <span id="btn-save-draft-label">Save Draft</span>
        </button>
        <button type="button" id="btn-submit-pr" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">send</span>
            <span id="btn-submit-pr-label">Submit for Approval</span>
        </button>
    </div>
</div>
