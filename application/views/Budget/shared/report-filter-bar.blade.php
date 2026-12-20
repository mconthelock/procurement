{{-- Reusable Report Filter Bar (shared by all 4 /budget/reports/* views) --}}
<div class="bg-base-100 border border-base-300 shadow-sm p-space-md space-y-3">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div class="lg:col-span-2">
            <label for="rpt-f-fy" class="block text-sm font-bold text-primary mb-1">Fiscal Year</label>
            <select id="rpt-f-fy" class="select select-sm border-base-300 font-mono w-full">
                <option value="2026" selected>FY2026 (Apr–Mar)</option>
                <option value="2025">FY2025 (Apr–Mar)</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="rpt-f-division" class="block text-sm font-bold text-primary mb-1">Division</label>
            <select id="rpt-f-division" class="select select-sm border-base-300 w-full">
                <option value="">All Divisions</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="rpt-f-dept" class="block text-sm font-bold text-primary mb-1">Department</label>
            <select id="rpt-f-dept" class="select select-sm border-base-300 w-full">
                <option value="">All Departments</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="rpt-f-cc" class="block text-sm font-bold text-primary mb-1">Cost Center</label>
            <select id="rpt-f-cc" class="select select-sm border-base-300 font-mono w-full">
                <option value="">All Cost Centers</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="rpt-f-maintype" class="block text-sm font-bold text-primary mb-1">Main Type (2-Char)</label>
            <select id="rpt-f-maintype" class="select select-sm border-base-300 font-mono w-full">
                <option value="">All Types</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="rpt-f-gl" class="block text-sm font-bold text-primary mb-1">GL Account</label>
            <select id="rpt-f-gl" class="select select-sm border-base-300 font-mono w-full">
                <option value="">All GL Accounts</option>
            </select>
        </div>
    </div>

    <div class="pt-2.5 border-t border-base-200 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
            {{-- Default Approved Only Badge --}}
            <span id="rpt-mode-badge" class="badge badge-sm badge-success font-mono font-bold">APPROVED ONLY</span>

            {{-- Include In Review Toggle — Rendered ONLY for ACCOUNTING & MANAGEMENT --}}
            <label id="rpt-inreview-wrap" class="hidden cursor-pointer items-center gap-2 bg-base-200 border border-base-300 px-3 py-1">
                <input type="checkbox" id="rpt-f-inreview" class="toggle toggle-sm toggle-warning" />
                <span class="text-sm font-bold text-primary">Include In Review</span>
                <span class="badge badge-sm badge-warning badge-outline font-mono">[Pending Approval]</span>
            </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
            <button type="button" id="rpt-f-reset" class="btn btn-sm btn-outline gap-1">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reset</span>
            </button>
            <button type="button" id="rpt-export-btn" class="btn btn-sm btn-primary gap-1.5">
                <span class="material-symbols-outlined text-[18px]">download</span>
                <span>Export Excel</span>
            </button>
        </div>
    </div>
</div>
