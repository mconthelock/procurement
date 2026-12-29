<section class="bg-base-100 shadow-sm border border-base-300 p-space-md flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
    <div class="flex items-center gap-2 text-xs text-mute font-mono">
        <span class="material-symbols-outlined text-[18px] text-secondary">verified_user</span>
        <span>Workflow: DRAFT &rarr; PENDING &rarr; APPROVED (Syncs Price Master &amp; Audit Trail) / REJECTED</span>
    </div>

    <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="btn-qt-delete" class="btn btn-sm btn-outline btn-error gap-1.5 hidden">
            <span class="material-symbols-outlined text-[18px]">delete</span>
            <span>Delete Draft</span>
        </button>
        <button type="button" id="btn-qt-save" class="btn btn-sm btn-outline border-primary gap-1.5 hidden">
            <span class="material-symbols-outlined text-[18px]">save</span>
            <span>Save Draft</span>
        </button>
        <button type="button" id="btn-qt-submit" class="btn btn-sm btn-primary gap-1.5 hidden">
            <span class="material-symbols-outlined text-[18px]">send</span>
            <span>Submit for Approval</span>
        </button>
        <button type="button" id="btn-qt-reject" class="btn btn-sm btn-outline btn-error gap-1.5 hidden">
            <span class="material-symbols-outlined text-[18px]">cancel</span>
            <span>Reject</span>
        </button>
        <button type="button" id="btn-qt-approve" class="btn btn-sm btn-success gap-1.5 hidden">
            <span class="material-symbols-outlined text-[18px]">check_circle</span>
            <span>Approve &amp; Sync Prices</span>
        </button>
    </div>
</section>
