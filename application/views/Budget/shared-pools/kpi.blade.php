{{-- Section 2: Shared Pool Summary KPIs --}}
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-primary">
        <div class="flex items-center justify-between text-mute text-xs">
            <span class="uppercase tracking-wider font-bold">Total Pool Budget</span>
            <span class="material-symbols-outlined text-[20px] text-primary">groups</span>
        </div>
        <div id="sp-kpi-budget" class="text-2xl font-bold font-mono text-primary mt-2">฿0</div>
        <div class="mt-2 pt-2 border-t border-base-200 text-xs text-mute flex justify-between">
            <span>Active Pools</span>
            <strong id="sp-kpi-count" class="font-mono text-primary">0</strong>
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-info">
        <div class="flex items-center justify-between text-mute text-xs">
            <span class="uppercase tracking-wider font-bold">Commitment (PR/PO)</span>
            <span class="material-symbols-outlined text-[20px] text-info">pending_actions</span>
        </div>
        <div id="sp-kpi-commit" class="text-2xl font-bold font-mono text-primary mt-2">฿0</div>
        <div class="mt-2 pt-2 border-t border-base-200 text-xs text-mute">Open cross-dept reservations</div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-success">
        <div class="flex items-center justify-between text-mute text-xs">
            <span class="uppercase tracking-wider font-bold">Actual (GR/INV)</span>
            <span class="material-symbols-outlined text-[20px] text-success">receipt_long</span>
        </div>
        <div id="sp-kpi-actual" class="text-2xl font-bold font-mono text-primary mt-2">฿0</div>
        <div class="mt-2 pt-2 border-t border-base-200 text-xs text-mute">Posted pool consumption</div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-accent">
        <div class="flex items-center justify-between text-mute text-xs">
            <span class="uppercase tracking-wider font-bold">Pool Remaining</span>
            <span class="material-symbols-outlined text-[20px] text-accent">savings</span>
        </div>
        <div id="sp-kpi-remaining" class="text-2xl font-bold font-mono text-primary mt-2">฿0</div>
        <div class="mt-2 pt-2 border-t border-base-200 text-xs text-mute flex justify-between">
            <span>Overall % Used</span>
            <strong id="sp-kpi-pct" class="font-mono text-primary">0.0%</strong>
        </div>
    </div>
</div>
