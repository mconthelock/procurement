{{-- Section 5: Pre-Submit Review & IEIBR_ Approval Form Modal (Phase 7) --}}
<dialog id="pe-submit-modal" class="modal">
    <div class="modal-box max-w-2xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2 h-5 bg-accent inline-block"></span>
                <h3 class="text-base font-bold uppercase tracking-wider">Pre-Submit Review — Documents Form (IEIBR_)</h3>
            </div>
            <button type="button" id="pe-sub-close" class="btn btn-sm btn-ghost text-white px-1" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="pe-submit-form" class="p-space-md space-y-4">
            {{-- 1. Validation Checklist --}}
            <div class="space-y-2">
                <div class="text-xs font-bold uppercase tracking-wider text-mute">Validation Checklist</div>
                <div id="pe-sub-checklist" class="divide-y divide-base-200 border border-base-300 bg-base-100"></div>
            </div>

            {{-- 2. Summary Diff vs. Previous Approved Cycle --}}
            <div id="pe-sub-diff-wrap" class="hidden space-y-2">
                <div class="text-xs font-bold uppercase tracking-wider text-mute">Comparison vs. Previous Approved Cycle</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-base-200 border border-base-300 p-3">
                    <div>
                        <div id="pe-sub-prev-lbl" class="text-xs text-mute font-mono">Previous</div>
                        <div id="pe-sub-prev-val" class="text-base font-bold font-mono text-primary">฿0</div>
                    </div>
                    <div>
                        <div class="text-xs text-mute font-mono">Current Submission (Y0)</div>
                        <div id="pe-sub-curr-val" class="text-base font-bold font-mono text-primary">฿0</div>
                    </div>
                    <div>
                        <div class="text-xs text-mute font-mono">Variance (THB / %)</div>
                        <div id="pe-sub-diff-val" class="text-base font-bold font-mono">—</div>
                    </div>
                </div>
            </div>

            {{-- 3. Documents Form Remarks & Attachments --}}
            <div class="space-y-3">
                <div>
                    <label for="pe-sub-remarks" class="block text-sm font-bold text-primary mb-1">
                        Submission Remarks (Documents Form)
                    </label>
                    <textarea id="pe-sub-remarks" rows="3"
                        class="textarea textarea-sm border-base-300 bg-base-200 w-full text-sm"
                        placeholder="Summarize key budget changes or justification for approvers..."></textarea>
                </div>

                <div>
                    <label for="pe-sub-files" class="block text-sm font-bold text-primary mb-1">
                        Supporting Attachments (Optional)
                    </label>
                    <input type="file" id="pe-sub-files" multiple
                        class="file-input file-input-sm border-base-300 bg-base-200 w-full" />
                    <p class="text-xs text-mute mt-1">แนบเอกสารประกอบคำขออนุมัติงบประมาณ (เช่น Quotation / CAPEX Justification)</p>
                </div>
            </div>

            <div class="bg-base-200 border-l-4 border-l-info p-3 text-xs text-mute">
                เมื่อกดยืนยัน ระบบจะสร้างเอกสารคำขออนุมัติในกลุ่มตาราง <strong class="font-mono text-primary">IEIBR_*</strong>
                (Composite Key 5 ฟิลด์) ล็อก Draft เป็นสถานะ <strong class="font-mono text-primary">IN_REVIEW</strong>
                และนำไปยังหน้าฟอร์มอนุมัติทันที
            </div>

            <div class="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="pe-sub-cancel" class="btn btn-sm btn-outline">Cancel</button>
                <button type="submit" id="pe-sub-confirm" class="btn btn-sm btn-accent gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">send</span>
                    <span>Confirm &amp; Submit (IEIBR_)</span>
                </button>
            </div>
        </form>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
