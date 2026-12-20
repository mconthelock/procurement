<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">REPORT 02</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span class="badge badge-sm badge-info badge-outline font-mono">OB vs MYR vs FYR vs ACTUAL</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">{{ $pageTitle ?? 'Variance Analysis Report' }}</h1>
        <p class="text-sm text-mute leading-relaxed">{{ $pageSubtitle ?? '' }}</p>
    </div>
</div>
