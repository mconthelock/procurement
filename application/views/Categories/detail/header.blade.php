<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                CATEGORY DETAIL
            </span>
            <span id="detail-category-id-badge" class="badge badge-outline font-mono text-xs font-bold uppercase">
                ID: {{ $id ?: 'NEW' }}
            </span>
        </div>
        <h1 id="detail-category-title" class="text-3xl font-bold tracking-tight text-primary">
            {{ $id ? 'Loading Category...' : 'New Category' }}
        </h1>
        <p id="detail-category-path" class="text-sm text-mute font-mono">
            Hierarchy Path: -
        </p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/Categories" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to Categories</span>
        </a>
        <button type="button" id="btn-save-category-info" class="btn btn-sm btn-primary gap-1.5 category-write-any">
            <span class="material-symbols-outlined text-[18px]">save</span>
            <span>Save Category</span>
        </button>
    </div>
</div>
