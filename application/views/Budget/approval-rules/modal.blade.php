<dialog id="budget-rule-modal" class="modal">
    <div class="modal-box max-w-2xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="bg-primary text-white px-space-lg py-4 flex items-center justify-between">
            <div class="flex items-center gap-3">
                <span class="w-2.5 h-6 bg-accent inline-block"></span>
                <h3 id="budget-rule-modal-title" class="text-lg font-bold tracking-tight">
                    Add Budget Approval Rule
                </h3>
            </div>
            <button type="button" id="btn-close-rule-modal" class="btn btn-sm btn-ghost text-white">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="budget-rule-form" class="p-space-lg space-y-4">
            <input type="hidden" id="rule-id" value="">

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label for="rule-category-id" class="block text-sm font-semibold text-primary mb-1">
                        Budget Category (หมวดงบเฉพาะเจาะจง)
                    </label>
                    <select id="rule-category-id" class="select select-sm select-bordered w-full border-base-300">
                        <option value="">-- Fallback by Main Type --</option>
                    </select>
                </div>

                <div>
                    <label for="rule-main-type" class="block text-sm font-semibold text-primary mb-1">
                        Main Type (กลุ่มงบหลัก)
                    </label>
                    <select id="rule-main-type" class="select select-sm select-bordered w-full border-base-300">
                        <option value="">-- Select Main Type --</option>
                    </select>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label for="rule-step-order" class="block text-sm font-semibold text-primary mb-1">
                        Step Order <span class="text-error">*</span>
                    </label>
                    <input type="number" id="rule-step-order" min="1" value="1" required
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                    <span class="text-xs text-mute">เช่น 1 = DEM, 2 = DIM</span>
                </div>

                <div>
                    <label for="rule-min-amount" class="block text-sm font-semibold text-primary mb-1">
                        Min Amount (THB) <span class="text-error">*</span>
                    </label>
                    <input type="number" id="rule-min-amount" min="0" step="0.01" value="0" required
                        class="input input-sm input-bordered w-full font-mono text-right border-base-300">
                    <span class="text-xs text-mute">รวมยอดขั้นต่ำ (&gt;=)</span>
                </div>

                <div>
                    <label for="rule-max-amount" class="block text-sm font-semibold text-primary mb-1">
                        Max Amount (THB)
                    </label>
                    <input type="number" id="rule-max-amount" min="0.01" step="0.01" placeholder="Unlimited"
                        class="input input-sm input-bordered w-full font-mono text-right border-base-300">
                    <span class="text-xs text-mute">เว้นว่าง = ไม่จำกัด (&lt;)</span>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-base-200">
                <div>
                    <label for="rule-approver-type" class="block text-sm font-semibold text-primary mb-1">
                        Approver Type <span class="text-error">*</span>
                    </label>
                    <select id="rule-approver-type" class="select select-sm select-bordered w-full border-base-300">
                        <option value="ORG_POS">ORG_POS (ตามหน่วยงาน + ตำแหน่ง)</option>
                        <option value="EMPNO">EMPNO (ระบุรหัสพนักงานตรงตัว)</option>
                    </select>
                </div>

                <div>
                    <label for="rule-role-label" class="block text-sm font-semibold text-primary mb-1">
                        Role Label
                    </label>
                    <input type="text" id="rule-role-label" maxlength="100" placeholder="เช่น Budget DEM / Budget DIM"
                        class="input input-sm input-bordered w-full border-base-300">
                </div>
            </div>

            <div id="group-org-pos" class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label for="rule-org-id" class="block text-sm font-semibold text-primary mb-1">
                        Approver Org Code <span class="text-error">*</span>
                    </label>
                    <input type="text" id="rule-org-id" maxlength="30" placeholder="เช่น 050101"
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                </div>

                <div>
                    <label for="rule-pos-no" class="block text-sm font-semibold text-primary mb-1">
                        Position Code <span class="text-error">*</span>
                    </label>
                    <input type="text" id="rule-pos-no" maxlength="20" placeholder="เช่น 30 (DEM), 21 (DIM)"
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                </div>
            </div>

            <div id="group-empno" class="hidden">
                <label for="rule-empno" class="block text-sm font-semibold text-primary mb-1">
                    Approver Emp No <span class="text-error">*</span>
                </label>
                <input type="text" id="rule-empno" maxlength="20" placeholder="เช่น 24001"
                    class="input input-sm input-bordered w-full font-mono border-base-300">
            </div>

            <div class="pt-2 border-t border-base-200 flex items-center justify-between">
                <label class="label cursor-pointer gap-2">
                    <input type="checkbox" id="rule-is-active" class="checkbox checkbox-sm checkbox-primary" checked>
                    <span class="text-sm font-semibold text-primary">Active (เปิดใช้งาน)</span>
                </label>

                <div class="flex items-center gap-2">
                    <button type="button" id="btn-cancel-rule-modal" class="btn btn-sm btn-outline border-base-300">
                        Cancel
                    </button>
                    <button type="submit" id="btn-save-rule" class="btn btn-sm btn-primary gap-1.5">
                        <span class="material-symbols-outlined text-[18px]">save</span>
                        <span>Save Rule</span>
                    </button>
                </div>
            </div>
        </form>
    </div>
</dialog>
