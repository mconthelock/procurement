<section class="lg:col-span-4 bg-base-100 shadow-sm border border-base-300 flex flex-col">
    <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px]">account_tree</span>
            <h2 class="text-base font-bold tracking-wide uppercase">Category Tree</h2>
        </div>
        <span id="tree-total-badge" class="badge badge-sm bg-base-100 text-primary font-mono font-bold">0</span>
    </div>

    <div class="p-space-md border-b border-base-200 flex items-center gap-2">
        <label class="input input-sm input-bordered w-full flex items-center gap-2 focus-within:border-accent">
            <span class="material-symbols-outlined text-[18px] text-mute">search</span>
            <input type="text" id="tree-search-input" class="grow text-sm" placeholder="Filter tree nodes..." />
        </label>
        <button type="button" id="btn-tree-clear-filter" class="btn btn-sm btn-outline border-base-300" title="Show All">
            <span class="material-symbols-outlined text-[18px]">restart_alt</span>
        </button>
    </div>

    <div id="category-tree-container" class="p-space-md max-h-[620px] overflow-y-auto text-sm">
        <div class="flex items-center justify-center py-8 text-mute gap-2">
            <span class="loading loading-spinner loading-sm"></span>
            <span>Loading category tree...</span>
        </div>
    </div>
</section>
