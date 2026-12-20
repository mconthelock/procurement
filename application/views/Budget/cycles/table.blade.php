{{-- Section 2: Budget Cycles DataTable --}}
<div class="bg-base-100 border border-base-300 shadow-sm overflow-hidden">
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span>Fiscal Year Calendar: <strong class="font-mono text-primary">Apr (M1) – Mar (M12)</strong> • Only one cycle may be OPEN at a time</span>
        <span class="font-mono">OB = Y0–Y4 | MYR &amp; FYR = Y0 Only (Locked Actuals)</span>
    </div>

    <div class="overflow-x-auto">
        <table id="cyc-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Fiscal Year</th>
                    <th>Cycle</th>
                    <th>Editable Scope</th>
                    <th>Locked Actual Months</th>
                    <th>Submission Window</th>
                    <th class="text-center">Status</th>
                    <th>Last Updated</th>
                    <th class="text-right">Action</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
