<section class="bg-base-100 shadow-sm border border-base-300 overflow-hidden">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">request_quote</span>
            <h2 class="text-base font-bold text-primary uppercase">Quotation Register</h2>
            <span id="qt-total-badge" class="badge badge-sm badge-primary font-mono">0</span>
        </div>
        <span class="text-xs text-mute font-mono">
            DRAFT = Editable • PENDING = Awaiting Approval • APPROVED = Active in Price Master
        </span>
    </div>

    <div class="tableArea relative">
        <table id="quotations-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="font-mono">Quotation No</th>
                    <th>Vendor</th>
                    <th class="font-mono w-32">Quote Date</th>
                    <th class="font-mono w-56">Validity &amp; Countdown</th>
                    <th class="font-mono w-20 text-right">Items</th>
                    <th class="w-32">Status</th>
                    <th class="font-mono w-36">Approved By</th>
                    <th class="w-36 text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
