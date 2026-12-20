<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-SHORTAGE
            </span>
            <span id="topic-bm" class="badge badge-outline border-accent text-accent font-mono text-xs font-bold uppercase">
                Data B/M : MMX/YY
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Bulk Part Shortage Report
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            รายงานติดตามชิ้นส่วนขาดแคลนและกำหนดส่งมอบ • Track shortage schedules, PO balances, and update Purchasing delivery tracking inline (ETD, ETA, Ship Mode, Arrival, and Remarks).
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <div class="flex items-center gap-2 border border-base-300 bg-base-200 px-3 py-1.5 text-sm font-mono text-primary">
            <span class="material-symbols-outlined text-[18px] text-secondary">calendar_month</span>
            <span>Date: {{ date('d-M-Y') }}</span>
        </div>
    </div>
</div>
