<section class="bg-base-100 shadow-sm border border-base-300 overflow-hidden">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">inventory</span>
            <h2 class="text-base font-bold text-primary uppercase">Product Catalog</h2>
            <span id="products-filtered-badge" class="badge badge-sm badge-primary font-mono">0</span>
        </div>
        <span class="text-xs text-mute font-mono">
            Prices are read-only cache synced from approved Quotations
        </span>
    </div>

    <div class="tableArea relative">
        <table id="products-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="font-mono w-36">SKU</th>
                    <th>Product Name</th>
                    <th class="w-48">Category</th>
                    <th class="font-mono w-20">UOM</th>
                    <th class="w-28">Type</th>
                    <th class="w-32">Status</th>
                    <th class="font-mono w-32">Default Vendor</th>
                    <th class="font-mono w-36 text-right">Last Price</th>
                    <th class="w-36 text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
