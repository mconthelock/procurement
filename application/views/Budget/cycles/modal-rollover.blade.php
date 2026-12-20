{{-- Section 4: Trigger OB Annual Roll-over Preview Modal --}}
<dialog id="cyc-rollover-modal" class="modal">
    <div class="modal-box max-w-2xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2 h-5 bg-accent inline-block"></span>
                <h3 class="text-base font-bold uppercase tracking-wider">OB Annual Roll-over Preview</h3>
            </div>
            <button type="button" id="ro-modal-close" class="btn btn-sm btn-ghost text-white px-1" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <div class="p-space-md space-y-4">
            <div class="flex flex-wrap items-end gap-3 bg-base-200 border border-base-300 p-3">
                <div>
                    <label for="ro-target-fy" class="block text-sm font-bold text-primary mb-1">New Target Fiscal Year</label>
                    <input type="number" id="ro-target-fy" min="2025" max="2035"
                        class="input input-sm border-base-300 bg-base-100 font-mono w-36" />
                </div>
                <button type="button" id="ro-preview-btn" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">preview</span>
                    <span>Load Preview</span>
                </button>
                <div id="ro-source-info" class="text-xs text-mute font-mono ml-auto"></div>
            </div>

            <div id="ro-preview-error" class="hidden bg-base-100 border border-error border-l-4 border-l-error p-3 text-sm text-error"></div>

            <div id="ro-preview-body" class="hidden space-y-3">
                <div class="flex items-center justify-between text-sm">
                    <span class="font-bold text-primary">Roll-over Mapping Rules (Approved OB → New Draft OB)</span>
                    <span id="ro-plan-count" class="badge badge-sm badge-info font-mono font-bold">0 Plans</span>
                </div>

                <div class="overflow-x-auto border border-base-300">
                    <table class="table table-sm w-full border-collapse text-left">
                        <thead>
                            <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                                <th>New Target Horizon</th>
                                <th>Carried From (Prev OB)</th>
                                <th class="text-right">Total Seed Amount (THB)</th>
                            </tr>
                        </thead>
                        <tbody id="ro-mapping-tbody" class="divide-y divide-base-200 text-sm"></tbody>
                    </table>
                </div>

                <div class="bg-base-200 border-l-4 border-l-info p-3 text-xs text-mute">
                    <strong class="text-primary">หมายเหตุ:</strong> ยอด <span class="font-mono font-semibold">Y2 (prev OB)</span>
                    จะถูกนำมาแสดงเป็น <strong>Reference Total</strong> ใน <span class="font-mono font-semibold">Y1</span>
                    โดยช่องรายเดือนของ <span class="font-mono font-semibold">Y1</span> จะตั้งต้นเป็น 0 เพื่อให้แต่ละแผนกกระจายลงรายเดือนเอง
                </div>
            </div>

            <div class="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="ro-modal-cancel" class="btn btn-sm btn-outline">Cancel</button>
                <button type="button" id="ro-confirm-btn" class="btn btn-sm btn-accent gap-1.5" disabled>
                    <span class="material-symbols-outlined text-[18px]">published_with_changes</span>
                    <span>Confirm &amp; Execute Roll-over</span>
                </button>
            </div>
        </div>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
