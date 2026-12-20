{{-- Section 1: Shared Pool Monitor Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-accent font-mono uppercase tracking-wider font-bold">SHARED POOL</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span class="badge badge-sm badge-info badge-outline font-mono">OPEN TO ALL DEPTS</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'Shared Pool Monitor' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <div class="flex items-center gap-2">
            <label for="sp-fy-select" class="text-sm font-bold text-primary whitespace-nowrap">Fiscal Year</label>
            <select id="sp-fy-select" class="select select-sm border-base-300 font-mono w-40">
                <option value="2026" selected>FY2026 (Apr–Mar)</option>
                <option value="2025">FY2025 (Apr–Mar)</option>
            </select>
        </div>
        <a href="{{ $_ENV['APP_ENV'] }}/budget/transactions" class="btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">receipt_long</span>
            <span>Open Budget Ledger</span>
        </a>
    </div>
</div>
