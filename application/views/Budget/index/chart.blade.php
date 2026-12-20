{{-- Section 3: Monthly Budget vs. Commitment vs. Actual Chart (Apr–Mar) --}}
<div class="bg-base-100 border border-base-300 shadow-sm flex flex-col">
    <div class="px-space-md py-3 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
        <div>
            <h2 class="text-base font-bold text-primary uppercase tracking-wider flex items-center gap-2">
                <span class="material-symbols-outlined text-[20px]">bar_chart</span>
                <span>Monthly Budget vs. Commitment vs. Actual (Apr – Mar)</span>
            </h2>
            <p class="text-xs text-mute mt-0.5">
                เปรียบเทียบงบประมาณรายเดือน ยอดจองงบ (PR/PO) และยอดใช้จริง (GR/INV) สกุลเงิน THB
            </p>
        </div>
        <div class="join">
            <button type="button" data-chart-mode="monthly" class="dash-chart-mode btn btn-sm btn-primary join-item">
                Monthly
            </button>
            <button type="button" data-chart-mode="ytd" class="dash-chart-mode btn btn-sm btn-outline border-base-300 join-item">
                Cumulative YTD
            </button>
        </div>
    </div>
    <div class="p-space-md">
        <div id="dash-monthly-chart" class="w-full min-h-[340px]"></div>
    </div>
</div>
