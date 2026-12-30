<!-- Tab Panel 4: WH Receiving & Line Fulfillment -->
<div id="tab-receiving" class="po-detail-panel hidden p-space-lg space-y-space-lg">
    <!-- Withdrawal Readiness Banner -->
    <div id="po-receiving-banner"
        class="p-space-md bg-base-200 border border-base-300 border-l-4 border-l-primary flex flex-col md:flex-row md:items-center justify-between gap-space-sm">
        <div class="flex items-start gap-3">
            <span class="material-symbols-outlined text-[24px] text-primary mt-0.5">warehouse</span>
            <div>
                <div class="text-sm font-bold text-primary uppercase tracking-wider" id="po-rcv-banner-title">
                    WH Receiving Status
                </div>
                <p class="text-sm text-mute mt-0.5" id="po-rcv-banner-desc">
                    No warehouse receiving transactions recorded for this Purchase Order yet.
                </p>
            </div>
        </div>
        <div class="flex flex-wrap items-center gap-space-md font-mono text-sm shrink-0">
            <div>
                <span class="text-xs text-mute uppercase block">Warehouse / Location</span>
                <span class="font-bold text-primary" id="po-rcv-wh-loc">-</span>
            </div>
            <div>
                <span class="text-xs text-mute uppercase block">Overall Fulfillment</span>
                <span class="font-bold text-primary" id="po-rcv-overall-pct">0%</span>
            </div>
        </div>
    </div>

    <!-- Line Fulfillment Table -->
    <div class="space-y-2">
        <div class="flex items-center justify-between">
            <h3 class="text-base font-bold text-primary flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px]">fact_check</span>
                <span>Line Item Fulfillment Progress</span>
            </h3>
            <span class="text-xs text-mute font-mono">100% Net Good Qty Required for PO Auto-Close</span>
        </div>
        <div class="overflow-x-auto border border-base-300">
            <table class="table table-sm w-full border-collapse text-left">
                <thead>
                    <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                        <th class="text-center w-16">Line</th>
                        <th>Item Code / Description</th>
                        <th class="text-right">Ordered</th>
                        <th class="text-right">Shipped (ASN)</th>
                        <th class="text-right">Received</th>
                        <th class="text-right">QC Reject</th>
                        <th class="text-right">Remaining</th>
                        <th class="w-48">Progress</th>
                    </tr>
                </thead>
                <tbody id="detail-receiving-lines-tbody" class="divide-y divide-base-200 text-sm">
                    <tr>
                        <td colspan="8" class="text-center text-mute py-4">Loading line fulfillment...</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- Receiving Transactions History -->
    <div class="space-y-2">
        <div class="flex items-center justify-between">
            <h3 class="text-base font-bold text-primary flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px]">receipt_long</span>
                <span>Receiving Transactions History (AS400 / WH)</span>
            </h3>
            <span class="badge badge-sm badge-primary font-mono" id="detail-receiving-tx-count">0</span>
        </div>
        <div class="overflow-x-auto border border-base-300">
            <table class="table table-sm w-full border-collapse text-left">
                <thead>
                    <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                        <th>Received At</th>
                        <th>Source</th>
                        <th>Line / Item</th>
                        <th>Invoice / GR No.</th>
                        <th class="text-right">Qty</th>
                        <th>Warehouse / Loc</th>
                        <th>Handover</th>
                    </tr>
                </thead>
                <tbody id="detail-receiving-tx-tbody" class="divide-y divide-base-200 text-sm">
                    <tr>
                        <td colspan="7" class="text-center text-mute py-4">No receiving transactions recorded yet.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- QC Claim Slips (QA-SCL) & Vendor Response -->
    <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-bold text-primary flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px] text-error">report_problem</span>
                <span>Quality Claim Slips (QA-SCL) &amp; Vendor Response</span>
                <span class="badge badge-sm badge-ghost font-mono" id="detail-claims-count">0</span>
            </h3>
            <a id="btn-po-open-qascl" href="#" target="_blank"
                class="btn btn-sm btn-outline border-error text-error gap-1">
                <span class="material-symbols-outlined text-[16px]">add_circle</span>
                <span>Create QA-SCL Claim Slip</span>
            </a>
        </div>
        <div class="overflow-x-auto border border-base-300">
            <table class="table table-sm w-full border-collapse text-left">
                <thead>
                    <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                        <th>QA-SCL No.</th>
                        <th>SCM Claim #</th>
                        <th>Status</th>
                        <th>Vendor Response</th>
                        <th>Resolution</th>
                        <th>Replacement Due</th>
                        <th class="text-right">Total Reject</th>
                        <th class="text-center">Form</th>
                    </tr>
                </thead>
                    <tbody id="detail-claims-tbody" class="divide-y divide-base-200 text-sm">
                    <tr>
                        <td colspan="8" class="text-center text-mute py-4">No QA-SCL claims recorded for this PO.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>

    <!-- Purchase Debit Notes (PUR-DBN) History -->
    <div class="space-y-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-base font-bold text-primary flex items-center gap-2">
                <span class="material-symbols-outlined text-[18px] text-secondary">request_quote</span>
                <span>Purchase Debit Notes (PUR-DBN) History</span>
                <span class="badge badge-sm badge-ghost font-mono" id="detail-dbns-count">0</span>
            </h3>
        </div>
        <div class="overflow-x-auto border border-base-300">
            <table class="table table-sm w-full border-collapse text-left">
                <thead>
                    <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                        <th>PUR-DBN No.</th>
                        <th>Linked QA-SCL</th>
                        <th>Status</th>
                        <th class="text-right">Reduced Qty</th>
                        <th class="po-price-only text-right">Total Amount</th>
                        <th>PO Adjusted At</th>
                        <th>ACC Notified At</th>
                        <th class="text-center">Form</th>
                    </tr>
                </thead>
                <tbody id="detail-dbns-tbody" class="divide-y divide-base-200 text-sm">
                    <tr>
                        <td colspan="8" class="text-center text-mute py-4">No Debit Notes (PUR-DBN) recorded for this PO.</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>
</div>
