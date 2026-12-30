<!-- Section 3: Precision Filter Strip -->
<div class="bg-base-100 shadow-sm border border-base-300 flex flex-col">
    <div class="p-space-md bg-base-100 grid grid-cols-1 md:grid-cols-12 gap-space-sm items-center">
        <div class="md:col-span-3">
            <label
                class="input input-sm border border-base-300 bg-base-100 flex items-center gap-2 focus-within:border-accent h-9.5 w-full">
                <span class="material-symbols-outlined text-[18px] text-mute shrink-0">search</span>
                <input id="rcv-search" type="text"
                    placeholder="Search PO #, Item, Invoice, PR #, Vendor..."
                    class="grow text-sm text-primary placeholder:text-mute outline-none border-none focus:outline-none" />
            </label>
        </div>
        <div class="md:col-span-2">
            <label
                class="input input-sm border border-base-300 bg-base-100 flex items-center gap-1.5 focus-within:border-accent h-9.5 w-full">
                <span class="material-symbols-outlined text-[18px] text-mute shrink-0">calendar_today</span>
                <input id="rcv-date-from" type="text" placeholder="Date From"
                    class="grow text-sm font-mono text-primary placeholder:text-mute outline-none border-none focus:outline-none" />
            </label>
        </div>
        <div class="md:col-span-2">
            <label
                class="input input-sm border border-base-300 bg-base-100 flex items-center gap-1.5 focus-within:border-accent h-9.5 w-full">
                <span class="material-symbols-outlined text-[18px] text-mute shrink-0">event</span>
                <input id="rcv-date-to" type="text" placeholder="Date To"
                    class="grow text-sm font-mono text-primary placeholder:text-mute outline-none border-none focus:outline-none" />
            </label>
        </div>
        <div class="md:col-span-1">
            <select id="rcv-source-filter" aria-label="Filter by Source"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">All Source</option>
                <option value="AS400_ITH">AS400</option>
                <option value="WH_SYSTEM">WH</option>
            </select>
        </div>
        <div class="md:col-span-1">
            <select id="rcv-warehouse-filter" aria-label="Filter by Warehouse"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">All WH</option>
            </select>
        </div>
        <div class="md:col-span-1">
            <select id="rcv-handover-filter" aria-label="Filter by Handover Status"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">Handover</option>
                <option value="ARRIVED_AT_WH">Arrived</option>
                <option value="READY_FOR_ISSUE">Ready</option>
                <option value="ISSUED_TO_DEPT">Issued</option>
            </select>
        </div>
        <div class="md:col-span-1">
            <select id="rcv-postatus-filter" aria-label="Filter by PO Status"
                class="select select-sm w-full h-9.5 bg-base-100 border border-base-300 text-sm focus:border-accent focus:outline-none">
                <option value="">PO Status</option>
                <option value="4">Partial</option>
                <option value="6">Closed</option>
            </select>
        </div>
        <div class="md:col-span-1">
            <button id="rcv-filter-reset"
                class="btn btn-sm btn-primary w-full h-9.5 flex items-center justify-center"
                title="Reset Filters" aria-label="Reset Filters" type="button">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
        </div>
    </div>
</div>
