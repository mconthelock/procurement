<section class="bg-base-100 shadow-sm border border-base-300 overflow-hidden">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">list_alt</span>
            <h2 class="text-base font-bold text-primary uppercase">Quotation Line Items (QUOTATION_ITEMS)</h2>
            <span id="qt-items-count-badge" class="badge badge-sm badge-primary font-mono">0</span>
        </div>

        <button type="button" id="btn-add-qt-item" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>Add Product Row</span>
        </button>
    </div>

    <div class="overflow-x-auto">
        <table id="qt-items-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="w-12 font-mono">#</th>
                    <th class="min-w-72">Product (SKU / Name)</th>
                    <th class="w-36 font-mono">Vendor Code</th>
                    <th class="w-24 font-mono">UOM</th>
                    <th class="w-36 font-mono text-right">Unit Price (4 dec)</th>
                    <th class="w-32">Currency</th>
                    <th class="w-24 font-mono text-right">Min Qty</th>
                    <th class="w-24 font-mono text-right">Lead Time (d)</th>
                    <th class="w-44">Remarks</th>
                    <th class="w-20 text-center">Remove</th>
                </tr>
            </thead>
            <tbody id="qt-items-tbody" class="divide-y divide-base-200 text-sm">
                <tr id="qt-items-empty-row">
                    <td colspan="10" class="text-center py-6 text-mute">
                        No line items yet. Click <strong>Add Product Row</strong> to add quoted products.
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</section>
