<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span id="qt-detail-id-badge" class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                {{ $id ? "QT #{$id}" : 'NEW QUOTATION' }}
            </span>
            <span id="qt-detail-status-badge" class="badge badge-neutral font-mono text-xs font-bold uppercase">
                DRAFT
            </span>
        </div>
        <h1 id="qt-detail-title" class="text-3xl font-bold tracking-tight text-primary">
            {{ $id ? 'Loading Quotation...' : 'Create Vendor Quotation' }}
        </h1>
        <p id="qt-detail-subtitle" class="text-sm text-mute font-mono">
            Only DRAFT quotations can be edited. Approving a PENDING quotation atomically syncs active prices into Price Master.
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/Quotations" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to Quotations</span>
        </a>
    </div>
</div>
