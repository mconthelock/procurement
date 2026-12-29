<!-- Section 3: Status Navigation Tabs & Precision Filter Strip -->
<div class="bg-base-100 shadow-sm border border-base-300 flex flex-col">
    <!-- Status Navigation Tabs (Grouped SCM Lifecycle) -->
    <div class="flex items-center border-b border-base-200 overflow-x-auto px-space-md pt-2" id="poStatusTabs"
        role="tablist" aria-label="Purchase Order Status Filters">
        <button
            class="po-status-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-bold text-primary border-b-2 border-primary text-nowrap cursor-pointer"
            data-group="" type="button" role="tab" aria-selected="true">
            <span>All Orders</span>
            <span class="badge badge-sm badge-primary font-mono" id="tab-count-all">0</span>
        </button>
        <button
            class="po-status-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors"
            data-group="APPROVAL" type="button" role="tab" aria-selected="false">
            <span class="flex items-center gap-1.5">
                <span class="w-2 h-2 bg-warning"></span>
                Approval / Webform
            </span>
            <span class="badge badge-sm badge-warning font-mono font-bold" id="tab-count-approval">0</span>
        </button>
        <button
            class="po-status-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors"
            data-group="AWAITING_SUPPLIER" type="button" role="tab" aria-selected="false">
            <span class="flex items-center gap-1.5">
                <span class="w-2 h-2 bg-error"></span>
                Awaiting Supplier
            </span>
            <span class="badge badge-sm badge-error font-mono font-bold" id="tab-count-awaiting">0</span>
        </button>
        <button
            class="po-status-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors"
            data-group="IN_PROGRESS" type="button" role="tab" aria-selected="false">
            <span class="flex items-center gap-1.5">
                <span class="w-2 h-2 bg-info"></span>
                Acknowledged / Partial
            </span>
            <span class="badge badge-sm badge-info font-mono font-bold" id="tab-count-progress">0</span>
        </button>
        <button
            class="po-status-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors"
            data-group="COMPLETED" type="button" role="tab" aria-selected="false">
            <span class="flex items-center gap-1.5">
                <span class="w-2 h-2 bg-success"></span>
                Shipped / Closed
            </span>
            <span class="badge badge-sm badge-success font-mono font-bold" id="tab-count-completed">0</span>
        </button>
        <button
            class="po-status-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors"
            data-group="CANCELLED" type="button" role="tab" aria-selected="false">
            <span>Cancelled</span>
            <span class="badge badge-sm badge-ghost font-mono" id="tab-count-cancelled">0</span>
        </button>
    </div>

    <!-- Advanced Filter Form Controls (12-Column Grid) -->
    <div class="p-space-md bg-base-100 grid grid-cols-1 md:grid-cols-12 gap-space-sm items-center">
        <div class="md:col-span-4">
            <label
                class="input input-sm border border-base-300 bg-base-100 flex items-center gap-2 focus-within:border-accent h-9.5 w-full">
                <span class="material-symbols-outlined text-[18px] text-mute shrink-0">search</span>
                <input id="po-search" type="text"
                    placeholder="Search PO #, Vendor, Part No., Drawing, Plant..."
                    class="grow text-sm text-primary placeholder:text-mute outline-none border-none focus:outline-none" />
            </label>
        </div>
        <div class="md:col-span-3">
            <select id="po-vendor-filter" aria-label="Filter by Vendor"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">All Vendor Codes</option>
            </select>
        </div>
        <div class="md:col-span-2">
            <select id="po-plant-filter" aria-label="Filter by Ship-To Plant"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">All Ship-To Plants</option>
            </select>
        </div>
        <div class="md:col-span-2">
            <select id="po-status-filter" aria-label="Filter by Exact Status"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">All 11 Statuses</option>
                <option value="DRAFT_APPROVAL">Draft Approval</option>
                <option value="PENDING_APPROVAL">Pending Approval</option>
                <option value="RETURNED">Returned</option>
                <option value="REJECTED">Rejected</option>
                <option value="ISSUED">Issued</option>
                <option value="READ">Read by Supplier</option>
                <option value="ACKNOWLEDGED">Acknowledged</option>
                <option value="PARTIAL_SHIPPED">Partial Shipped</option>
                <option value="SHIPPED">Shipped</option>
                <option value="CLOSED">Closed</option>
                <option value="CANCELLED">Cancelled</option>
            </select>
        </div>
        <div>
            <button id="po-filter-reset"
                class="btn btn-sm btn-primary w-full h-9.5 flex items-center justify-center"
                title="Reset Filters" aria-label="Reset Filters" type="button">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
        </div>
    </div>
</div>
