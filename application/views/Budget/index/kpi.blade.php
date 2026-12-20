{{-- Section 2: Summary KPI Ribbon (5 Metrics) --}}
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-space-md">
    {{-- KPI 1: Total Budget (YTD & Annual) --}}
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-primary flex flex-col justify-between">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Total Budget (YTD)</span>
                <span class="material-symbols-outlined text-[20px] text-primary">account_balance_wallet</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-ytd-budget" class="text-2xl font-bold font-mono text-primary">฿0</div>
                <span id="kpi-plan-count" class="badge badge-sm badge-ghost font-mono">0 Plans</span>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Annual (FY)</span>
            <strong id="kpi-annual-budget" class="font-mono text-primary font-semibold">฿0</strong>
        </div>
    </div>

    {{-- KPI 2: Commitment (PR/PO) --}}
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-info flex flex-col justify-between">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Commitment (PR/PO)</span>
                <span class="material-symbols-outlined text-[20px] text-info">pending_actions</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-commitment" class="text-2xl font-bold font-mono text-primary">฿0</div>
                <span id="kpi-commitment-pct" class="badge badge-sm badge-info badge-outline font-mono">0.0%</span>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Open Reservations</span>
            <span class="font-mono text-info font-semibold">THB</span>
        </div>
    </div>

    {{-- KPI 3: Actual (GR/INV) --}}
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-success flex flex-col justify-between">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Actual (GR/INV)</span>
                <span class="material-symbols-outlined text-[20px] text-success">receipt_long</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-actual" class="text-2xl font-bold font-mono text-primary">฿0</div>
                <span id="kpi-actual-pct" class="badge badge-sm badge-success badge-outline font-mono">0.0%</span>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Posted Spend</span>
            <span id="kpi-as-of-month" class="font-mono text-primary font-semibold">M1–M9</span>
        </div>
    </div>

    {{-- KPI 4: Available Budget --}}
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-secondary flex flex-col justify-between">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Available (Annual)</span>
                <span class="material-symbols-outlined text-[20px] text-secondary">savings</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-available" class="text-2xl font-bold font-mono text-primary">฿0</div>
                <span class="badge badge-sm badge-ghost font-mono">B−C−A</span>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>YTD Available</span>
            <strong id="kpi-ytd-available" class="font-mono text-primary font-semibold">฿0</strong>
        </div>
    </div>

    {{-- KPI 5: % Utilization (YTD) --}}
    <div id="kpi-util-card"
        class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-warning flex flex-col justify-between">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">YTD Utilization</span>
                <span class="material-symbols-outlined text-[20px] text-warning">speed</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-utilization" class="text-2xl font-bold font-mono text-primary">0.0%</div>
                <span id="kpi-util-status" class="badge badge-sm badge-success font-mono font-bold">NORMAL</span>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 space-y-1">
            <progress id="kpi-util-progress" class="progress progress-primary w-full h-2" value="0" max="100"></progress>
            <div class="flex items-center justify-between text-xs text-mute">
                <span>(Commit + Actual) / YTD</span>
                <span id="kpi-warning-count-mini" class="font-mono font-semibold text-error">0 Alert(s)</span>
            </div>
        </div>
    </div>
</div>
