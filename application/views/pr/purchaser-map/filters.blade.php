<section class="bg-base-100 shadow-sm border border-base-300 p-space-md">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-space-sm items-end">
        <div class="md:col-span-4">
            <label for="filter-cost-center" class="block text-sm font-semibold text-primary mb-1">
                Cost Center ID
            </label>
            <input type="text" id="filter-cost-center" placeholder="เช่น CC-1001 หรือ *"
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-4">
            <label for="filter-purchaser-empno" class="block text-sm font-semibold text-primary mb-1">
                Purchaser Emp No
            </label>
            <input type="text" id="filter-purchaser-empno" placeholder="เช่น 24010"
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-2">
            <label class="label cursor-pointer justify-start gap-2 pt-5">
                <input type="checkbox" id="filter-include-inactive" class="checkbox checkbox-sm checkbox-primary">
                <span class="text-sm text-primary">Include Inactive</span>
            </label>
        </div>

        <div class="md:col-span-2 flex justify-end gap-2">
            <button type="button" id="btn-search-map" class="btn btn-sm btn-primary gap-1">
                <span class="material-symbols-outlined text-[18px]">search</span>
                <span>Filter</span>
            </button>
            <button type="button" id="btn-reset-map" class="btn btn-sm btn-outline border-base-300" title="Reset">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
        </div>
    </div>
</section>
