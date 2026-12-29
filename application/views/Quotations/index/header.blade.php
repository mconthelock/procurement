<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-PRICING
            </span>
            <span class="badge badge-outline font-mono text-xs font-bold uppercase">
                QUOTATION WORKFLOW
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Vendor Quotations &amp; Price Control
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            ทะเบียนใบเสนอราคาผู้ขายและการอนุมัติราคา • Submit and approve vendor quotations to sync active multi-tier prices into the Price Master and immutable Audit Trail.
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="btn-refresh-quotations" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
        </button>
        <a href="{{ $_ENV['APP_ENV'] }}/Quotations/detail" class="btn btn-sm btn-primary gap-1.5 quotation-write-only">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>New Quotation</span>
        </a>
    </div>
</div>
