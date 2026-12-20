<section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-primary">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Last Purchase Price (Read-Only)</span>
            <span class="material-symbols-outlined text-[20px] text-primary">lock</span>
        </div>
        <div id="summary-last-price" class="text-2xl font-bold font-mono text-primary mt-2">-</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Synced automatically from approved Quotations
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-secondary">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Last Price Effective Date</span>
            <span class="material-symbols-outlined text-[20px] text-secondary">calendar_month</span>
        </div>
        <div id="summary-last-date" class="text-2xl font-bold font-mono text-primary mt-2">-</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Currency: <strong id="summary-last-currency" class="font-mono text-primary">Bt.</strong>
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-info">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Default Vendor</span>
            <span class="material-symbols-outlined text-[20px] text-info">storefront</span>
        </div>
        <div id="summary-default-vendor" class="text-2xl font-bold font-mono text-primary mt-2">-</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Primary supplier for PO consolidation
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-success">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Active Vendor Prices</span>
            <span class="material-symbols-outlined text-[20px] text-success">sell</span>
        </div>
        <div id="summary-active-prices" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Unit of Measure: <strong id="summary-uom" class="font-mono text-primary">Pce</strong>
        </div>
    </div>
</section>
