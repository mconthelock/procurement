<section class="bg-base-100 shadow-sm border border-base-300 p-space-md">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-space-sm items-end">
        <div class="md:col-span-3">
            <label for="qt-filter-keyword" class="label text-sm font-semibold text-primary py-1">
                Keyword (Quotation No / Vendor)
            </label>
            <label class="input input-sm input-bordered w-full flex items-center gap-2 focus-within:border-accent">
                <span class="material-symbols-outlined text-[18px] text-mute">search</span>
                <input type="text" id="qt-filter-keyword" class="grow text-sm" placeholder="Search quotation no or vendor..." />
            </label>
        </div>

        <div class="md:col-span-3">
            <label for="qt-filter-vendor" class="label text-sm font-semibold text-primary py-1">
                Vendor
            </label>
            <select id="qt-filter-vendor" class="select select-sm select-bordered w-full text-sm">
                <option value="">All Vendors</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="qt-filter-status" class="label text-sm font-semibold text-primary py-1">
                Status
            </label>
            <select id="qt-filter-status" class="select select-sm select-bordered w-full text-sm">
                <option value="">All Status</option>
                <option value="DRAFT">DRAFT</option>
                <option value="PENDING">PENDING</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
                <option value="EXPIRED">EXPIRED</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="qt-filter-valid-from" class="label text-sm font-semibold text-primary py-1">
                Valid From
            </label>
            <input type="text" id="qt-filter-valid-from" class="input input-sm input-bordered w-full font-mono text-sm" placeholder="YYYY-MM-DD" />
        </div>

        <div class="md:col-span-2">
            <label for="qt-filter-valid-to" class="label text-sm font-semibold text-primary py-1">
                Valid To
            </label>
            <input type="text" id="qt-filter-valid-to" class="input input-sm input-bordered w-full font-mono text-sm" placeholder="YYYY-MM-DD" />
        </div>
    </div>

    <div class="mt-space-sm pt-space-sm border-t border-base-200 flex items-center justify-end gap-2">
        <button type="button" id="btn-qt-reset-filters" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            <span>Reset</span>
        </button>
        <button type="button" id="btn-qt-apply-filters" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">filter_alt</span>
            <span>Filter</span>
        </button>
    </div>
</section>
