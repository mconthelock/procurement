{{-- Section 3: Bulk Assign GL Bar --}}
<div class="bg-base-100 border border-base-300 border-l-4 border-l-primary p-space-md shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
    <div class="flex flex-wrap items-center gap-2">
        <span class="material-symbols-outlined text-[20px] text-primary">checklist</span>
        <span class="text-sm font-bold text-primary">Bulk Assign GL Account</span>
        <span id="gl-selected-badge" class="badge badge-sm badge-neutral font-mono">0 Selected</span>
        <button type="button" id="gl-clear-selection" class="btn btn-sm btn-ghost hidden">Clear Selection</button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
        <div class="w-full sm:w-80">
            <select id="gl-bulk-select" class="select select-sm border-base-300 w-full"></select>
        </div>
        <button type="button" id="gl-bulk-assign-btn" class="btn btn-sm btn-primary gap-1.5" disabled>
            <span class="material-symbols-outlined text-[18px]">link</span>
            <span>Assign GL to Selected</span>
        </button>
        <button type="button" id="gl-bulk-unmap-btn" class="btn btn-sm btn-outline hover:btn-error gap-1.5" disabled>
            <span class="material-symbols-outlined text-[18px]">link_off</span>
            <span>Clear GL</span>
        </button>
    </div>
</div>
