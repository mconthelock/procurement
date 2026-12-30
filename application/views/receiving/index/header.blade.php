<!-- Section 1: Standard Page Header Component -->
<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-WH-RCV
            </span>
            <span class="badge badge-sm badge-outline font-mono font-bold uppercase">
                AS400 ITH &amp; WH RECEIVING HUB
            </span>
            <span id="rcv-sync-health-badge" class="badge badge-sm badge-ghost font-mono text-xs">
                Last Sync: -
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            WH Receiving Summary
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            สรุปการรับสินค้าเข้าคลัง • Track incoming goods from AS400 (ITH) and Warehouse System, check withdrawal
            readiness by department, and monitor 100% PO fulfillment auto-close status.
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="btn-sync-as400"
            class="receiving-sync-only btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">sync</span>
            <span>Sync AS400 (ITH)</span>
        </button>
    </div>
</div>
