{{-- Section 3: Open / Close Cycle Modal --}}
<dialog id="cyc-modal" class="modal">
    <div class="modal-box max-w-lg bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2 h-5 bg-accent inline-block"></span>
                <h3 id="cyc-modal-title" class="text-base font-bold uppercase tracking-wider">Configure Budget Cycle</h3>
            </div>
            <button type="button" id="cyc-modal-close" class="btn btn-sm btn-ghost text-white px-1" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <form id="cyc-form" class="p-space-md space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label for="cyc-f-fy" class="block text-sm font-bold text-primary mb-1">
                        Fiscal Year (Apr–Mar) <span class="text-error">*</span>
                    </label>
                    <input type="number" id="cyc-f-fy" min="2024" max="2035"
                        class="input input-sm border-base-300 bg-base-200 font-mono w-full" required />
                </div>

                <div>
                    <label for="cyc-f-type" class="block text-sm font-bold text-primary mb-1">
                        Cycle Type <span class="text-error">*</span>
                    </label>
                    <select id="cyc-f-type" class="select select-sm border-base-300 bg-base-200 font-mono w-full">
                        <option value="OB">OB — Original Budget (Y0–Y4)</option>
                        <option value="MYR">MYR — Mid-Year Review (Y0 Only)</option>
                        <option value="FYR">FYR — Full-Year Review (Y0 Only)</option>
                    </select>
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label for="cyc-f-status" class="block text-sm font-bold text-primary mb-1">Status</label>
                    <select id="cyc-f-status" class="select select-sm border-base-300 bg-base-200 font-mono w-full">
                        <option value="OPEN">OPEN (Allow Submissions)</option>
                        <option value="CLOSED">CLOSED (Locked)</option>
                    </select>
                </div>

                <div id="cyc-f-lock-wrap">
                    <label for="cyc-f-lock-month" class="block text-sm font-bold text-primary mb-1">
                        Lock Actual Until Month <span class="text-error">*</span>
                    </label>
                    <select id="cyc-f-lock-month" class="select select-sm border-base-300 bg-base-200 font-mono w-full">
                        <option value="1">M1 — Apr</option>
                        <option value="2">M2 — May</option>
                        <option value="3">M3 — Jun</option>
                        <option value="4">M4 — Jul</option>
                        <option value="5">M5 — Aug</option>
                        <option value="6">M6 — Sep</option>
                        <option value="7">M7 — Oct</option>
                        <option value="8">M8 — Nov</option>
                        <option value="9">M9 — Dec</option>
                        <option value="10">M10 — Jan</option>
                        <option value="11">M11 — Feb</option>
                    </select>
                </div>
            </div>

            <div id="cyc-f-ob-note" class="hidden bg-base-200 border border-base-300 p-3 text-xs text-mute">
                รอบ <strong class="font-mono text-primary">OB (Original Budget)</strong> ไม่มีเดือนที่ Lock Actual — ผู้ใช้งานสามารถกรอกแผนได้ครบทั้ง 5 ปี (<strong class="font-mono">Y0–Y4</strong>)
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label for="cyc-f-start" class="block text-sm font-bold text-primary mb-1">Window Start</label>
                    <input type="text" id="cyc-f-start"
                        class="input input-sm border-base-300 bg-base-200 font-mono w-full" placeholder="YYYY-MM-DD" />
                </div>
                <div>
                    <label for="cyc-f-end" class="block text-sm font-bold text-primary mb-1">Window End</label>
                    <input type="text" id="cyc-f-end"
                        class="input input-sm border-base-300 bg-base-200 font-mono w-full" placeholder="YYYY-MM-DD" />
                </div>
            </div>

            <div class="pt-3 border-t border-base-200 flex items-center justify-end gap-2">
                <button type="button" id="cyc-modal-cancel" class="btn btn-sm btn-outline">Cancel</button>
                <button type="submit" id="cyc-modal-submit" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">save</span>
                    <span>Save Cycle</span>
                </button>
            </div>
        </form>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
