<div id="tab-specs" class="product-tab-panel p-space-lg space-y-space-lg">
    <form id="form-product-detail" class="space-y-space-lg" novalidate>
        {{-- Core Procurement Columns --}}
        <div>
            <div class="flex items-center justify-between border-b border-base-200 pb-2 mb-space-md">
                <h2 class="text-base font-bold text-primary uppercase">Core Procurement Information</h2>
                <span class="text-xs text-mute font-mono">Price fields are locked (Quotation-controlled)</span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-12 gap-space-md">
                <fieldset class="fieldset md:col-span-3">
                    <label for="prod-sku" class="label text-sm font-semibold text-primary">
                        SKU <span class="text-error">*</span>
                    </label>
                    <input type="text" id="prod-sku" name="SKU"
                        class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm" maxlength="100"
                        required />
                </fieldset>

                <fieldset class="fieldset md:col-span-6">
                    <label for="prod-name" class="label text-sm font-semibold text-primary">
                        Product Name <span class="text-error">*</span>
                    </label>
                    <input type="text" id="prod-name" name="NAME"
                        class="input input-sm input-bordered w-full bg-base-100 req text-sm" maxlength="255" required />
                </fieldset>

                <fieldset class="fieldset md:col-span-3">
                    <label for="prod-unit" class="label text-sm font-semibold text-primary">
                        Unit Code (UOM) <span class="text-error">*</span>
                    </label>
                    <input type="text" id="prod-unit" name="UNIT_CODE"
                        class="input input-sm input-bordered w-full font-mono bg-base-100 req text-sm" value="Pce"
                        maxlength="20" required />
                </fieldset>

                <fieldset class="fieldset md:col-span-4">
                    <label for="prod-category" class="label text-sm font-semibold text-primary">
                        Category (Drives Dynamic Specs)
                    </label>
                    <select id="prod-category" name="CATEGORY_ID"
                        class="select select-sm select-bordered w-full text-sm">
                        <option value="">-- Uncategorized --</option>
                    </select>
                </fieldset>

                <fieldset class="fieldset md:col-span-3">
                    <label for="prod-type" class="label text-sm font-semibold text-primary">
                        Product Type
                    </label>
                    <select id="prod-type" name="PRODUCT_TYPE" class="select select-sm select-bordered w-full text-sm">
                        <option value="GOODS">GOODS</option>
                        <option value="SERVICE">SERVICE</option>
                        <option value="RENTAL">RENTAL</option>
                    </select>
                </fieldset>

                <fieldset class="fieldset md:col-span-2">
                    <label for="prod-status" class="label text-sm font-semibold text-primary">
                        Status
                    </label>
                    <select id="prod-status" name="STATUS" class="select select-sm select-bordered w-full text-sm">
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="INACTIVE">INACTIVE</option>
                        <option value="DISCONTINUED">DISCONTINUED</option>
                    </select>
                </fieldset>

                <fieldset class="fieldset md:col-span-3">
                    <label for="prod-vendor" class="label text-sm font-semibold text-primary">
                        Default Vendor Code
                    </label>
                    <input type="text" id="prod-vendor" name="DEFAULT_VENDOR_CODE"
                        class="input input-sm input-bordered w-full font-mono bg-base-100 text-sm" maxlength="50"
                        placeholder="e.g. V001" />
                </fieldset>

                <fieldset class="fieldset md:col-span-12">
                    <label for="prod-description" class="label text-sm font-semibold text-primary">
                        Description
                    </label>
                    <textarea id="prod-description" name="DESCRIPTION" rows="2"
                        class="textarea textarea-sm textarea-bordered w-full bg-base-100 text-sm"
                        placeholder="Technical notes or item description..."></textarea>
                </fieldset>
            </div>
        </div>

        {{-- Product Images Section --}}
        <div class="border border-base-300 bg-base-200/40 p-space-md space-y-space-md">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 pb-2">
                <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[20px] text-primary">photo_library</span>
                    <h3 class="text-base font-bold text-primary uppercase">Product Images</h3>
                </div>
                <span id="product-images-count" class="badge badge-sm badge-outline font-mono">0 images</span>
            </div>

            <div id="product-images-dropzone" class="product-write-only"></div>

            <div id="product-images-gallery" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-space-md">
                <div class="col-span-full text-sm text-mute py-4 text-center">
                    No product images uploaded yet.
                </div>
            </div>
        </div>

        {{-- Dynamic Technical Specs Section --}}
        <div class="border border-base-300 bg-base-200/40 p-space-md">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-base-300 pb-2 mb-space-md">
                <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[20px] text-primary">schema</span>
                    <h3 class="text-base font-bold text-primary uppercase">Dynamic Technical Specs</h3>
                </div>
                <span id="dynamic-specs-count" class="badge badge-sm badge-outline font-mono">0 fields</span>
            </div>

            <div id="dynamic-specs-container" class="grid grid-cols-1 md:grid-cols-12 gap-space-md">
                <div class="md:col-span-12 text-sm text-mute py-4 text-center">
                    Select a Category above to load its inherited &amp; category-specific technical attributes.
                </div>
            </div>
        </div>
    </form>
</div>
