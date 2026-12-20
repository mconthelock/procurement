{{-- Section 1.5: Active Open Cycle Banner --}}
<div id="dash-cycle-banner"
    class="hidden bg-base-100 border border-base-300 border-l-4 border-l-accent p-space-md shadow-sm flex-col md:flex-row md:items-center justify-between gap-space-md">
    <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-[24px] text-accent shrink-0 mt-0.5">event_available</span>
        <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
                <span class="badge badge-sm badge-accent font-mono font-bold uppercase">ACTIVE CYCLE OPEN</span>
                <span id="dash-cycle-title" class="text-base font-bold text-primary font-mono">—</span>
                <span id="dash-cycle-window" class="text-xs text-mute font-mono">—</span>
            </div>
            <p id="dash-cycle-desc" class="text-sm text-mute">
                —
            </p>
        </div>
    </div>
    <div class="flex flex-wrap items-center gap-2 shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/budget/plans" class="btn btn-sm btn-accent gap-1.5">
            <span class="material-symbols-outlined text-[18px]">arrow_forward</span>
            <span>Open Budget Plans</span>
        </a>
    </div>
</div>
