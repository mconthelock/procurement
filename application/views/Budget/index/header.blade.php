{{-- Section 1: Dashboard Page Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">AMEC-BGT-SYS</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span id="dash-as-of-badge" class="badge badge-sm badge-ghost font-mono">AS OF: —</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'Budget Dashboard' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <div class="flex items-center gap-2">
            <label for="dash-fy-select" class="text-sm font-bold text-primary whitespace-nowrap">Fiscal Year</label>
            <select id="dash-fy-select" class="select select-sm border-base-300 font-mono w-40">
                <option value="2026" selected>FY2026 (Apr–Mar)</option>
                <option value="2025">FY2025 (Apr–Mar)</option>
            </select>
        </div>
        <button type="button" id="dash-refresh-btn" class="btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">refresh</span>
            <span>Refresh</span>
        </button>
        <a href="{{ $_ENV['APP_ENV'] }}/budget/plans" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">edit_calendar</span>
            <span>Budget Plans</span>
        </a>
    </div>
</div>
