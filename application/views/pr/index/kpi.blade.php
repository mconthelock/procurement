<section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
    <div class="card bg-base-100 p-4 shadow-sm border-t-4 border-t-primary">
        <div class="flex items-center justify-between text-xs font-bold uppercase text-mute">
            <span>Draft PR</span>
            <span class="material-symbols-outlined text-[20px] text-primary">edit_note</span>
        </div>
        <div id="kpi-draft" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="text-xs text-mute pt-2 mt-2 border-t border-base-200">ยังไม่ส่งอนุมัติ</div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border-t-4 border-t-info">
        <div class="flex items-center justify-between text-xs font-bold uppercase text-mute">
            <span>Pending Approval</span>
            <span class="material-symbols-outlined text-[20px] text-info">hourglass_top</span>
        </div>
        <div id="kpi-pending" class="text-2xl font-bold font-mono text-primary mt-2">0</div>
        <div class="text-xs text-mute pt-2 mt-2 border-t border-base-200">รอผลอนุมัติใน Project Form</div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border-t-4 border-t-warning">
        <div class="flex items-center justify-between text-xs font-bold uppercase text-mute">
            <span>Returned (Action Needed)</span>
            <span class="material-symbols-outlined text-[20px] text-warning">undo</span>
        </div>
        <div id="kpi-returned" class="text-2xl font-bold font-mono text-warning mt-2">0</div>
        <div class="text-xs text-mute pt-2 mt-2 border-t border-base-200">ส่งกลับแก้ไข (แก้ได้ทั้ง 2 ระบบ)</div>
    </div>

    <div class="card bg-base-100 p-4 shadow-sm border-t-4 border-t-success">
        <div class="flex items-center justify-between text-xs font-bold uppercase text-mute">
            <span>Approved (Ready for PO)</span>
            <span class="material-symbols-outlined text-[20px] text-success">verified</span>
        </div>
        <div id="kpi-approved" class="text-2xl font-bold font-mono text-success mt-2">0</div>
        <div class="text-xs text-mute pt-2 mt-2 border-t border-base-200">อนุมัติครบ 3 กลุ่มแล้ว</div>
    </div>
</section>
