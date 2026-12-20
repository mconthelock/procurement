<div class="bg-base-100 border border-base-300 shadow-sm overflow-hidden">
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span>Showing <strong id="avb-row-count" class="font-mono text-primary">0</strong> Budget Line(s)</span>
        <span id="avb-totals-bar" class="font-mono text-primary font-semibold">—</span>
    </div>
    <div class="overflow-x-auto">
        <table id="avb-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Cost Center</th>
                    <th>Category &amp; GL</th>
                    <th>Source / Cycle</th>
                    <th class="text-right">Budget (THB)</th>
                    <th class="text-right">Commitment</th>
                    <th class="text-right">Actual</th>
                    <th class="text-right">Available</th>
                    <th class="text-right">% Used</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
