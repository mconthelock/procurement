<section class="bg-base-100 shadow-sm border border-base-300 overflow-hidden">
    <div class="px-space-lg py-3 border-b border-base-200 flex items-center gap-2">
        <span class="material-symbols-outlined text-[20px] text-primary">list_alt</span>
        <h2 class="text-base font-bold text-primary">Line Items &amp; Budget Lines</h2>
    </div>

    <div class="overflow-x-auto">
        <table class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="w-12 text-center">#</th>
                    <th>Product</th>
                    <th class="font-mono">Vendor</th>
                    <th class="text-right">Qty</th>
                    <th>Unit</th>
                    <th class="text-right">Unit Price</th>
                    <th class="text-right">Line Total (THB)</th>
                    <th>Budget Line</th>
                    <th>Remarks</th>
                </tr>
            </thead>
            <tbody id="detail-items-tbody" class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
