{{-- Section 1: Budget Plan List Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">PLANNING HUB</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span id="plans-open-cycle-badge" class="badge badge-sm badge-info font-mono">OPEN CYCLE: —</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'Budget Plan List' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    <div class="flex flex-col items-start lg:items-end gap-1.5 shrink-0">
        <button type="button" id="plans-create-btn" class="btn btn-sm btn-primary gap-1.5" disabled>
            <span class="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Create New Plan</span>
        </button>
        <span id="plans-create-hint" class="text-xs text-mute font-mono">—</span>
    </div>
</div>
