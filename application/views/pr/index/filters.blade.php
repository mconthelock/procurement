<section class="bg-base-100 shadow-sm border border-base-300 p-space-md">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-space-sm items-end">
        <div class="md:col-span-3">
            <label for="filter-pr-search" class="block text-sm font-semibold text-primary mb-1">Search</label>
            <input type="text" id="filter-pr-search" placeholder="PR No, Form No, Quotation, Vendor..."
                class="input input-sm input-bordered w-full border-base-300">
        </div>

        <div class="md:col-span-2">
            <label for="filter-pr-status" class="block text-sm font-semibold text-primary mb-1">Status</label>
            <select id="filter-pr-status" class="select select-sm select-bordered w-full border-base-300">
                <option value="">All Statuses</option>
                <option value="DRAFT">DRAFT</option>
                <option value="PENDING_APPROVAL">PENDING_APPROVAL</option>
                <option value="RETURNED">RETURNED</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="CONVERTED_TO_PO">CONVERTED_TO_PO</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="filter-pr-group" class="block text-sm font-semibold text-primary mb-1">Approval Stage</label>
            <select id="filter-pr-group" class="select select-sm select-bordered w-full border-base-300">
                <option value="">All Stages</option>
                <option value="REQ_GRP">1. Requestor Group</option>
                <option value="BUDGET_GRP">2. Budget Group</option>
                <option value="PUR_GRP">3. Purchaser Group</option>
                <option value="REQ_START">Returned to Requester</option>
            </select>
        </div>

        <div class="md:col-span-2">
            <label for="filter-pr-cc" class="block text-sm font-semibold text-primary mb-1">Cost Center</label>
            <input type="text" id="filter-pr-cc" placeholder="เช่น CC-1001"
                class="input input-sm input-bordered w-full font-mono border-base-300">
        </div>

        <div class="md:col-span-3 flex justify-end gap-2">
            <button type="button" id="btn-search-pr" class="btn btn-sm btn-primary gap-1.5">
                <span class="material-symbols-outlined text-[18px]">search</span>
                <span>Filter</span>
            </button>
            <button type="button" id="btn-reset-pr" class="btn btn-sm btn-outline border-base-300 gap-1">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reset</span>
            </button>
        </div>
    </div>
</section>
