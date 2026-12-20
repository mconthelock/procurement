{{-- Section 3: Budget Ledger DataTable --}}
<div class="bg-base-100 border border-base-300 shadow-sm overflow-hidden">
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span>Showing <strong id="tx-table-count" class="font-mono text-primary">0</strong> Transaction(s)</span>
        <span class="font-mono">Foreign Currency PR/PO converted to THB at document FX rate</span>
    </div>

    <div class="overflow-x-auto">
        <table id="tx-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Document</th>
                    <th>Date / FY Month</th>
                    <th>Category</th>
                    <th>Owner CC</th>
                    <th>Consumer CC</th>
                    <th class="text-right">Orig. Currency</th>
                    <th class="text-right">Amount (THB)</th>
                    <th class="text-center">Tx Type</th>
                    <th class="text-center">YTD Control</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
