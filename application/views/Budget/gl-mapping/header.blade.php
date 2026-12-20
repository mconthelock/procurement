{{-- Section 1: GL Account Mapping Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">ACCOUNTING ONLY</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span class="badge badge-sm badge-info badge-outline font-mono">N:1 GL MAPPING</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'GL Account Mapping' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    {{-- Live Mapping Coverage Summary --}}
    <div class="grid grid-cols-3 gap-2 shrink-0 text-center">
        <div class="bg-base-200 border border-base-300 px-4 py-2">
            <div class="text-xs uppercase font-bold text-mute">Leaf Total</div>
            <div id="gl-stat-total" class="text-xl font-bold font-mono text-primary">0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-4 py-2">
            <div class="text-xs uppercase font-bold text-success">Mapped</div>
            <div id="gl-stat-mapped" class="text-xl font-bold font-mono text-success">0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-4 py-2">
            <div class="text-xs uppercase font-bold text-warning">Unmapped</div>
            <div id="gl-stat-unmapped" class="text-xl font-bold font-mono text-error">0</div>
        </div>
    </div>
</div>
