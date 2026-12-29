<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-CATALOG
            </span>
            <span class="badge badge-outline font-mono text-xs font-bold uppercase">
                PRODUCT MASTER
            </span>
        </div>
        <h1 class="text-3xl font-bold tracking-tight text-primary">
            Product Master Catalog
        </h1>
        <p class="text-sm text-mute leading-relaxed">
            ทะเบียนสินค้า วัสดุ และงานบริการกลาง • Manage physical goods, services, and rentals with hierarchical
            categories, dynamic technical specs, and quotation-controlled pricing.
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <button type="button" id="btn-export-products" class="btn btn-sm btn-outline border-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">download</span>
            <span>Export Excel</span>
        </button>
        <a href="{{ $_ENV['APP_ENV'] }}/products/detail" class="btn btn-sm btn-primary gap-1.5 product-write-only">
            <span class="material-symbols-outlined text-[18px]">add</span>
            <span>New Product</span>
        </a>
    </div>
</div>
