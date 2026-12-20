{{-- Section 2: 3-Tab Horizon Switcher --}}
<div class="bg-base-100 border border-base-300 shadow-sm">
    <div class="px-space-md flex flex-wrap items-center justify-between gap-2 border-b border-base-200">
        <div class="flex flex-wrap items-center" role="tablist">
            <button type="button" role="tab" data-tab="Y0"
                class="pe-tab-btn px-4 py-3 text-sm font-bold border-b-2 border-primary text-primary flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px]">calendar_month</span>
                <span id="pe-tab-y0-title">Y0 (Monthly: Apr–Mar)</span>
            </button>
            <button type="button" role="tab" data-tab="Y1"
                class="pe-tab-btn px-4 py-3 text-sm font-semibold border-b-2 border-transparent text-mute hover:text-primary flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px]">date_range</span>
                <span id="pe-tab-y1-title">Y1 (Monthly + Ref Total)</span>
                <span id="pe-tab-y1-lock" class="badge badge-sm badge-neutral font-mono hidden">LOCKED</span>
            </button>
            <button type="button" role="tab" data-tab="Y2_Y4"
                class="pe-tab-btn px-4 py-3 text-sm font-semibold border-b-2 border-transparent text-mute hover:text-primary flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[18px]">timeline</span>
                <span id="pe-tab-y24-title">Y2 – Y4 (Annual Totals)</span>
                <span id="pe-tab-y24-lock" class="badge badge-sm badge-neutral font-mono hidden">LOCKED</span>
            </button>
        </div>

        <div class="flex items-center gap-2 py-2 text-xs text-mute">
            <span class="inline-flex items-center gap-1">
                <span class="w-3 h-3 bg-base-200 border border-base-300 inline-block"></span>
                <span>Locked Actual</span>
            </span>
            <span class="inline-flex items-center gap-1">
                <span class="w-3 h-3 bg-base-100 border border-primary inline-block"></span>
                <span>Editable Leaf</span>
            </span>
            <span class="inline-flex items-center gap-1">
                <span class="w-3 h-3 bg-primary inline-block"></span>
                <span>Auto-Rollup Parent</span>
            </span>
        </div>
    </div>

    <div id="pe-tab-notice" class="hidden px-space-md py-2 bg-base-200 border-b border-base-300 text-xs text-mute font-mono"></div>
</div>
