<!-- Tab Panel 3: Revision & Audit Trail -->
<div id="tab-history" role="tabpanel" class="po-detail-panel hidden p-space-lg space-y-space-md">
    <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
            <h2 class="text-base font-bold uppercase tracking-wider text-primary">
                PO Revision &amp; Electronic Audit Trail (ISO 9001 / J-SOX)
            </h2>
            <p class="text-xs text-mute mt-0.5">
                Immutable timestamped log from SCM PO_AUDIT_LOGS covering import, approval, supplier read, E-sign, ASN,
                and dock receiving.
            </p>
        </div>
        <button type="button" id="detail-btn-audit-csv" class="btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">download</span>
            <span>Export Audit CSV</span>
        </button>
    </div>

    <div class="border border-base-300 overflow-x-auto" tabindex="0" role="region"
        aria-label="Purchase Order Audit History">
        <table class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="w-40">Timestamp</th>
                    <th class="w-36">Action Code</th>
                    <th class="w-48">Workflow Event</th>
                    <th>Actor / Org</th>
                    <th>Details / IP</th>
                    <th class="w-28">Status</th>
                </tr>
            </thead>
            <tbody id="detail-history-tbody" class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
