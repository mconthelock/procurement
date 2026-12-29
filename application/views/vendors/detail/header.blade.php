<!-- Section 1: Standard Page Header Component -->
<div class="bg-base-100 shadow-sm border border-base-300 flex flex-col">
    <div
        class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md p-space-lg border-b border-base-200">
        <div class="space-y-space-xs max-w-4xl min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-3">
                <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">
                    AMEC-PRO-VMM
                </span>
                <span id="view-VND_STATUS" class="badge badge-sm badge-success font-mono font-bold uppercase">
                    Active
                </span>
                <span id="view-VENDGROUPTYPE_BADGE"
                    class="badge badge-sm badge-outline border-primary text-primary font-mono font-bold uppercase">
                    -
                </span>
                <span id="view-VND_CLASS_BADGE" class="badge badge-sm badge-secondary font-mono font-bold uppercase">
                    CLASS: -
                </span>
                <span id="view-VND_ORIGIN_BADGE"
                    class="badge badge-sm badge-outline border-info text-info font-mono font-bold uppercase">
                    ORIGIN: -
                </span>
                <span id="view-V1099_BADGE" class="vendor-accounting-only badge badge-sm badge-ghost font-mono uppercase text-secondary">
                    1099: -
                </span>
                <a id="link-ref-eva" href="#"
                    class="hidden badge badge-sm badge-info font-mono font-bold gap-1 hover:opacity-80 transition-opacity">
                    <span class="material-symbols-outlined text-[14px]">link</span>
                    <span id="view-REF_EVANO">EVA: -</span>
                </a>
                <span id="badge-ref-nvf"
                    class="hidden badge badge-sm badge-outline border-base-300 text-mute font-mono">
                    NVF: -
                </span>
            </div>

            <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary wrap-break-word">
                <span id="header-VND_CODE" class="font-mono">{{ $id ?: '-' }}</span>
                <span class="text-base-300 font-normal mx-1">—</span>
                <span id="header-VND_NAME">Loading Vendor Profile...</span>
            </h1>

            <p class="text-sm text-mute leading-relaxed flex flex-wrap items-center gap-x-3 gap-y-1">
                <span id="header-VND_TNAME" class="text-secondary font-medium">-</span>
                <span class="vendor-accounting-only text-base-300">•</span>
                <span class="vendor-accounting-only">Tax ID / Swift: <strong id="header-TAXID" class="font-mono text-primary">-</strong></span>
                <span class="text-base-300">•</span>
                <span>Category: <strong id="header-CATEGORY" class="text-primary">-</strong></span>
            </p>
        </div>

        <div class="flex flex-wrap items-center gap-space-sm shrink-0">
            <button type="button" id="btn-export-profile" class="btn btn-sm btn-outline gap-1.5">
                <span class="material-symbols-outlined text-[18px]">download</span>
                <span>Export</span>
            </button>
            <a href="{{ $_ENV['APP_ENV'] }}/vendors" class="btn btn-sm btn-outline gap-1.5">
                <span class="material-symbols-outlined text-[18px]">arrow_back</span>
                <span>Back</span>
            </a>
        </div>
    </div>

    <!-- Sibling Vendor Code Switcher Bar (PURSYS.VENDORS_CODE Grouping) -->
    <div id="vendor-group-switcher"
        class="px-space-lg py-2.5 bg-base-200/70 border-b border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2 min-w-0">
            <span class="inline-flex items-center gap-1 text-xs font-mono font-bold uppercase text-secondary">
                <span class="material-symbols-outlined text-[16px] text-primary">hub</span>
                <span id="switcher-group-label">Vendor Group: Standalone</span>
            </span>
            <div id="switcher-code-pills" class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs font-mono text-mute">Single Vendor Code</span>
            </div>
        </div>
        <button type="button" id="btn-open-group-manager"
            class="vendor-write-only btn btn-sm btn-outline border-primary bg-white text-primary shrink-0 gap-1">
            <span class="material-symbols-outlined text-[16px]">link</span>
            <span>Manage Group / Link Codes</span>
        </button>
    </div>

    <!-- Conditional Pending Cover Sheet Request Alert Banner -->
    <div id="pending-cover-banner"
        class="hidden px-space-lg py-3 bg-warning/10 border-l-4 border-warning flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
        <div class="flex items-start sm:items-center gap-space-sm">
            <span class="material-symbols-outlined text-warning text-[22px] shrink-0">pending_actions</span>
            <div class="text-sm">
                <span class="font-bold uppercase tracking-wider text-primary">
                    Pending Cover Sheet Request In Progress
                </span>
                <p class="text-secondary mt-0.5">
                    Form <strong id="pending-form-no" class="font-mono text-primary">-</strong>
                    (Mode: <strong id="pending-form-mode" class="font-mono uppercase">-</strong>)
                    is currently awaiting <strong id="pending-form-step" class="text-primary">-</strong> approval.
                    New modification requests are locked until this revision completes.
                </p>
            </div>
        </div>
        <button type="button" id="btn-inspect-pending-form"
            class="btn btn-sm btn-outline border-primary text-primary shrink-0 gap-1">
            <span class="material-symbols-outlined text-[16px]">visibility</span>
            <span>Inspect Pending Revision</span>
        </button>
    </div>

    <!-- Conditional DO NOT USE / Hold Warning Banner -->
    <div id="hold-vendor-banner"
        class="hidden px-space-lg py-3 bg-error/10 border-l-4 border-error flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
        <div class="flex items-start sm:items-center gap-space-sm">
            <span class="material-symbols-outlined text-accent text-[22px] shrink-0">block</span>
            <div class="text-sm">
                <span class="font-bold uppercase tracking-wider text-accent">
                    Vendor Restricted / Hold Status
                </span>
                <p id="hold-vendor-reason" class="text-secondary mt-0.5">
                    This vendor is flagged as Hold or DO NOT USE. Verify compliance status before issuing any Purchase
                    Orders.
                </p>
            </div>
        </div>
    </div>
</div>
