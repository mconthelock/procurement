<section class="bg-base-100 shadow-sm border border-base-300 p-space-md">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-space-sm items-end">
        <div class="md:col-span-4">
            <label for="filter-main-type" class="block text-sm font-semibold text-primary mb-1">
                Main Type (กลุ่มงบหลัก)
            </label>
            <select id="filter-main-type" class="select select-sm select-bordered w-full border-base-300">
                <option value="">All Main Types</option>
            </select>
        </div>

        <div class="md:col-span-4">
            <label for="filter-category" class="block text-sm font-semibold text-primary mb-1">
                Budget Category (หมวดงบประมาณ)
            </label>
            <select id="filter-category" class="select select-sm select-bordered w-full border-base-300">
                <option value="">All Categories</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label class="label cursor-pointer justify-start gap-2 pt-5">
                <input type="checkbox" id="filter-include-inactive" class="checkbox checkbox-sm checkbox-primary">
                <span class="text-sm text-primary">Include Inactive</span>
            </label>
        </div>

        <div class="md:col-span-2 flex justify-end gap-2">
            <button type="button" id="btn-reset-filters" class="btn btn-sm btn-primary gap-1.5 w-full md:w-auto">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reset</span>
            </button>
        </div>
    </div>
</section>
