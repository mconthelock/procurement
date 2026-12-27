<section class="bg-base-100 shadow-sm overflow-hidden border border-base-300">
    <div class="px-space-md py-3 border-b border-base-200 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-sm">
            <span class="material-symbols-outlined text-[18px] text-primary">rule</span>
            <span class="font-bold text-primary">Configured Budget Approval Rules</span>
            <span id="rules-count-badge" class="badge badge-sm badge-neutral font-mono">0</span>
        </div>
        <span class="text-xs text-mute">
            Rule matching order: Specific Category → Fallback Main Type → Skip if none
        </span>
    </div>

    <div class="overflow-x-auto">
        <table id="budget-approval-rules-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Scope (Category / Main Type)</th>
                    <th class="text-center">Step</th>
                    <th class="text-right">Min (THB)</th>
                    <th class="text-right">Max (THB)</th>
                    <th>Approver Type</th>
                    <th>Approver Target</th>
                    <th>Role Label</th>
                    <th class="text-center">Status</th>
                    <th class="text-center w-32">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
