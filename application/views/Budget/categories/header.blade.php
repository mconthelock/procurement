{{-- Section 1: Category Tree Manager Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">MASTER DATA</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span id="cat-role-hint" class="badge badge-sm badge-info badge-outline font-mono">—</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'Category Tree Manager' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="cat-expand-all" class="btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">unfold_more</span>
            <span>Expand All</span>
        </button>
        <button type="button" id="cat-collapse-all" class="btn btn-sm btn-outline gap-1.5">
            <span class="material-symbols-outlined text-[18px]">unfold_less</span>
            <span>Collapse All</span>
        </button>
        <button type="button" id="cat-add-main-btn" class="btn btn-sm btn-primary gap-1.5 hidden">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>New Main Type (2-Char)</span>
        </button>
    </div>
</div>
