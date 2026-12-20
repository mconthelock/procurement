{{-- Section 4: Leaf Categories DataTable --}}
<div class="bg-base-100 border border-base-300 shadow-sm overflow-hidden">
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span>Showing <strong id="gl-table-count" class="font-mono text-primary">0</strong> Leaf Categories (inline GL changes save immediately)</span>
        <span class="font-mono">N:1 — Multiple leaf categories may share one GL Account</span>
    </div>

    <div class="overflow-x-auto">
        <table id="gl-mapping-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th class="w-10 text-center">
                        <input type="checkbox" id="gl-select-all" class="checkbox checkbox-sm checkbox-accent border-white"
                            aria-label="Select all on page" />
                    </th>
                    <th>Main</th>
                    <th>Leaf Category &amp; Hierarchy Path</th>
                    <th>Scope / Owner</th>
                    <th class="min-w-[280px]">GL Account (N:1)</th>
                    <th class="text-center">Status</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
