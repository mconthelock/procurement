{{-- Section 4: YTD Over-Budget Warning Card (Soft Control) --}}
<div class="bg-base-100 border border-base-300 border-t-4 border-t-error shadow-sm flex flex-col">
    <div class="px-space-md py-3 border-b border-base-200 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-error">warning</span>
            <div>
                <h2 class="text-base font-bold text-primary uppercase tracking-wider">
                    YTD Over-Budget Warnings
                </h2>
                <p class="text-xs text-mute">
                    Soft Control (Warning Mode) • หมวดที่ (Commitment + Actual) เกินงบสะสม YTD
                </p>
            </div>
        </div>
        <div class="flex items-center gap-2">
            <span id="dash-warning-badge" class="badge badge-sm badge-error font-mono font-bold">0 Categories</span>
            <a href="{{ $_ENV['APP_ENV'] }}/budget/transactions" class="btn btn-sm btn-outline gap-1">
                <span class="material-symbols-outlined text-[18px]">open_in_new</span>
                <span>View Ledger</span>
            </a>
        </div>
    </div>

    <div class="overflow-x-auto">
        <table class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Cost Center</th>
                    <th>Category</th>
                    <th class="text-right">YTD Budget</th>
                    <th class="text-right">Commit + Actual</th>
                    <th class="text-right">Over YTD (THB)</th>
                    <th class="text-right">% Used</th>
                </tr>
            </thead>
            <tbody id="dash-warnings-tbody" class="divide-y divide-base-200 text-sm">
                <tr>
                    <td colspan="6" class="text-center py-6 text-mute">Loading warnings...</td>
                </tr>
            </tbody>
        </table>
    </div>
</div>
