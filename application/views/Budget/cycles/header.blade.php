{{-- Section 1: Budget Cycle & Annual Roll-over Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">ACCOUNTING / ADMIN</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span id="cyc-open-badge" class="badge badge-sm badge-info font-mono">OPEN CYCLE: —</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'Budget Cycle & Annual Roll-over' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="cyc-rollover-btn" class="btn btn-sm btn-accent gap-1.5">
            <span class="material-symbols-outlined text-[18px]">published_with_changes</span>
            <span>Trigger OB Annual Roll-over</span>
        </button>
        <button type="button" id="cyc-new-btn" class="btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>Open / Configure Cycle</span>
        </button>
    </div>
</div>
