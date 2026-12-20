<dialog id="modal-product" class="modal">
    <div class="modal-box max-w-2xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0 overflow-visible">
        <div class="px-space-lg py-space-md bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2.5 h-6 bg-accent inline-block"></span>
                <h3 id="modal-product-title" class="text-lg font-bold">New Product</h3>
            </div>
            <button type="button" id="btn-close-product-modal" class="btn btn-sm btn-ghost text-white">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="form-modal-product" class="p-space-lg space-y-space-md" novalidate>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                <fieldset class="fieldset">
                    <label for="prod-modal-sku" class="label text-sm font-semibold text-primary">
                        SKU <span class="text-error">*</span>
                    </label>
                    <input
                        type="text"
                        id="prod-modal-sku"
                        name="SKU"
                        class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm"
                        placeholder="e.g. BOLT-M10-120"
                        maxlength="100"
                        required
                    />
                </fieldset>

                <fieldset class="fieldset">
                    <label for="prod-modal-unit" class="label text-sm font-semibold text-primary">
                        Unit Code (UOM) <span class="text-error">*</span>
                    </label>
                    <input
                        type="text"
                        id="prod-modal-unit"
                        name="UNIT_CODE"
                        class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm"
                        value="Pce"
                        maxlength="20"
                        required
                    />
                </fieldset>
            </div>

            <fieldset class="fieldset">
                <label for="prod-modal-name" class="label text-sm font-semibold text-primary">
                    Product Name <span class="text-error">*</span>
                </label>
                <input
                    type="text"
                    id="prod-modal-name"
                    name="NAME"
                    class="input input-sm input-bordered w-full bg-base-100 req text-sm"
                    placeholder="Enter product name..."
                    maxlength="255"
                    required
                />
            </fieldset>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-space-md">
                <fieldset class="fieldset">
                    <label for="prod-modal-type" class="label text-sm font-semibold text-primary">
                        Product Type
                    </label>
                    <select id="prod-modal-type" name="PRODUCT_TYPE" class="select select-sm select-bordered w-full text-sm">
                        <option value="GOODS">GOODS</option>
                        <option value="SERVICE">SERVICE</option>
                        <option value="RENTAL">RENTAL</option>
                    </select>
                </fieldset>

                <fieldset class="fieldset">
                    <label for="prod-modal-status" class="label text-sm font-semibold text-primary">
                        Status
                    </label>
                    <select id="prod-modal-status" name="STATUS" class="select select-sm select-bordered w-full text-sm">
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                        <option value="DISCONTINUED">DISCONTINUED</option>
                    </select>
                </fieldset>

                <fieldset class="fieldset">
                    <label for="prod-modal-vendor" class="label text-sm font-semibold text-primary">
                        Default Vendor Code
                    </label>
                    <input
                        type="text"
                        id="prod-modal-vendor"
                        name="DEFAULT_VENDOR_CODE"
                        class="input input-sm input-bordered w-full font-mono bg-base-100 text-sm"
                        placeholder="Optional"
                        maxlength="50"
                    />
                </fieldset>
            </div>

            <fieldset class="fieldset">
                <label for="prod-modal-category" class="label text-sm font-semibold text-primary">
                    Category
                </label>
                <select id="prod-modal-category" name="CATEGORY_ID" class="select select-sm select-bordered w-full text-sm">
                    <option value="">-- Uncategorized --</option>
                </select>
            </fieldset>

            <fieldset class="fieldset">
                <label for="prod-modal-description" class="label text-sm font-semibold text-primary">
                    Description
                </label>
                <textarea
                    id="prod-modal-description"
                    name="DESCRIPTION"
                    rows="2"
                    class="textarea textarea-sm textarea-bordered w-full bg-base-100 text-sm"
                    placeholder="Optional description..."
                ></textarea>
            </fieldset>

            <div class="pt-space-sm border-t border-base-200 flex items-center justify-between gap-2">
                <span class="text-xs text-mute">
                    Pricing is managed exclusively via approved Quotations.
                </span>
                <div class="flex items-center gap-2">
                    <button type="button" id="btn-cancel-product-modal" class="btn btn-sm btn-outline border-base-300">
                        Cancel
                    </button>
                    <button type="submit" id="btn-save-product-modal" class="btn btn-sm btn-primary gap-1.5">
                        <span class="material-symbols-outlined text-[18px]">save</span>
                        <span>Create &amp; Edit Specs</span>
                    </button>
                </div>
            </div>
        </form>
    </div>
    <form method="dialog" class="modal-backdrop bg-primary/70">
        <button type="submit">close</button>
    </form>
</dialog>
