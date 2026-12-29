<!-- Section 2: Summary KPI Ribbon (4-Tile Architectural Grid) -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
    <!-- KPI 1: Total Active POs -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-primary">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Total Active POs</span>
                <span class="material-symbols-outlined text-[20px] text-mute">receipt_long</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-primary">
                    <span id="kpi-total-pos" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Orders</span>
                </div>
                <div id="kpi-total-amount" class="po-price-only font-mono text-xs text-secondary font-semibold">฿0 THB</div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Latest Revision Scope</span>
            <span class="font-mono text-primary font-semibold">SCM-SYNC</span>
        </div>
    </div>

    <!-- KPI 2: Approval Pipeline -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-warning">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Approval Pipeline</span>
                <span id="kpi-approval-badge" class="badge badge-sm badge-warning font-mono font-bold">0 ACTION</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-warning">
                    <span id="kpi-approval-pos" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Orders</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Draft / Pending / Return</span>
            <span id="kpi-approval-amount" class="po-price-only font-mono text-primary font-semibold">฿0 THB</span>
        </div>
    </div>

    <!-- KPI 3: Awaiting Supplier -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-error">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Awaiting Supplier</span>
                <span id="kpi-unread-badge" class="badge badge-sm badge-error font-mono font-bold">0 UNREAD</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-error">
                    <span id="kpi-awaiting-pos" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Orders</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Issued / Read (Unack.)</span>
            <span id="kpi-awaiting-amount" class="po-price-only font-mono text-primary font-semibold">฿0 THB</span>
        </div>
    </div>

    <!-- KPI 4: In Progress & Fulfilled -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-success">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Confirmed / Fulfilled</span>
                <span class="badge badge-sm badge-success font-mono font-bold">ACTIVE</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-success">
                    <span id="kpi-fulfilled-pos" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Orders</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Ack / Partial / Shipped</span>
            <span id="kpi-fulfilled-amount" class="po-price-only font-mono text-primary font-semibold">฿0 THB</span>
        </div>
    </div>
</div>
