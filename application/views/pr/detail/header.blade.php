<div
    class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border-b border-base-300">
    <div class="space-y-space-xs max-w-3xl">
        <div class="flex flex-wrap items-center gap-2">
            <span class="badge badge-primary font-mono text-xs uppercase tracking-wider font-bold">
                AMEC-PRO-PR
            </span>
            <span id="detail-status-badge"></span>
            <span id="detail-group-badge"></span>
        </div>
        <h1 id="detail-pr-no" class="text-3xl font-bold tracking-tight font-mono text-primary">
            Loading PR...
        </h1>
        <p id="detail-subtitle" class="text-sm text-mute leading-relaxed"></p>
    </div>

    <div class="flex flex-wrap items-center gap-space-sm shrink-0">
        <a href="{{ $_ENV['APP_ENV'] }}/PurchaseReq" class="btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back</span>
        </a>
        <a id="btn-open-in-form" href="#" target="_blank" rel="noopener noreferrer"
            class="hidden btn btn-sm btn-outline border-primary text-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">open_in_new</span>
            <span>Open in Project Form</span>
        </a>
        <a id="btn-edit-pr" href="#" class="hidden btn btn-sm btn-outline border-base-300 gap-1.5">
            <span class="material-symbols-outlined text-[18px]">edit</span>
            <span>Edit PR</span>
        </a>
        <button type="button" id="btn-detail-submit" class="hidden btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">send</span>
            <span>Submit for Approval</span>
        </button>
        <button type="button" id="btn-detail-cancel" class="hidden btn btn-sm btn-outline border-error text-error gap-1.5">
            <span class="material-symbols-outlined text-[18px]">cancel</span>
            <span>Cancel PR</span>
        </button>
        <button type="button" id="btn-detail-recreate" class="hidden btn btn-sm btn-primary gap-1.5">
            <span class="material-symbols-outlined text-[18px]">content_copy</span>
            <span>Recreate from Rejected</span>
        </button>
    </div>
</div>
