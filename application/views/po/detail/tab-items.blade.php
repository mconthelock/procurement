<!-- Tab Panel 1: Line Items & Pricing -->
<div id="tab-items" role="tabpanel" class="po-detail-panel p-space-lg space-y-space-md">
    <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
            <h2 class="text-base font-bold uppercase tracking-wider text-primary">
                Order Line Items &amp; Price Breakdown (รายการสินค้าและราคา)
            </h2>
            <p class="text-xs text-mute mt-0.5">
                Line items synchronized from SCM ORDERS_DETAIL including drawing reference, due date, shipped &amp;
                received progress.
            </p>
        </div>
        <span class="po-price-only badge badge-sm badge-outline font-mono font-bold uppercase" id="items-currency-badge">
            CURRENCY: THB
        </span>
    </div>

    <div class="border border-base-300 overflow-x-auto" tabindex="0" role="region"
        aria-label="Purchase Order Line Items">
        <table class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="w-12 text-center">#</th>
                    <th>Part No. &amp; Drawing</th>
                    <th>Description</th>
                    <th>Due Date</th>
                    <th class="text-right">Ordered / Ship / Rcv</th>
                    <th class="po-price-only text-right">Unit Price</th>
                    <th class="po-price-only text-right">Line Total</th>
                </tr>
            </thead>
            <tbody id="detail-items-tbody" class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>

    <!-- Financial Totals Box -->
    <div class="po-price-only flex justify-end">
        <div class="w-full sm:w-96 border border-base-300 bg-base-200 p-space-md space-y-2 text-sm">
            <div class="flex items-center justify-between text-mute">
                <span class="uppercase font-bold text-xs">Subtotal (Excl. VAT)</span>
                <span id="summary-subtotal" class="font-mono font-semibold text-primary">฿0.00</span>
            </div>
            <div class="flex items-center justify-between text-mute">
                <span class="uppercase font-bold text-xs">VAT (7%)</span>
                <span id="summary-vat" class="font-mono font-semibold text-primary">฿0.00</span>
            </div>
            <div class="pt-2 border-t border-base-300 flex items-center justify-between text-base">
                <span class="uppercase font-bold text-primary">Grand Total</span>
                <span id="summary-grand-total" class="font-mono font-bold text-primary">฿0.00</span>
            </div>
        </div>
    </div>
</div>
