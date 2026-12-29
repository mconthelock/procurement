<!-- Section 1: Standard Page Header Component -->
<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-SYS-TH
            </span>
            <span class="badge badge-sm badge-outline font-mono font-bold uppercase">
                SCM INTEGRATED PO CONTROL
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Purchase Orders Management
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            รายการใบสั่งซื้อ • Internal buyer workspace synchronized with SCM Supplier Portal — approval pipeline,
            vendor read/acknowledgment tracking, shipment schedules, ASN visibility, and PO revision control.
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="export-po-list" class="po-report-only btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">download</span>
            <span>Export CSV</span>
        </button>
        <a href="{{ base_url('orders/report') }}" class="po-report-only btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">manage_search</span>
            <span>Search Report</span>
        </a>
        <a href="{{ site_url('purchasereq/create') }}" class="po-create-pr-only btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">add_box</span>
            <span>Create PR</span>
        </a>
    </div>
</div>
