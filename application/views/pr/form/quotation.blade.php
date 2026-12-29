<section class="bg-base-100 shadow-sm border border-base-300 p-space-lg space-y-4">
    <div class="flex items-center justify-between border-b border-base-200 pb-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">description</span>
            <h2 class="text-base font-bold text-primary">1. Approved Quotation &amp; Requisition Header</h2>
        </div>
        <a id="qt-doc-link" href="#" target="_blank" rel="noopener noreferrer"
            class="hidden btn btn-sm btn-outline border-base-300 gap-1">
            <span class="material-symbols-outlined text-[16px]">picture_as_pdf</span>
            <span>View Quotation PDF</span>
        </a>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div class="md:col-span-6">
            <label for="pr-quotation-id" class="block text-sm font-semibold text-primary mb-1">
                Approved Quotation <span class="text-error">*</span>
            </label>
            <select id="pr-quotation-id" required class="select select-sm select-bordered w-full border-base-300">
                <option value="">-- Select Approved Quotation --</option>
            </select>
            <div id="qt-meta-info" class="text-xs text-mute font-mono mt-1"></div>
        </div>

        <div class="md:col-span-3">
            <label for="pr-requester-empno" class="block text-sm font-semibold text-primary mb-1">
                Requester Emp No <span class="text-error">*</span>
            </label>
            <input type="text" id="pr-requester-empno" required maxlength="20" placeholder="เช่น 24001"
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-3">
            <label for="pr-cost-center" class="block text-sm font-semibold text-primary mb-1">
                Cost Center ID <span class="text-error">*</span>
            </label>
            <input type="text" id="pr-cost-center" required maxlength="30" placeholder="เช่น CC-1001"
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-3">
            <label for="pr-date" class="block text-sm font-semibold text-primary mb-1">
                PR Date <span class="text-error">*</span>
            </label>
            <input type="date" id="pr-date" required
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-3">
            <label for="pr-required-date" class="block text-sm font-semibold text-primary mb-1">
                Required Delivery Date <span class="text-error">*</span>
            </label>
            <input type="date" id="pr-required-date" required
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-3">
            <label for="pr-dept-id" class="block text-sm font-semibold text-primary mb-1">
                Department Code
            </label>
            <input type="text" id="pr-dept-id" maxlength="30" placeholder="Optional"
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-3">
            <label for="pr-exchange-rate" class="block text-sm font-semibold text-primary mb-1">
                Exchange Rate (to THB)
            </label>
            <input type="number" id="pr-exchange-rate" min="0.000001" step="0.0001" value="1"
                class="input input-sm input-bordered w-full font-mono text-right border-base-300">
        </div>

        <div class="md:col-span-6">
            <label for="pr-purpose" class="block text-sm font-semibold text-primary mb-1">
                Purpose / Justification <span class="text-error">*</span>
            </label>
            <input type="text" id="pr-purpose" required maxlength="500"
                placeholder="ระบุเหตุผลและความจำเป็นในการขอซื้อ"
                class="input input-sm input-bordered w-full border-base-300">
        </div>

        <div class="md:col-span-3">
            <label for="pr-budget-req-form-no" class="block text-sm font-semibold text-primary mb-1">
                Budget Requisition Form No <span id="pr-budget-req-req-star" class="text-error hidden">*</span>
            </label>
            <input type="text" id="pr-budget-req-form-no" maxlength="100"
                placeholder="เช่น IEBGP-26-0001"
                class="input input-sm input-bordered w-full font-mono border-base-300">
            <div id="pr-budget-req-hint" class="text-xs text-mute mt-1">
                บังคับระบุก่อนส่งอนุมัติเมื่อยอดรวม &ge; 100,000 THB
            </div>
        </div>

        <div class="md:col-span-3">
            <label for="pr-remarks" class="block text-sm font-semibold text-primary mb-1">
                Remarks
            </label>
            <input type="text" id="pr-remarks" placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"
                class="input input-sm input-bordered w-full border-base-300">
        </div>
    </div>
</section>
