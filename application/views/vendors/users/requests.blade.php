<!-- Section 4B: Approval Requests Tracker (PUR-VUSR Webform) -->
<section class="bg-base-100 border border-base-300 shadow-sm">
    <div class="px-space-md py-3 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <span class="w-1.5 h-4 bg-warning"></span>
            <h2 class="text-base font-bold uppercase tracking-wider text-primary">
                Approval Requests (PUR-VUSR)
            </h2>
            <span id="vusr-req-pending-badge" class="badge badge-sm badge-warning font-mono font-bold">0 Pending</span>
        </div>
        <span class="text-xs font-mono text-mute">
            All Add / Edit / Delete changes require Approver sign-off before updating SCM.USERS
        </span>
    </div>

    <div class="overflow-x-auto">
        <table class="table table-sm w-full">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase">
                    <th>Form No</th>
                    <th>Action</th>
                    <th>Vendor</th>
                    <th>User Account</th>
                    <th>Requester</th>
                    <th>Status</th>
                    <th class="text-center">Webform / Action</th>
                </tr>
            </thead>
            <tbody id="vusr-requests-tbody" class="text-sm">
                <tr>
                    <td colspan="7" class="text-center py-6 text-mute">Loading approval requests...</td>
                </tr>
            </tbody>
        </table>
    </div>
</section>
