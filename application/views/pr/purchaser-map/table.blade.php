<section class="bg-base-100 shadow-sm overflow-hidden border border-base-300">
    <div class="px-space-md py-3 border-b border-base-200 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 text-sm">
            <span class="material-symbols-outlined text-[18px] text-primary">assignment_ind</span>
            <span class="font-bold text-primary">Cost Center → Purchaser &amp; Manager Assignments</span>
            <span id="map-count-badge" class="badge badge-sm badge-neutral font-mono">0</span>
        </div>
        <span class="text-xs text-mute">
            EMPNO = ระบุ Purchaser • ORG_TREE_MGR = ดึงหัวหน้าของ Purchaser จาก OrgTree อัตโนมัติ • ORG_POS = ระบุหน่วยงาน + ตำแหน่ง
        </span>
    </div>

    <div class="overflow-x-auto">
        <table id="purchaser-map-table" class="table table-sm w-full border-collapse text-left">
            <thead>
                <tr class="bg-primary text-white text-xs uppercase tracking-wider">
                    <th>Cost Center ID</th>
                    <th class="text-center">Step</th>
                    <th>Approver Type</th>
                    <th>Approver Target</th>
                    <th class="text-right">Min–Max (THB)</th>
                    <th>Role Label</th>
                    <th>Mode</th>
                    <th class="text-center">Status</th>
                    <th class="text-center w-32">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-base-200 text-sm"></tbody>
        </table>
    </div>
</section>
