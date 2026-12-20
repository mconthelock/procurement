{{-- Section 4: Consumer Breakdown Modal --}}
<dialog id="sp-consumers-modal" class="modal">
    <div class="modal-box max-w-3xl bg-base-100 border border-base-300 border-t-4 border-t-accent p-0">
        <div class="px-space-md py-3 bg-primary text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
                <span class="w-2 h-5 bg-accent inline-block"></span>
                <h3 id="sp-cons-title" class="text-base font-bold uppercase tracking-wider">Consumer Breakdown</h3>
            </div>
            <button type="button" id="sp-cons-close" class="btn btn-sm btn-ghost text-white px-1" aria-label="Close">
                <span class="material-symbols-outlined text-[20px]">close</span>
            </button>
        </div>

        <div class="p-space-md space-y-4">
            <div id="sp-cons-meta" class="bg-base-200 border border-base-300 p-3 flex flex-wrap items-center justify-between gap-2 text-sm"></div>

            <div class="overflow-x-auto border border-base-300">
                <table class="table table-sm w-full border-collapse text-left">
                    <thead>
                        <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                            <th>Consumer Division / Dept</th>
                            <th>Consumer Cost Center</th>
                            <th class="text-right">Tx Count</th>
                            <th class="text-right">Commitment</th>
                            <th class="text-right">Actual</th>
                            <th class="text-right">Total Used</th>
                            <th class="text-right">% of Pool</th>
                        </tr>
                    </thead>
                    <tbody id="sp-cons-tbody" class="divide-y divide-base-200 text-sm"></tbody>
                </table>
            </div>

            <div class="pt-2 border-t border-base-200 flex justify-end">
                <button type="button" id="sp-cons-ok" class="btn btn-sm btn-primary">Close</button>
            </div>
        </div>
    </div>
    <form method="dialog" class="modal-backdrop">
        <button type="submit">close</button>
    </form>
</dialog>
