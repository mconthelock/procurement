{{-- Section 3: Shared Pools Table --}}
<div class="bg-base-100 border border-base-300 shadow-sm overflow-hidden">
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
        <span>Company-Wide Shared Pools — Click <strong>Consumer Breakdown</strong> to inspect usage by Cost Center</span>
        <span class="font-mono">Remaining = Budget − Commitment − Actual</span>
    </div>

    <div class="overflow-x-auto">
        <table id="sp-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Shared Pool Category</th>
                    <th>Pool Owner</th>
                    <th class="text-right">Total Budget</th>
                    <th class="text-right">Commitment</th>
                    <th class="text-right">Actual</th>
                    <th class="text-right">Remaining</th>
                    <th class="min-w-[140px]">% Used</th>
                    <th class="text-right">Consumers</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</div>
