{{-- Section 2: Ledger Filter Bar --}}
<div class="bg-base-100 border border-base-300 shadow-sm p-space-md space-y-3">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div class="lg:col-span-2">
            <label for="tx-f-fy" class="block text-sm font-bold text-primary mb-1">Fiscal Year</label>
            <select id="tx-f-fy" class="select select-sm border-base-300 font-mono w-full">
                <option value="2026" selected>FY2026</option>
                <option value="2025">FY2025</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="tx-f-month" class="block text-sm font-bold text-primary mb-1">Fiscal Month</label>
            <select id="tx-f-month" class="select select-sm border-base-300 font-mono w-full">
                <option value="">All Months (Apr–Mar)</option>
                <option value="1">M1 — Apr</option>
                <option value="2">M2 — May</option>
                <option value="3">M3 — Jun</option>
                <option value="4">M4 — Jul</option>
                <option value="5">M5 — Aug</option>
                <option value="6">M6 — Sep</option>
                <option value="7">M7 — Oct</option>
                <option value="8">M8 — Nov</option>
                <option value="9">M9 — Dec</option>
                <option value="10">M10 — Jan</option>
                <option value="11">M11 — Feb</option>
                <option value="12">M12 — Mar</option>
            </select>
        </div>

        <div class="lg:col-span-3">
            <label for="tx-f-category" class="block text-sm font-bold text-primary mb-1">Category</label>
            <select id="tx-f-category" class="select select-sm border-base-300 w-full">
                <option value="">All Categories</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="tx-f-cc" class="block text-sm font-bold text-primary mb-1">Cost Center</label>
            <select id="tx-f-cc" class="select select-sm border-base-300 font-mono w-full">
                <option value="">All Cost Centers</option>
            </select>
        </div>

        <div class="lg:col-span-2 flex flex-col gap-1.5">
            <label class="label cursor-pointer justify-start gap-2 p-0">
                <input type="checkbox" id="tx-f-pool-only" class="checkbox checkbox-sm checkbox-accent" />
                <span class="text-xs font-bold text-primary">Shared Pool Only</span>
            </label>
            <label class="label cursor-pointer justify-start gap-2 p-0">
                <input type="checkbox" id="tx-f-warn-only" class="checkbox checkbox-sm checkbox-error" />
                <span class="text-xs font-bold text-error">YTD Warning Only</span>
            </label>
        </div>

        <div class="lg:col-span-1 flex justify-end">
            <button type="button" id="tx-f-reset" class="btn btn-sm btn-primary gap-1 w-full" title="Reset Filters">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
        </div>
    </div>
</div>
