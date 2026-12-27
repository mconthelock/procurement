<section id="pr-preview-section" class="hidden bg-base-100 shadow-sm border border-base-300 p-space-lg space-y-4">
    <div class="flex items-center justify-between border-b border-base-200 pb-2">
        <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-[20px] text-primary">account_tree</span>
            <h2 class="text-base font-bold text-primary">3. Budget YTD &amp; 3-Group Approval Flow Preview</h2>
        </div>
        <span id="preview-budget-badge" class="badge badge-sm badge-success font-mono">WITHIN BUDGET</span>
    </div>

    <div id="preview-budget-warnings" class="hidden bg-warning/10 border-l-4 border-warning p-3 text-sm text-primary"></div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        <div class="border border-base-300 p-4 bg-base-200/40">
            <div class="text-xs font-bold uppercase text-mute font-mono mb-1">GROUP 1 • REQ_GRP</div>
            <div class="font-bold text-primary mb-2">Requestor Hierarchy</div>
            <p id="preview-group-1" class="text-sm text-secondary">
                Resolved automatically from WEBFORM Org Tree based on Requester Emp No.
            </p>
        </div>

        <div class="border border-base-300 p-4 bg-base-200/40">
            <div class="text-xs font-bold uppercase text-mute font-mono mb-1">GROUP 2 • BUDGET_GRP</div>
            <div class="font-bold text-primary mb-2">Budget Approvers (Category + Tier)</div>
            <div id="preview-group-2" class="text-sm text-secondary space-y-1"></div>
        </div>

        <div class="border border-base-300 p-4 bg-base-200/40">
            <div class="text-xs font-bold uppercase text-mute font-mono mb-1">GROUP 3 • PUR_GRP</div>
            <div class="font-bold text-primary mb-2">Purchasers (by Cost Center)</div>
            <div id="preview-group-3" class="text-sm text-secondary space-y-1"></div>
        </div>
    </div>
</section>
