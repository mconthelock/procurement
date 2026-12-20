{{-- Section 2: Filter & Summary Strip --}}
<div class="bg-base-100 border border-base-300 shadow-sm p-space-md flex flex-col gap-3">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        {{-- Search by Code or Name --}}
        <div class="md:col-span-5">
            <label for="cat-search" class="block text-sm font-bold text-primary mb-1">Search Category</label>
            <label class="input input-sm border-base-300 focus-within:border-accent flex items-center gap-2 w-full">
                <span class="material-symbols-outlined text-[18px] text-mute">search</span>
                <input type="text" id="cat-search" class="grow text-sm" placeholder="Filter by code, name, or GL code..." />
            </label>
        </div>

        {{-- Scope Filter --}}
        <div class="md:col-span-3">
            <label for="cat-scope-filter" class="block text-sm font-bold text-primary mb-1">Scope</label>
            <select id="cat-scope-filter" class="select select-sm border-base-300 w-full font-mono">
                <option value="ALL">All Scopes</option>
                <option value="DEPT">DEPT (Department)</option>
                <option value="SHARED_DEF">SHARED_DEF (Shared Master)</option>
                <option value="SHARED_POOL">SHARED_POOL (Shared Pool)</option>
            </select>
        </div>

        {{-- Show Inactive Toggle --}}
        <div class="md:col-span-2 flex items-center h-9">
            <label class="label cursor-pointer gap-2 p-0">
                <input type="checkbox" id="cat-show-inactive" class="checkbox checkbox-sm checkbox-primary" />
                <span class="text-sm font-semibold text-primary">Show Inactive</span>
            </label>
        </div>

        {{-- Reset --}}
        <div class="md:col-span-2 flex justify-end">
            <button type="button" id="cat-filter-reset" class="btn btn-sm btn-primary gap-1.5 w-full md:w-auto">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reset</span>
            </button>
        </div>
    </div>

    {{-- Live Tree Stats --}}
    <div class="pt-2 border-t border-base-200 flex flex-wrap items-center justify-between gap-3 text-xs text-mute">
        <div class="flex flex-wrap items-center gap-3">
            <span>Total Nodes: <strong id="cat-stat-total" class="font-mono text-primary">0</strong></span>
            <span>Main Types: <strong id="cat-stat-main" class="font-mono text-primary">0</strong></span>
            <span>Leaf Nodes (Input): <strong id="cat-stat-leaf" class="font-mono text-success">0</strong></span>
            <span>GL Mapped: <strong id="cat-stat-gl" class="font-mono text-info">0</strong></span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-success badge-outline font-mono">Leaf</span>
            <span>= Budget Input Allowed (Auto-Rollup to Parents)</span>
        </div>
    </div>
</div>
