<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">REPORT 01</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">{{ $pageTitle ?? 'Budget vs. Actual Report' }}</h1>
        <p class="text-sm text-mute leading-relaxed">{{ $pageSubtitle ?? '' }}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2 shrink-0">
        <div class="join">
            <button type="button" data-view-mode="YTD" class="avb-mode-btn btn btn-sm btn-primary join-item">YTD</button>
            <button type="button" data-view-mode="ANNUAL" class="avb-mode-btn btn btn-sm btn-outline border-base-300 join-item">Annual</button>
            <button type="button" data-view-mode="MONTHLY" class="avb-mode-btn btn btn-sm btn-outline border-base-300 join-item">Monthly</button>
        </div>
        <select id="avb-month-select" class="select select-sm border-base-300 font-mono hidden">
            <option value="1">M1 Apr</option><option value="2">M2 May</option><option value="3">M3 Jun</option>
            <option value="4">M4 Jul</option><option value="5">M5 Aug</option><option value="6">M6 Sep</option>
            <option value="7">M7 Oct</option><option value="8">M8 Nov</option><option value="9" selected>M9 Dec</option>
            <option value="10">M10 Jan</option><option value="11">M11 Feb</option><option value="12">M12 Mar</option>
        </select>
    </div>
</div>
