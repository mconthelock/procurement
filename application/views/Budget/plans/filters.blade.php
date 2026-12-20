{{-- Section 2: Plan List Filter Bar --}}
<div class="bg-base-100 border border-base-300 shadow-sm p-space-md">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div class="lg:col-span-2">
            <label for="plans-f-fy" class="block text-sm font-bold text-primary mb-1">Fiscal Year</label>
            <select id="plans-f-fy" class="select select-sm border-base-300 w-full font-mono">
                <option value="">All FY</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="plans-f-cycle" class="block text-sm font-bold text-primary mb-1">Cycle</label>
            <select id="plans-f-cycle" class="select select-sm border-base-300 w-full font-mono">
                <option value="">All Cycles</option>
                <option value="OB">OB (Original)</option>
                <option value="MYR">MYR (Mid-Year)</option>
                <option value="FYR">FYR (Full-Year)</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="plans-f-division" class="block text-sm font-bold text-primary mb-1">Division</label>
            <select id="plans-f-division" class="select select-sm border-base-300 w-full">
                <option value="">All Divisions</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="plans-f-dept" class="block text-sm font-bold text-primary mb-1">Department</label>
            <select id="plans-f-dept" class="select select-sm border-base-300 w-full">
                <option value="">All Departments</option>
            </select>
        </div>

        <div class="lg:col-span-2">
            <label for="plans-f-cc" class="block text-sm font-bold text-primary mb-1">Cost Center</label>
            <select id="plans-f-cc" class="select select-sm border-base-300 w-full font-mono">
                <option value="">All Cost Centers</option>
            </select>
        </div>

        <div class="lg:col-span-1">
            <label for="plans-f-status" class="block text-sm font-bold text-primary mb-1">Status</label>
            <select id="plans-f-status" class="select select-sm border-base-300 w-full font-mono">
                <option value="">All</option>
                <option value="DRAFT">Draft</option>
                <option value="IN_REVIEW">In Review</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
            </select>
        </div>

        <div class="lg:col-span-1 flex justify-end">
            <button type="button" id="plans-f-reset" class="btn btn-sm btn-primary gap-1 w-full" title="Reset Filters">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
        </div>
    </div>
</div>
