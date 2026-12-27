<section class="bg-base-100 shadow-sm overflow-hidden border border-base-300">
    <div class="px-space-md py-3 border-b border-base-200 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-sm">
            <span class="material-symbols-outlined text-[18px] text-primary">receipt_long</span>
            <span class="font-bold text-primary">Purchase Requisition Register</span>
            <span id="pr-count-badge" class="badge badge-sm badge-neutral font-mono">0</span>
        </div>
    </div>

    <div class="overflow-x-auto">
        <table id="pr-list-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>PR No / Form No</th>
                    <th>Quotation &amp; Vendor</th>
                    <th>Requester / CC</th>
                    <th class="text-right">Total (THB)</th>
                    <th>Approval Stage</th>
                    <th class="text-center">Status</th>
                    <th class="text-center w-36">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
