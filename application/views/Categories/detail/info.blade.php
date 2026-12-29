<section class="bg-base-100 shadow-sm border border-base-300">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">folder_open</span>
            <h2 class="text-base font-bold text-primary uppercase">Category Information</h2>
        </div>
        <span class="text-xs text-mute font-mono">Adjacency List Node</span>
    </div>

    <form id="form-category-detail" class="p-space-lg grid grid-cols-1 md:grid-cols-12 gap-space-md" novalidate>
        <fieldset class="fieldset md:col-span-6">
            <label for="detail-category-name" class="label text-sm font-semibold text-primary">
                Category Name <span class="text-error">*</span>
            </label>
            <input
                type="text"
                id="detail-category-name"
                name="CATEGORY_NAME"
                class="input input-sm input-bordered w-full bg-base-100 req text-sm"
                placeholder="Enter category name..."
                maxlength="255"
                required
            />
        </fieldset>

        <fieldset class="fieldset md:col-span-6">
            <label for="detail-category-parent" class="label text-sm font-semibold text-primary">
                Parent Category
            </label>
            <select id="detail-category-parent" name="PARENT_ID" class="select select-sm select-bordered w-full text-sm">
                <option value="">-- Root Category (No Parent) --</option>
            </select>
            <p class="text-xs text-mute mt-1">
                Changing parent updates inherited dynamic attributes automatically.
            </p>
        </fieldset>

        <fieldset class="fieldset md:col-span-12">
            <label for="detail-category-owners" class="label text-sm font-semibold text-primary">
                Owners (หน่วยงานเจ้าของหมวด)
            </label>
            <select id="detail-category-owners" name="OWNERS" multiple class="select select-sm select-bordered w-full text-sm"></select>
            <p id="detail-category-owners-help" class="text-xs text-mute mt-1">
                เลือก <strong>ALL</strong> สำหรับหมวดกลาง หรือเลือก Division / Department / Section ที่เป็นเจ้าของ (เว้นว่างในหมวดย่อยเพื่อสืบทอดจากหมวดแม่)
            </p>
        </fieldset>
    </form>
</section>
