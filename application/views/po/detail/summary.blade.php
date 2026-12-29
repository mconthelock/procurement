<!-- Section 2: PO Metadata & Delivery KPI Ribbon (Auto-fit Grid when price tile is hidden) -->
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr gap-space-md">
    <!-- Tile 1: Total Order Value -->
    <div
        class="po-price-only card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-primary">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Total Order Value</span>
                <span class="material-symbols-outlined text-[20px] text-mute">payments</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-detail-amount" class="text-2xl font-bold font-mono text-primary">฿0.00</div>
                <span id="kpi-detail-currency" class="badge badge-sm badge-outline font-mono font-bold">THB</span>
            </div>
            <p id="kpi-detail-qty-summary" class="mt-1 text-xs text-secondary font-mono truncate">
                0 Line Items
            </p>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Payment Terms</span>
            <span id="kpi-detail-terms" class="font-mono text-primary font-semibold">-</span>
        </div>
    </div>

    <!-- Tile 2: Earliest Due Date & Terms -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-error">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Earliest Due Date</span>
                <span class="material-symbols-outlined text-[20px] text-mute">event</span>
            </div>
            <div class="mt-2 flex items-baseline justify-between gap-2">
                <div id="kpi-detail-delivery" class="text-2xl font-bold font-mono text-primary">-</div>
            </div>
            <p id="kpi-detail-shipby" class="mt-1 text-xs text-secondary truncate">
                Standard Transport
            </p>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Trade Terms</span>
            <span id="kpi-detail-incoterm" class="font-mono text-primary font-semibold">-</span>
        </div>
    </div>

    <!-- Tile 3: Ship-To Plant & Fulfillment -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-warning">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Ship-To &amp; Fulfillment</span>
                <span class="material-symbols-outlined text-[20px] text-mute">factory</span>
            </div>
            <div class="mt-2">
                <div id="kpi-detail-plant-code" class="text-xl font-bold font-mono text-primary truncate">-</div>
                <p id="kpi-detail-fulfillment" class="mt-1 text-xs text-secondary font-mono truncate">
                    Shipped 0 / Rcv 0
                </p>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>Receiving Dock</span>
            <span id="kpi-detail-dock" class="font-mono text-primary font-semibold truncate max-w-[160px]">-</span>
        </div>
    </div>

    <!-- Tile 4: Supplier Ack & Approval Milestones -->
    <div
        class="card bg-base-100 p-4 shadow-sm relative flex flex-col justify-between border border-base-300 border-t-4 border-t-success">
        <div>
            <div class="flex items-center justify-between text-mute text-xs">
                <span class="uppercase tracking-wider font-bold">Supplier &amp; ASN</span>
                <span id="kpi-detail-asn-count" class="badge badge-sm badge-info font-mono font-bold">0 ASN</span>
            </div>
            <div class="mt-2">
                <div id="kpi-detail-ack" class="text-base font-bold font-mono text-primary truncate">Not Read Yet</div>
                <p class="mt-1 text-xs text-secondary font-mono truncate">
                    Approved: <span id="kpi-detail-approved" class="text-primary font-semibold">-</span>
                </p>
            </div>
        </div>
        <div class="mt-3 pt-2 border-t border-base-200 flex items-center justify-between text-xs text-mute">
            <span>SCM Sync</span>
            <span class="font-mono text-success font-semibold">Live</span>
        </div>
    </div>
</div>
