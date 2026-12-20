{{-- Role Access Denied Banner (toggled by shell.js) --}}
<div id="budget-access-denied" class="hidden bg-base-100 border border-base-300 border-l-4 border-l-error p-space-lg shadow-sm">
    <div class="flex items-start gap-3">
        <span class="material-symbols-outlined text-[24px] text-error shrink-0">gpp_bad</span>
        <div class="space-y-1">
            <h2 class="text-lg font-bold text-primary">Access Restricted</h2>
            <p class="text-sm text-mute">
                บทบาทปัจจุบัน (<strong id="budget-denied-role" class="font-mono text-primary">-</strong>)
                ไม่มีสิทธิ์เข้าถึงหน้านี้ตามตารางสิทธิ์ผู้ใช้งาน (Roles Matrix)
            </p>
            <div class="pt-2">
                <a href="{{ $_ENV['APP_ENV'] }}/budget" class="btn btn-sm btn-primary gap-1.5">
                    <span class="material-symbols-outlined text-[18px]">arrow_back</span>
                    <span>Back to Budget Dashboard</span>
                </a>
            </div>
        </div>
    </div>
</div>
