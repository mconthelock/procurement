<section class="bg-base-100 shadow-sm border border-base-300 overflow-hidden">
    <div class="px-space-lg py-3 border-b border-base-200 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">inventory_2</span>
            <h2 class="text-base font-bold text-primary">2. Quotation Items &amp; Mandatory Budget Allocation</h2>
        </div>
        <div class="text-sm font-mono">
            Total (THB): <strong id="pr-total-thb" class="text-primary text-base">0.00</strong>
        </div>
    </div>

    <div class="overflow-x-auto">
        <table class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="w-10 text-center">Use</th>
                    <th>Product (SKU / Name)</th>
                    <th class="w-32 font-mono">Vendor</th>
                    <th class="text-right">Unit Price</th>
                    <th class="text-right">MOQ</th>
                    <th class="w-28 text-right">Quantity</th>
                    <th class="w-64">Budget Line (Mandatory) <span class="text-error">*</span></th>
                    <th class="text-right">Line Total (THB)</th>
                    <th class="w-40">Remarks</th>
                </tr>
            </thead>
            <tbody id="pr-items-tbody" class="divide-y divide-base-200 text-sm">
                <tr>
                    <td colspan="9" class="text-center py-8 text-mute">
                        Select an Approved Quotation above to load available items.
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</section>
