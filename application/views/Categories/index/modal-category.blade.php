<dialog id="modal-category" class="modal">
    <div class="modal-box max-w-lg bg-base-100 border border-base-300 border-t-4 border-t-accent p-0 overflow-visible">
        <div class="px-space-lg py-space-md bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2.5 h-6 bg-accent inline-block"></span>
                <h3 id="modal-category-title" class="text-lg font-bold">New Category</h3>
            </div>
            <button type="button" id="btn-close-category-modal" class="btn btn-sm btn-ghost text-white">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="form-category" class="p-space-lg space-y-space-md" novalidate>
            <input type="hidden" id="cat-modal-id" value="" />

            <fieldset class="fieldset">
                <label for="cat-modal-name" class="label text-sm font-semibold text-primary">
                    Category Name <span class="text-error">*</span>
                </label>
                <input
                    type="text"
                    id="cat-modal-name"
                    name="CATEGORY_NAME"
                    class="input input-sm input-bordered w-full bg-base-100 req text-sm"
                    placeholder="e.g. Hex Bolts"
                    maxlength="255"
                    required
                />
            </fieldset>

            <fieldset class="fieldset">
                <label for="cat-modal-parent" class="label text-sm font-semibold text-primary">
                    Parent Category <span id="cat-modal-parent-req" class="text-error hidden">*</span>
                </label>
                <select id="cat-modal-parent" name="PARENT_ID" class="select select-sm select-bordered w-full text-sm">
                    <option value="">-- Root Category (No Parent) --</option>
                </select>
                <p id="cat-modal-parent-help" class="text-xs text-mute mt-1">
                    Leave empty to create a top-level root category. Circular parent references are blocked automatically.
                </p>
            </fieldset>

            <fieldset class="fieldset category-root-only">
                <label for="cat-modal-owners" class="label text-sm font-semibold text-primary">
                    Owners (หน่วยงานเจ้าของหมวด)
                </label>
                <select id="cat-modal-owners" name="OWNERS" multiple class="select select-sm select-bordered w-full text-sm"></select>
                <p class="text-xs text-mute mt-1">
                    เลือก <strong>ALL</strong> สำหรับหมวดกลาง หรือเลือก Division / Department / Section ที่เป็นเจ้าของ (เว้นว่างในหมวดย่อยเพื่อสืบทอดจากหมวดแม่)
                </p>
            </fieldset>

            <div class="pt-space-sm border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="btn-cancel-category-modal" class="btn btn-sm btn-outline border-base-300">
                    Cancel
                </button>
                <button type="submit" id="btn-save-category" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">save</span>
                    <span>Save Category</span>
                </button>
            </div>
        </form>
    </div>
    <form method="dialog" class="modal-backdrop bg-primary/70">
        <button type="submit">close</button>
    </form>
</dialog>
