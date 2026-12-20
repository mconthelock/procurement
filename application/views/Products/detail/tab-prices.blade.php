<div id="tab-prices" class="product-tab-panel hidden p-space-lg space-y-space-md">
    <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
            <h2 class="text-base font-bold text-primary uppercase">Active Vendor Prices (PRODUCT_PRICES)</h2>
            <p class="text-xs text-mute">
                All active prices are synced exclusively from approved Quotations. Direct price editing is disabled.
            </p>
        </div>
        <label class="label cursor-pointer gap-2 py-0">
            <input type="checkbox" id="toggle-prices-active-only" class="checkbox checkbox-sm checkbox-primary" checked />
            <span class="text-sm font-medium text-primary">Active Prices Only</span>
        </label>
    </div>

    <div class="tableArea relative border border-base-300">
        <table id="product-prices-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="font-mono">Vendor Code</th>
                    <th class="font-mono">Quotation</th>
                    <th class="font-mono w-20">UOM</th>
                    <th class="font-mono text-right">Min Qty</th>
                    <th class="font-mono text-right">Unit Price</th>
                    <th class="font-mono">Valid Period</th>
                    <th class="w-24">Status</th>
                    <th class="w-36 text-center">Preferred Vendor</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
