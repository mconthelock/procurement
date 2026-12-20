{{-- Section 1: Sticky Workspace Header Bar --}}
<div id="pe-sticky-header"
    class="sticky top-0 z-30 bg-base-100 border border-base-300 border-t-4 border-t-primary shadow-sm p-space-md space-y-3">
    <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div class="space-y-1 min-w-0">
            <div class="flex flex-wrap items-center gap-2">
                <a href="{{ $_ENV['APP_ENV'] }}/budget/plans" class="btn btn-sm btn-ghost px-1.5 gap-1">
                    <span class="material-symbols-outlined text-[18px]">arrow_back</span>
                    <span>Plans</span>
                </a>
                <span id="pe-plan-code" class="badge badge-sm badge-primary font-mono font-bold">{{ $planId ?? '—' }}</span>
                <span id="pe-cycle-badge"></span>
                <span id="pe-status-badge"></span>
                <span id="pe-dirty-badge" class="badge badge-sm badge-warning font-mono font-bold hidden">UNSAVED CHANGES</span>
                <span id="pe-readonly-badge" class="badge badge-sm badge-neutral font-mono hidden">READ-ONLY</span>
            </div>
            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span class="font-bold text-primary" id="pe-cc-label">—</span>
                <span class="text-mute font-mono text-xs" id="pe-fy-label">—</span>
                <span class="text-mute font-mono text-xs" id="pe-lock-label">—</span>
                <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono">SCOPE: —</span>
            </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 shrink-0">
            <button type="button" id="pe-export-btn" class="btn btn-sm btn-outline gap-1.5">
                <span class="material-symbols-outlined text-[18px]">download</span>
                <span>Export Excel</span>
            </button>
            <button type="button" id="pe-import-btn" class="btn btn-sm btn-outline gap-1.5">
                <span class="material-symbols-outlined text-[18px]">upload_file</span>
                <span>Import Excel</span>
            </button>
            <button type="button" id="pe-save-btn" class="btn btn-sm btn-primary gap-1.5">
                <span class="material-symbols-outlined text-[18px]">save</span>
                <span>Save Draft</span>
            </button>
            <button type="button" id="pe-submit-btn" class="btn btn-sm btn-accent gap-1.5">
                <span class="material-symbols-outlined text-[18px]">send</span>
                <span>Submit for Approval</span>
            </button>
        </div>
    </div>

    {{-- 5-Year Live Roll-up Summary Pills (Y0 - Y4) --}}
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-base-200">
        <div class="bg-base-200 border border-base-300 px-3 py-1.5">
            <div class="text-xs font-bold uppercase text-mute" id="pe-pill-y0-lbl">Y0</div>
            <div class="text-sm font-bold font-mono text-primary" id="pe-pill-y0">฿0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-3 py-1.5">
            <div class="text-xs font-bold uppercase text-mute" id="pe-pill-y1-lbl">Y1</div>
            <div class="text-sm font-bold font-mono text-primary" id="pe-pill-y1">฿0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-3 py-1.5">
            <div class="text-xs font-bold uppercase text-mute" id="pe-pill-y2-lbl">Y2</div>
            <div class="text-sm font-bold font-mono text-primary" id="pe-pill-y2">฿0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-3 py-1.5">
            <div class="text-xs font-bold uppercase text-mute" id="pe-pill-y3-lbl">Y3</div>
            <div class="text-sm font-bold font-mono text-primary" id="pe-pill-y3">฿0</div>
        </div>
        <div class="bg-base-200 border border-base-300 px-3 py-1.5">
            <div class="text-xs font-bold uppercase text-mute" id="pe-pill-y4-lbl">Y4</div>
            <div class="text-sm font-bold font-mono text-primary" id="pe-pill-y4">฿0</div>
        </div>
        <div class="bg-primary text-white border border-primary px-3 py-1.5">
            <div class="text-xs font-bold uppercase opacity-80">5-Year Total</div>
            <div class="text-sm font-bold font-mono" id="pe-pill-total">฿0</div>
        </div>
    </div>
</div>
