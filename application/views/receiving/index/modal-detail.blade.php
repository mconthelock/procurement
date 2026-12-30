<!-- Receiving Transaction Detail Modal -->
<dialog id="receiving-detail-modal" class="modal">
    <div class="modal-box max-w-4xl bg-white border border-base-300 border-t-4 border-t-accent p-0">
        <!-- Modal Header -->
        <div class="bg-primary text-white px-space-lg py-space-md flex items-center justify-between">
            <div class="flex items-center gap-3">
                <span class="w-2.5 h-6 bg-accent inline-block"></span>
                <div>
                    <h3 class="text-lg font-bold tracking-tight" id="rcv-modal-title">Receiving Transaction Detail</h3>
                    <p class="text-xs text-white/70 font-mono" id="rcv-modal-subtitle">-</p>
                </div>
            </div>
            <button type="button" id="rcv-modal-close"
                class="btn btn-sm btn-ghost text-white hover:bg-white/10" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <!-- Modal Body -->
        <div class="p-space-lg space-y-space-md max-h-[75vh] overflow-y-auto">
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-space-sm bg-base-200 p-space-md border border-base-300 text-sm">
                <div>
                    <div class="text-xs text-mute uppercase font-bold">PO Number</div>
                    <div class="font-mono font-bold text-primary" id="rcv-md-pono">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">PR Number / Dept</div>
                    <div class="font-mono text-primary" id="rcv-md-pr-dept">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Source / Handover</div>
                    <div id="rcv-md-source-handover">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Item Code</div>
                    <div class="font-mono font-bold text-secondary" id="rcv-md-item">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Received Qty</div>
                    <div class="font-mono font-bold text-primary" id="rcv-md-qty">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Warehouse / Location</div>
                    <div class="font-mono text-primary" id="rcv-md-wh-loc">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Invoice / Doc No.</div>
                    <div class="font-mono text-primary" id="rcv-md-invoice">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Lot No.</div>
                    <div class="font-mono text-primary" id="rcv-md-lot">-</div>
                </div>
                <div>
                    <div class="text-xs text-mute uppercase font-bold">Received At / By</div>
                    <div class="font-mono text-primary" id="rcv-md-time-by">-</div>
                </div>
            </div>

            <div>
                <div class="flex items-center justify-between mb-2">
                    <h4 class="text-base font-bold text-primary flex items-center gap-2">
                        <span class="material-symbols-outlined text-[18px]">history</span>
                        <span>PO Receiving History</span>
                    </h4>
                    <span class="badge badge-sm badge-primary font-mono" id="rcv-md-history-count">0</span>
                </div>
                <div class="overflow-x-auto border border-base-300">
                    <table class="table table-sm w-full border-collapse text-left">
                        <thead>
                            <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                                <th>Received At</th>
                                <th>Source</th>
                                <th>Line / Item</th>
                                <th class="text-right">Qty</th>
                                <th>WH / Loc</th>
                                <th>Invoice / GR</th>
                                <th>Handover</th>
                            </tr>
                        </thead>
                        <tbody id="rcv-md-history-tbody" class="divide-y divide-base-200 text-sm"></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- Modal Footer -->
        <div class="px-space-lg py-space-md bg-base-200 border-t border-base-300 flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-2">
                <a id="rcv-md-po-link" href="#" class="btn btn-sm btn-outline border-primary bg-white text-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">open_in_new</span>
                    <span>Open PO Detail</span>
                </a>
                <a id="rcv-md-create-dbn-link" href="#" target="_blank"
                    class="btn btn-sm btn-secondary debit-note-write-only hidden gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">request_quote</span>
                    <span>Create Debit Note (PUR-DBN)</span>
                </a>
            </div>
            <button type="button" id="rcv-modal-close-btn" class="btn btn-sm btn-primary">
                Close
            </button>
        </div>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
