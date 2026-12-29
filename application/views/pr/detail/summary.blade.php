<section class="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
    <div class="lg:col-span-7 bg-base-100 shadow-sm border border-base-300 p-space-lg">
        <div class="flex items-center gap-2 border-b border-base-200 pb-2 mb-4">
            <span class="material-symbols-outlined text-[20px] text-primary">info</span>
            <h2 class="text-base font-bold text-primary">Requisition Information</h2>
        </div>

        <dl class="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
                <dt class="text-xs uppercase text-mute font-semibold">Webform No</dt>
                <dd id="info-form-no" class="font-mono font-bold text-primary mt-0.5">-</dd>
            </div>
            <div>
                <dt class="text-xs uppercase text-mute font-semibold">Requester</dt>
                <dd id="info-requester" class="font-mono text-primary mt-0.5">-</dd>
            </div>
            <div>
                <dt class="text-xs uppercase text-mute font-semibold">Cost Center</dt>
                <dd id="info-cost-center" class="font-mono text-primary mt-0.5">-</dd>
            </div>
            <div>
                <dt class="text-xs uppercase text-mute font-semibold">PR Date</dt>
                <dd id="info-pr-date" class="font-mono text-primary mt-0.5">-</dd>
            </div>
            <div>
                <dt class="text-xs uppercase text-mute font-semibold">Required Date</dt>
                <dd id="info-req-date" class="font-mono text-primary mt-0.5">-</dd>
            </div>
            <div>
                <dt class="text-xs uppercase text-mute font-semibold">Assigned Buyer</dt>
                <dd id="info-buyer" class="font-mono text-primary mt-0.5">-</dd>
            </div>
            <div class="col-span-2 sm:col-span-3">
                <dt class="text-xs uppercase text-mute font-semibold">Budget Requisition Form No</dt>
                <dd id="info-budget-req-form-no" class="font-mono font-semibold text-primary mt-0.5">-</dd>
            </div>
            <div class="col-span-2 sm:col-span-3 pt-2 border-t border-base-200">
                <dt class="text-xs uppercase text-mute font-semibold">Purpose / Justification</dt>
                <dd id="info-purpose" class="text-primary mt-0.5">-</dd>
            </div>
        </dl>
    </div>

    <div class="lg:col-span-5 bg-base-100 shadow-sm border border-base-300 p-space-lg flex flex-col justify-between">
        <div>
            <div class="flex items-center justify-between border-b border-base-200 pb-2 mb-4">
                <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[20px] text-primary">description</span>
                    <h2 class="text-base font-bold text-primary">Quotation Reference</h2>
                </div>
                <a id="info-qt-pdf" href="#" target="_blank" rel="noopener noreferrer"
                    class="hidden btn btn-sm btn-outline border-base-300 gap-1">
                    <span class="material-symbols-outlined text-[16px]">picture_as_pdf</span>
                    <span>PDF</span>
                </a>
            </div>

            <dl class="grid grid-cols-2 gap-3 text-sm">
                <div>
                    <dt class="text-xs uppercase text-mute font-semibold">Quotation No</dt>
                    <dd id="info-qt-no" class="font-mono font-bold text-primary mt-0.5">-</dd>
                </div>
                <div>
                    <dt class="text-xs uppercase text-mute font-semibold">Valid Until</dt>
                    <dd id="info-qt-valid" class="font-mono text-primary mt-0.5">-</dd>
                </div>
                <div class="col-span-2">
                    <dt class="text-xs uppercase text-mute font-semibold">Vendor</dt>
                    <dd id="info-vendor" class="text-primary mt-0.5">-</dd>
                </div>
            </dl>
        </div>

        <div class="mt-4 pt-4 border-t border-base-200 flex items-baseline justify-between">
            <span class="text-xs uppercase font-bold text-mute">Grand Total (THB)</span>
            <span id="info-total-thb" class="text-2xl font-bold font-mono text-primary">0.00</span>
        </div>
    </div>
</section>
