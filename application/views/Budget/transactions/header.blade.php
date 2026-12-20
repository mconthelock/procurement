{{-- Section 1: Budget Ledger Header --}}
<div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">PR / PO / GR / INV</span>
            <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
            <span class="badge badge-sm badge-warning badge-outline font-mono">SOFT CONTROL (YTD WARNING)</span>
        </div>
        <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
            {{ $pageTitle ?? 'Budget Ledger (PR/PO)' }}
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            {{ $pageSubtitle ?? '' }}
        </p>
    </div>

    <div class="grid grid-cols-3 gap-2 shrink-0 text-center">
        <div class="bg-base-200 border border-base-300 px-3 py-2">
            <div class="text-xs uppercase font-bold text-info">Commitment</div>
            <div id="tx-stat-commit" class="text-base font-bold font-mono text-primary">฿0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-3 py-2">
            <div class="text-xs uppercase font-bold text-success">Actual</div>
            <div id="tx-stat-actual" class="text-base font-bold font-mono text-primary">฿0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-3 py-2">
            <div class="text-xs uppercase font-bold text-error">YTD Warnings</div>
            <div id="tx-stat-warn" class="text-base font-bold font-mono text-error">0</div>
        </div>
    </div>
</div>
