<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">REPORT 03</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span class="badge badge-sm badge-info badge-outline font-mono">5-YEAR HORIZON (Y0–Y4)</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">{{ $pageTitle ?? '5-Year Budget Plan Overview' }}</h1>
        <p class="text-sm text-mute leading-relaxed">{{ $pageSubtitle ?? '' }}</p>
    </div>

    <div class="flex items-center gap-2 shrink-0">
        <label for="fy5-group-by" class="text-sm font-bold text-primary">Group By</label>
        <select id="fy5-group-by" class="select select-sm border-base-300 font-mono">
            <option value="divisionId">Division</option>
            <option value="deptId">Department</option>
            <option value="mainTypeCode">2-Char Main Type</option>
        </select>
    </div>
</div>
