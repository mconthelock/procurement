<section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md">
    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-success">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Total Active</span>
            <span class="material-symbols-outlined text-[20px] text-success">check_circle</span>
        </div>
        <div id="kpi-total-active" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            All active SKUs: <strong id="kpi-total-all" class="font-mono text-primary">0</strong> total
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-primary">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Goods</span>
            <span class="material-symbols-outlined text-[20px] text-primary">inventory_2</span>
        </div>
        <div id="kpi-type-goods" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Physical stock &amp; GR items
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-info">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Services</span>
            <span class="material-symbols-outlined text-[20px] text-info">engineering</span>
        </div>
        <div id="kpi-type-service" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Maintenance, calibration &amp; fees
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-warning">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Rentals</span>
            <span class="material-symbols-outlined text-[20px] text-warning">forklift</span>
        </div>
        <div id="kpi-type-rental" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Equipment &amp; contract rentals
        </div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border border-base-300 border-t-4 border-t-error">
        <div class="flex items-center justify-between">
            <span class="text-xs font-bold uppercase tracking-wider text-mute">Discontinued</span>
            <span class="material-symbols-outlined text-[20px] text-error">block</span>
        </div>
        <div id="kpi-status-discontinued" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="border-t border-base-200 mt-3 pt-2 text-xs text-mute">
            Inactive: <strong id="kpi-status-inactive" class="font-mono text-primary">0</strong>
        </div>
    </div>
</section>
