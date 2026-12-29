<!-- Section 4: Enterprise Purchase Orders Data Table -->
<div class="bg-base-100 shadow-sm overflow-hidden border border-base-300">
    <!-- Table Header Status Bar -->
    <div
        class="px-space-md py-2.5 bg-base-100 border-b border-base-200 flex flex-wrap items-center justify-between gap-space-sm text-xs">
        <div class="flex items-center gap-space-md text-mute">
            <span>Active View: <strong class="text-primary" id="active-view-summary">Showing 0 of 0 PO
                    records</strong></span>
            <span class="w-px h-3 bg-base-300 hidden sm:inline-block"></span>
            <span class="flex items-center gap-1">
                <span class="material-symbols-outlined text-[14px] text-secondary">sync</span>
                Synchronized with SCM Orders Master
            </span>
        </div>
    </div>

    <!-- Responsive DataTable -->
    <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Purchase Orders Data Table">
        <table id="table" class="table table-sm w-full border-collapse text-left"></table>
    </div>
</div>
