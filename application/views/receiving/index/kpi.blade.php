<!-- Section 2: Summary KPI Ribbon (5-Tile Architectural Grid) -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md">
    <!-- KPI 1: Arrived Today / Month -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-primary">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Arrived Today / Month</span>
                <span class="material-symbols-outlined text-[20px] text-mute">inventory</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-primary">
                    <span id="kpi-rcv-today" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Today</span>
                </div>
                <div class="font-mono text-sm text-secondary font-semibold">
                    <span id="kpi-rcv-month">0</span> / Month
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Append-Only Receiving Log</span>
            <span class="font-mono text-primary font-semibold">ITH + WH</span>
        </div>
    </div>

    <!-- KPI 2: Ready for Withdrawal -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-info">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Ready for Withdrawal</span>
                <span class="badge badge-sm badge-info font-mono font-bold">READY</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-info">
                    <span id="kpi-rcv-ready" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Lots</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Available at WH Location</span>
            <span class="font-mono text-primary font-semibold">PICKUP</span>
        </div>
    </div>

    <!-- KPI 3: PO Partial -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-warning">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">PO Partial / Open</span>
                <span class="badge badge-sm badge-warning font-mono font-bold">PARTIAL</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-warning">
                    <span id="kpi-rcv-partial" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Orders</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Awaiting Remaining Qty</span>
            <span class="font-mono text-primary font-semibold">&lt; 100%</span>
        </div>
    </div>

    <!-- KPI 4: PO Closed 100% -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-success">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">PO Closed 100%</span>
                <span class="badge badge-sm badge-success font-mono font-bold">AUTO-CLOSE</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-success">
                    <span id="kpi-rcv-closed" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Orders</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>All Active Lines Received</span>
            <span class="font-mono text-primary font-semibold">100%</span>
        </div>
    </div>

    <!-- KPI 5: QC Claim Open (QA-SCL) -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-error">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">QC Claim Open</span>
                <span class="badge badge-sm badge-error font-mono font-bold text-white">QA-SCL</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div class="text-2xl font-bold text-error">
                    <span id="kpi-rcv-qc-open" class="font-mono">00</span>
                    <span class="text-xs text-mute font-normal ml-1">Claims</span>
                </div>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Blocks PO Auto-Close</span>
            <span class="font-mono text-error font-semibold">NCR</span>
        </div>
    </div>
</div>
