{{-- Section 4: Add / Edit Category Dialog Modal --}}
<dialog id="cat-modal" class="modal">
    <div class="modal-box max-w-lg bg-base-100 border border-base-300 border-t-4 border-t-accent p-0 overflow-visible">
        <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2 h-5 bg-accent inline-block"></span>
                <h3 id="cat-modal-title" class="text-base font-bold uppercase tracking-wider">Add Category</h3>
            </div>
            <button type="button" id="cat-modal-close" class="btn btn-sm btn-ghost text-white px-1" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="cat-form" class="p-space-md space-y-4">
            <input type="hidden" id="cat-f-id" value="" />
            <input type="hidden" id="cat-f-parent-id" value="" />
            <input type="hidden" id="cat-f-confirm-convert" value="" />

            {{-- Parent Context Banner (for child creation / edit) --}}
            <div id="cat-f-parent-box" class="hidden bg-base-200 border border-base-300 p-3 text-sm">
                <div class="text-xs uppercase font-bold text-mute">Parent Category</div>
                <div id="cat-f-parent-label" class="font-mono font-bold text-primary mt-0.5">—</div>
            </div>

            {{-- Guardrail Warning Banner when converting a Leaf with existing budget lines --}}
            <div id="cat-f-leaf-warning" class="hidden bg-base-100 border border-warning border-l-4 border-l-warning p-3 text-sm">
                <div class="flex items-start gap-2">
                    <span class="material-symbols-outlined text-[20px] text-warning shrink-0">warning</span>
                    <div>
                        <div class="font-bold text-primary">Leaf Node Conversion Warning</div>
                        <p id="cat-f-leaf-warning-text" class="text-xs text-mute mt-0.5"></p>
                    </div>
                </div>
            </div>

            {{-- 2-Char Main Type Code (only when creating a root Main Type) --}}
            <div id="cat-f-code-wrap" class="hidden">
                <label for="cat-f-code" class="block text-sm font-bold text-primary mb-1">
                    Main Type Code (2 Characters) <span class="text-error">*</span>
                </label>
                <input type="text" id="cat-f-code" maxlength="2"
                    class="input input-sm border-base-300 bg-base-200 font-mono uppercase w-full"
                    placeholder="e.g. 40, 50, RD" />
                <p class="text-xs text-mute mt-1">รหัสประเภทหลัก 2 ตัวอักษร/ตัวเลข (จัดการโดยฝ่ายบัญชี)</p>
            </div>

            {{-- Category Name --}}
            <div>
                <label for="cat-f-name" class="block text-sm font-bold text-primary mb-1">
                    Category Name <span class="text-error">*</span>
                </label>
                <input type="text" id="cat-f-name"
                    class="input input-sm border-base-300 bg-base-200 w-full"
                    placeholder="Enter category name..." required />
            </div>

            {{-- Scope Selector (Accounting/Admin when creating child; read-only for DEPT) --}}
            <div id="cat-f-scope-wrap">
                <label for="cat-f-scope" class="block text-sm font-bold text-primary mb-1">Scope</label>
                <select id="cat-f-scope" class="select select-sm border-base-300 bg-base-200 w-full font-mono">
                    <option value="DEPT">DEPT — Department Specific</option>
                    <option value="SHARED_DEF">SHARED_DEF — Shared Category Definition</option>
                    <option value="SHARED_POOL">SHARED_POOL — Company Shared Pool</option>
                </select>
                <p id="cat-f-scope-help" class="text-xs text-mute mt-1"></p>
            </div>

            {{-- Pool Owner Cost Center Selector (Select2, only when scope === SHARED_POOL) --}}
            <div id="cat-f-pool-owner-wrap" class="hidden">
                <label for="cat-f-pool-owner" class="block text-sm font-bold text-primary mb-1">
                    Pool Owner Cost Center <span class="text-error">*</span>
                </label>
                <select id="cat-f-pool-owner" class="select select-sm border-base-300 w-full"></select>
                <p class="text-xs text-mute mt-1">หน่วยงานเจ้าของงบกองกลาง (เปิดให้ทุกแผนกเบิกใช้ได้และบันทึก Consumer)</p>
            </div>

            <div class="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="cat-modal-cancel" class="btn btn-sm btn-outline">Cancel</button>
                <button type="submit" id="cat-modal-submit" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">save</span>
                    <span>Save Category</span>
                </button>
            </div>
        </form>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
