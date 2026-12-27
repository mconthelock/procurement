<dialog id="purchaser-map-modal" class="modal">
    <div class="modal-box max-w-2xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="bg-primary text-white px-space-lg py-4 flex items-center justify-between">
            <div class="flex items-center gap-3">
                <span class="w-2.5 h-6 bg-accent inline-block"></span>
                <h3 id="purchaser-map-modal-title" class="text-lg font-bold tracking-tight">
                    Add Purchaser Mapping
                </h3>
            </div>
            <button type="button" id="btn-close-map-modal" class="btn btn-sm btn-ghost text-white">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="purchaser-map-form" class="p-space-lg space-y-4">
            <input type="hidden" id="map-id" value="">

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label for="map-cost-center" class="block text-sm font-semibold text-primary mb-1">
                        Cost Center ID <span class="text-error">*</span>
                    </label>
                    <input type="text" id="map-cost-center" maxlength="30" required placeholder="เช่น CC-1001 หรือ *"
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                    <span class="text-xs text-mute">ใส่ * สำหรับ Default Fallback</span>
                </div>

                <div>
                    <label for="map-step-order" class="block text-sm font-semibold text-primary mb-1">
                        Step Order <span class="text-error">*</span>
                    </label>
                    <input type="number" id="map-step-order" min="1" value="1" required
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                    <span class="text-xs text-mute">1 = Buyer, 2 = หัวหน้า Buyer</span>
                </div>

                <div>
                    <label for="map-approver-type" class="block text-sm font-semibold text-primary mb-1">
                        Approver Type <span class="text-error">*</span>
                    </label>
                    <select id="map-approver-type" class="select select-sm select-bordered w-full border-base-300">
                        <option value="EMPNO">EMPNO (ระบุ Purchaser)</option>
                        <option value="ORG_TREE_MGR">ORG_TREE_MGR (หัวหน้าของ Purchaser อัตโนมัติ)</option>
                        <option value="ORG_POS">ORG_POS (ระบุหน่วยงาน + ตำแหน่ง)</option>
                    </select>
                </div>
            </div>

            <div id="map-group-empno">
                <label for="map-purchaser-empno" class="block text-sm font-semibold text-primary mb-1">
                    Purchaser Emp No <span class="text-error">*</span>
                </label>
                <input type="text" id="map-purchaser-empno" maxlength="20" placeholder="เช่น 24010"
                    class="input input-sm input-bordered w-full font-mono border-base-300">
            </div>

            <div id="map-group-org-pos" class="hidden grid grid-cols-1 md:grid-cols-2 gap-4">
                <div id="map-field-org-id">
                    <label for="map-org-id" class="block text-sm font-semibold text-primary mb-1">
                        Approver Org Code <span class="text-error">*</span>
                    </label>
                    <input type="text" id="map-org-id" maxlength="30" placeholder="เช่น 120101"
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                </div>

                <div>
                    <label for="map-pos-no" class="block text-sm font-semibold text-primary mb-1">
                        Manager / Position Code <span class="text-error">*</span>
                    </label>
                    <input type="text" id="map-pos-no" maxlength="20" placeholder="เช่น 30 (SEM), 21 (DEM)"
                        class="input input-sm input-bordered w-full font-mono border-base-300">
                    <span class="text-xs text-mute">ระบบจะดึงหัวหน้าของ Purchaser ตามรหัสตำแหน่งนี้จาก OrgTree</span>
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-base-200">
                <div>
                    <label for="map-min-amount" class="block text-sm font-semibold text-primary mb-1">
                        Min Amount (THB)
                    </label>
                    <input type="number" id="map-min-amount" min="0" step="0.01" value="0"
                        class="input input-sm input-bordered w-full font-mono text-right border-base-300">
                </div>

                <div>
                    <label for="map-max-amount" class="block text-sm font-semibold text-primary mb-1">
                        Max Amount (THB)
                    </label>
                    <input type="number" id="map-max-amount" min="0.01" step="0.01" placeholder="Unlimited"
                        class="input input-sm input-bordered w-full font-mono text-right border-base-300">
                </div>

                <div>
                    <label for="map-role-label" class="block text-sm font-semibold text-primary mb-1">
                        Role Label
                    </label>
                    <input type="text" id="map-role-label" maxlength="100" placeholder="เช่น Buyer / Pur SEM"
                        class="input input-sm input-bordered w-full border-base-300">
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-2 border-t border-base-200">
                <div>
                    <label for="map-approval-mode" class="block text-sm font-semibold text-primary mb-1">
                        Approval Mode
                    </label>
                    <select id="map-approval-mode" class="select select-sm select-bordered w-full border-base-300">
                        <option value="ANY_IN_GROUP">ANY_IN_GROUP (ใครคนหนึ่งในกลุ่มอนุมัติได้)</option>
                        <option value="SINGLE">SINGLE (อนุมัติเดี่ยว)</option>
                    </select>
                </div>

                <div class="flex flex-wrap items-center gap-4 pt-5">
                    <label class="label cursor-pointer gap-2">
                        <input type="checkbox" id="map-is-primary" class="checkbox checkbox-sm checkbox-primary" checked>
                        <span class="text-sm font-semibold text-primary">Primary</span>
                    </label>

                    <label class="label cursor-pointer gap-2">
                        <input type="checkbox" id="map-is-active" class="checkbox checkbox-sm checkbox-primary" checked>
                        <span class="text-sm font-semibold text-primary">Active</span>
                    </label>
                </div>
            </div>

            <div class="pt-3 border-t border-base-200 flex justify-end gap-2">
                <button type="button" id="btn-cancel-map-modal" class="btn btn-sm btn-outline border-base-300">
                    Cancel
                </button>
                <button type="submit" id="btn-save-map" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">save</span>
                    <span>Save Mapping</span>
                </button>
            </div>
        </form>
    </div>
</dialog>
