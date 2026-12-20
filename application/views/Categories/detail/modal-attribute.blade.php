<dialog id="modal-attribute" class="modal">
    <div class="modal-box max-w-xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0 overflow-visible">
        <div class="px-space-lg py-space-md bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2.5 h-6 bg-accent inline-block"></span>
                <h3 id="modal-attribute-title" class="text-lg font-bold">Add Dynamic Attribute</h3>
            </div>
            <button type="button" id="btn-close-attribute-modal" class="btn btn-sm btn-ghost text-white">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="form-attribute" class="p-space-lg space-y-space-md" novalidate>
            <input type="hidden" id="attr-modal-id" value="" />

            <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                <fieldset class="fieldset">
                    <label for="attr-modal-name" class="label text-sm font-semibold text-primary">
                        Attribute Name <span class="text-error">*</span>
                    </label>
                    <input
                        type="text"
                        id="attr-modal-name"
                        name="NAME"
                        class="input input-sm input-bordered w-full bg-base-100 font-mono req text-sm"
                        placeholder="e.g. thread_size"
                        maxlength="100"
                        required
                    />
                </fieldset>

                <fieldset class="fieldset">
                    <label for="attr-modal-data-type" class="label text-sm font-semibold text-primary">
                        Data Type <span class="text-error">*</span>
                    </label>
                    <select id="attr-modal-data-type" name="DATA_TYPE" class="select select-sm select-bordered w-full text-sm">
                        <option value="text">text (Free Text)</option>
                        <option value="number">number (Numeric)</option>
                        <option value="option">option (Dropdown / Select)</option>
                    </select>
                </fieldset>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-space-md items-end">
                <fieldset class="fieldset">
                    <label for="attr-modal-option-source" class="label text-sm font-semibold text-primary">
                        Option Source
                    </label>
                    <select id="attr-modal-option-source" name="OPTION_SOURCE" class="select select-sm select-bordered w-full text-sm">
                        <option value="none">none (No Options)</option>
                        <option value="fixed">fixed (JSON Option List)</option>
                        <option value="function">function (Whitelisted Lookup)</option>
                    </select>
                </fieldset>

                <fieldset class="fieldset pb-1">
                    <label class="label cursor-pointer justify-start gap-2">
                        <input type="checkbox" id="attr-modal-required" name="IS_REQUIRED" class="checkbox checkbox-sm checkbox-primary" />
                        <span class="text-sm font-semibold text-primary">Required Spec (IS_REQUIRED)</span>
                    </label>
                </fieldset>
            </div>

            {{-- Dynamic FIXED_OPTIONS JSON Editor --}}
            <div id="attr-fixed-options-group" class="hidden border border-base-300 bg-base-200 p-space-md space-y-2">
                <div class="flex items-center justify-between gap-2">
                    <label class="text-sm font-semibold text-primary">
                        Fixed Options (JSON Array) <span class="text-error">*</span>
                    </label>
                    <span class="text-xs text-mute font-mono">Add tags or edit values</span>
                </div>

                <div class="flex items-center gap-2">
                    <input
                        type="text"
                        id="attr-fixed-option-input"
                        class="input input-sm input-bordered grow bg-base-100 text-sm"
                        placeholder="Type option value and click Add (e.g. SUS304)"
                    />
                    <button type="button" id="btn-add-fixed-option" class="btn btn-sm btn-outline border-primary bg-base-100">
                        <span class="material-symbols-outlined text-[18px]">add</span>
                        <span>Add</span>
                    </button>
                </div>

                <div id="attr-fixed-options-chips" class="flex flex-wrap gap-1.5 pt-1 min-h-8"></div>

                <textarea
                    id="attr-modal-fixed-json"
                    rows="2"
                    class="textarea textarea-sm textarea-bordered w-full font-mono text-sm bg-base-100"
                    placeholder='["SUS304", "SUS316", "Steel 8.8"]'
                ></textarea>
            </div>

            {{-- Dynamic FUNCTION_NAME Selector --}}
            <div id="attr-function-name-group" class="hidden border border-base-300 bg-base-200 p-space-md space-y-2">
                <label for="attr-modal-function-name" class="label text-sm font-semibold text-primary py-0">
                    Registered Lookup Function <span class="text-error">*</span>
                </label>
                <select id="attr-modal-function-name" name="FUNCTION_NAME" class="select select-sm select-bordered w-full text-sm">
                    <option value="">-- Select Registered Function --</option>
                </select>
                <p class="text-xs text-mute">
                    Resolved securely on the server via the OptionFunctionRegistry whitelist.
                </p>
            </div>

            <div class="pt-space-sm border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="btn-cancel-attribute-modal" class="btn btn-sm btn-outline border-base-300">
                    Cancel
                </button>
                <button type="submit" id="btn-save-attribute" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">save</span>
                    <span>Save Attribute</span>
                </button>
            </div>
        </form>
    </div>
    <form method="dialog" class="modal-backdrop bg-primary/70">
        <button type="submit">close</button>
    </form>
</dialog>
