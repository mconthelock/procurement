{{-- Section 3: Budget Plan List DataTable --}}
<div class="bg-base-100 border border-base-300 shadow-sm overflow-hidden">
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span>Showing <strong id="plans-table-count" class="font-mono text-primary">0</strong> Budget Plan(s)</span>
        <span class="font-mono">IEBGP_ Ref = nno / vorgno / cyear / cyear2 / runno</span>
    </div>

    <div class="overflow-x-auto">
        <table id="plans-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Plan ID</th>
                    <th>FY &amp; Cycle</th>
                    <th>Cost Center</th>
                    <th class="text-right">Total Y0 Budget (THB)</th>
                    <th>IEBGP_ Form Ref</th>
                    <th class="text-center">Status</th>
                    <th>Last Updated</th>
                    <th class="text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
