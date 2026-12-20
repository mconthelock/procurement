<section class="bg-base-100 shadow-sm border border-base-300 p-space-md">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-space-sm items-end">
        <div class="md:col-span-3">
            <label for="filter-keyword" class="label text-sm font-semibold text-primary py-1">
                Keyword (SKU / Name)
            </label>
            <label class="input input-sm input-bordered w-full flex items-center gap-2 focus-within:border-accent">
                <span class="material-symbols-outlined text-[18px] text-mute">search</span>
                <input type="text" id="filter-keyword" class="grow text-sm" placeholder="Search SKU or product name..." />
            </label>
        </div>

        <div class="md:col-span-3">
            <label for="filter-category" class="label text-sm font-semibold text-primary py-1">
                Category (Subtree)
            </label>
            <select id="filter-category" class="select select-sm select-bordered w-full text-sm">
                <option value="">All Categories</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="filter-product-type" class="label text-sm font-semibold text-primary py-1">
                Product Type
            </label>
            <select id="filter-product-type" class="select select-sm select-bordered w-full text-sm">
                <option value="">All Types</option>
                <option value="GOODS">GOODS</option>
                <option value="SERVICE">SERVICE</option>
                <option value="RENTAL">RENTAL</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="filter-status" class="label text-sm font-semibold text-primary py-1">
                Status
            </label>
            <select id="filter-status" class="select select-sm select-bordered w-full text-sm">
                <option value="">All Status</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="DISCONTINUED">DISCONTINUED</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="filter-vendor" class="label text-sm font-semibold text-primary py-1">
                Default Vendor
            </label>
            <select id="filter-vendor" class="select select-sm select-bordered w-full text-sm">
                <option value="">All Vendors</option>
            </select>
        </div>
    </div>

    <div class="mt-space-sm pt-space-sm border-t border-base-200 flex items-center justify-end gap-2">
        <button type="button" id="btn-reset-filters" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            <span>Reset</span>
        </button>
        <button type="button" id="btn-apply-filters" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">filter_alt</span>
            <span>Search</span>
        </button>
    </div>
</section>
