{{-- Section 4: Excel Import & Validation Report Modal --}}
<dialog id="pe-import-modal" class="modal">
    <div class="modal-box max-w-3xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2 h-5 bg-accent inline-block"></span>
                <h3 class="text-base font-bold uppercase tracking-wider">Import Budget Plan Excel (.xlsx)</h3>
            </div>
            <button type="button" id="pe-imp-close" class="btn btn-sm btn-ghost text-white px-1" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <div class="p-space-md space-y-4">
            <div class="bg-base-200 border border-base-300 p-3 text-sm space-y-2">
                <div class="font-bold text-primary">Upload Filled Excel Template</div>
                <p class="text-xs text-mute">
                    ใช้ไฟล์ที่ Export จากปุ่ม <strong>Export Excel</strong> • ระบบจะตรวจสอบเฉพาะ <strong>Leaf Node</strong>,
                    ห้ามแก้ไขเดือน <strong>Actual ที่ถูก Lock</strong> ในรอบ MYR/FYR และตรวจสอบค่าติดลบ/ไม่ใช่ตัวเลขก่อนนำเข้า
                </p>
                <input type="file" id="pe-imp-file" accept=".xlsx" class="file-input file-input-sm border-base-300 bg-base-100 w-full" />
            </div>

            <div id="pe-imp-summary" class="hidden space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span id="pe-imp-status-badge" class="badge badge-sm font-mono font-bold">—</span>
                    <span id="pe-imp-counts" class="text-xs font-mono text-mute"></span>
                </div>

                <div id="pe-imp-errors-wrap" class="hidden border border-error bg-base-100 max-h-60 overflow-y-auto">
                    <table class="table table-sm w-full border-collapse text-left">
                        <thead>
                            <tr class="bg-error text-white text-xs uppercase tracking-wider">
                                <th>Row</th>
                                <th>Category</th>
                                <th>Validation Error</th>
                            </tr>
                        </thead>
                        <tbody id="pe-imp-errors-tbody" class="divide-y divide-base-200 text-xs font-mono"></tbody>
                    </table>
                </div>
            </div>

            <div class="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="pe-imp-cancel" class="btn btn-sm btn-outline">Cancel</button>
                <button type="button" id="pe-imp-apply" class="btn btn-sm btn-primary gap-1.5" disabled>
                    <span class="material-symbols-outlined text-[18px]">check</span>
                    <span>Apply Validated Rows</span>
                </button>
            </div>
        </div>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
