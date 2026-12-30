<!-- Section 4: Enterprise Receiving Data Table -->
<div class="bg-base-100 shadow-sm overflow-hidden border border-base-300">
    <div
        class="px-space-md py-3 bg-base-100 border-b border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-sm text-primary font-semibold">
            <span class="material-symbols-outlined text-[18px]">local_shipping</span>
            <span>Receiving Transactions</span>
            <span id="rcv-count-badge" class="badge badge-sm badge-primary font-mono">0</span>
        </div>
        <div class="text-xs text-mute font-mono" id="rcv-scope-label">
            Scope: Loading...
        </div>
    </div>

    <div class="overflow-x-auto">
        <table id="receiving-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Received At</th>
                    <th>Source</th>
                    <th>PO # / PR #</th>
                    <th>Item / Description</th>
                    <th class="text-right">Qty</th>
                    <th class="text-right">QC Reject / Net Good</th>
                    <th>Warehouse / Loc</th>
                    <th>Invoice / GR</th>
                    <th>Handover</th>
                    <th>PO Status</th>
                    <th class="text-center">Action</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
