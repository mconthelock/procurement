<!-- Tab Panel 2: Supplier, Delivery, Shipment Schedules & ASN -->
<div id="tab-delivery" role="tabpanel" class="po-detail-panel hidden p-space-lg space-y-space-lg">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-md">
        <!-- Supplier & Commercial Terms -->
        <div class="border border-base-300">
            <div class="bg-base-200 px-space-md py-3 border-b border-base-300 flex items-center justify-between">
                <span class="text-sm font-bold uppercase tracking-wider text-primary">
                    Supplier &amp; Commercial Terms (ข้อมูลคู่ค้า)
                </span>
                <span class="font-mono text-xs text-mute">VENDOR PROFILE</span>
            </div>
            <div class="p-space-md grid grid-cols-1 sm:grid-cols-2 gap-space-md text-sm bg-white">
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">Vendor Code</span>
                    <span id="delivery-vendor-code" class="font-mono font-bold text-primary">-</span>
                </div>
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">AMEC Buyer In-Charge</span>
                    <span id="delivery-buyer-name" class="font-semibold text-primary">-</span>
                </div>
                <div class="po-price-only">
                    <span class="uppercase text-mute text-xs block font-bold">Payment Terms</span>
                    <span id="delivery-payment-terms" class="font-mono text-primary">-</span>
                </div>
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">Trade Terms</span>
                    <span id="delivery-incoterms" class="font-mono text-primary">-</span>
                </div>
            </div>
        </div>

        <!-- Logistics & Approval Control -->
        <div class="border border-base-300">
            <div class="bg-base-200 px-space-md py-3 border-b border-base-300 flex items-center justify-between">
                <span class="text-sm font-bold uppercase tracking-wider text-primary">
                    Ship-To &amp; Approval Reference (สถานที่จัดส่ง)
                </span>
                <span class="font-mono text-xs text-mute">LOGISTICS</span>
            </div>
            <div class="p-space-md grid grid-cols-1 sm:grid-cols-2 gap-space-md text-sm bg-white">
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">Ship-To Plant</span>
                    <span id="delivery-plant-code" class="font-bold text-primary">-</span>
                </div>
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">Ship By</span>
                    <span id="delivery-ship-by" class="font-mono text-primary">-</span>
                </div>
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">Receiving Dock</span>
                    <span id="delivery-dock-bay" class="font-semibold text-primary">-</span>
                </div>
                <div>
                    <span class="uppercase text-mute text-xs block font-bold">Webform Reference</span>
                    <span id="delivery-wf-key" class="font-mono font-semibold text-info">-</span>
                </div>
            </div>
        </div>
    </div>

    <!-- Split Shipment Schedules (Read-Only from SCM) -->
    <div class="space-y-2">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold uppercase tracking-wider text-primary">
                Shipment Schedules (แผนการส่งมอบรายงวด)
            </h3>
            <span id="badge-count-schedules" class="badge badge-sm badge-outline font-mono">0</span>
        </div>
        <div class="border border-base-300 overflow-x-auto">
            <table class="table table-sm w-full border-collapse text-left">
                <thead>
                    <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                        <th class="w-20 text-center">Line-Split</th>
                        <th>Part No.</th>
                        <th class="text-right">Scheduled Qty</th>
                        <th>Promised Ship</th>
                        <th>Est. Arrival</th>
                        <th>ASN No.</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="detail-schedules-tbody" class="divide-y divide-base-200 text-sm"></tbody>
            </table>
        </div>
    </div>

    <!-- Advance Shipping Notices (Read-Only from SCM) -->
    <div class="space-y-2">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold uppercase tracking-wider text-primary">
                Advance Shipping Notices — ASN (ใบแจ้งส่งสินค้าล่วงหน้า)
            </h3>
            <span id="badge-count-asns" class="badge badge-sm badge-info font-mono">0</span>
        </div>
        <div class="border border-base-300 overflow-x-auto">
            <table class="table table-sm w-full border-collapse text-left">
                <thead>
                    <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                        <th>ASN No.</th>
                        <th>Carrier / Truck / Driver</th>
                        <th>Dock</th>
                        <th>ETA / Received</th>
                        <th class="text-right">Dispatched / Rcv</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody id="detail-asns-tbody" class="divide-y divide-base-200 text-sm"></tbody>
            </table>
        </div>
    </div>

    <!-- Buyer & Vendor Remarks -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-space-md">
        <div class="p-space-md bg-base-200 border-l-4 border-primary space-y-1 text-sm">
            <span class="uppercase tracking-wider text-xs font-bold text-primary block">
                Buyer Remarks (หมายเหตุฝ่ายจัดซื้อ)
            </span>
            <p id="delivery-buyer-remarks" class="text-secondary leading-relaxed">-</p>
        </div>
        <div class="p-space-md bg-base-200 border-l-4 border-info space-y-1 text-sm">
            <span class="uppercase tracking-wider text-xs font-bold text-primary block">
                Supplier Remarks (หมายเหตุคู่ค้า)
            </span>
            <p id="delivery-vendor-remarks" class="text-secondary leading-relaxed">-</p>
        </div>
    </div>
</div>
