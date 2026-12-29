<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span id="detail-sku-badge" class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                {{ $id ? 'LOADING...' : 'NEW PRODUCT' }}
            </span>
            <span id="detail-type-badge" class="badge badge-outline font-mono text-xs font-bold uppercase">
                GOODS
            </span>
            <span id="detail-status-badge" class="badge badge-success font-mono text-xs font-bold uppercase">
                ACTIVE
            </span>
        </div>
        <h1 id="detail-product-title" class="text-3xl font-bold tracking-tight text-primary">
            {{ $id ? 'Loading Product...' : 'Create New Product' }}
        </h1>
        <p id="detail-category-path" class="text-sm text-mute font-mono">
            Category: -
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/Products" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to Catalog</span>
        </a>
        @if (($mode ?? 'edit') !== 'create')
            <a href="{{ $_ENV['APP_ENV'] }}/Quotations" class="btn btn-sm btn-outline border-primary gap-1.5">
                <span class="material-symbols-outlined text-[18px]">request_quote</span>
                <span>Manage Quotations</span>
            </a>
        @endif
        <button type="button" id="btn-save-product" class="btn btn-sm btn-primary gap-1.5 product-write-only">
            <span class="material-symbols-outlined text-[18px]">save</span>
            <span>{{ ($mode ?? 'edit') === 'create' ? 'Create Product' : 'Save Product' }}</span>
        </button>
    </div>
</div>
