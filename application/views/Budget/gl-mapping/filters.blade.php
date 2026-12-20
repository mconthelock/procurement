{{-- Section 2: Filter Strip --}}
<div class="bg-base-100 border border-base-300 shadow-sm p-space-md">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div class="md:col-span-3">
            <label for="gl-filter-division" class="block text-sm font-bold text-primary mb-1">Division</label>
            <select id="gl-filter-division" class="select select-sm border-base-300 w-full">
                <option value="">All Divisions</option>
            </select>
        </div>

        <div class="md:col-span-3">
            <label for="gl-filter-dept" class="block text-sm font-bold text-primary mb-1">Department</label>
            <select id="gl-filter-dept" class="select select-sm border-base-300 w-full">
                <option value="">All Departments</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="gl-filter-maintype" class="block text-sm font-bold text-primary mb-1">Main Type</label>
            <select id="gl-filter-maintype" class="select select-sm border-base-300 w-full font-mono">
                <option value="">All Types</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="gl-filter-status" class="block text-sm font-bold text-primary mb-1">Mapping Status</label>
            <select id="gl-filter-status" class="select select-sm border-base-300 w-full font-mono">
                <option value="ALL">All</option>
                <option value="UNMAPPED">Unmapped Only</option>
                <option value="MAPPED">Mapped Only</option>
            </select>
        </div>

        <div class="md:col-span-2 flex justify-end">
            <button type="button" id="gl-filter-reset" class="btn btn-sm btn-primary gap-1.5 w-full md:w-auto">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reset</span>
            </button>
        </div>
    </div>
</div>
