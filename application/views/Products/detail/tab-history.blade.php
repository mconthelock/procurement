<div id="tab-history" class="product-tab-panel hidden p-space-lg space-y-space-md">
    <div>
        <h2 class="text-base font-bold text-primary uppercase">Price Change Audit Trail (PRODUCT_PRICE_HISTORY)</h2>
        <p class="text-xs text-mute">
            Immutable snapshot of every approved price change for legal &amp; audit traceability.
        </p>
    </div>

    <div class="tableArea relative border border-base-300">
        <table id="product-history-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="font-mono">Effective Date</th>
                    <th class="font-mono">Vendor Code</th>
                    <th class="font-mono text-right">Old Price</th>
                    <th class="font-mono text-right">New Price</th>
                    <th class="font-mono w-20">Curr.</th>
                    <th>Change Reason</th>
                    <th class="font-mono">Changed By</th>
                    <th class="font-mono">Changed At</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
