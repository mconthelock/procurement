{{-- Shared Budget Module Shell Bar: 5-Section Navigation + Mock Role Switcher --}}
<input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
<input type="hidden" id="budget-page-key" value="{{ $pageKey ?? 'dashboard' }}">

<div class="bg-base-100 border border-base-300 shadow-sm">
    {{-- Top Meta + Mock Role Switcher Strip --}}
    <div class="px-space-md py-2.5 bg-base-200 border-b border-base-300 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
            <span class="badge badge-sm badge-primary font-mono font-bold uppercase tracking-wider">AMEC-BUDGET</span>
            <span class="text-sm font-semibold text-primary">Budget Management &amp; Planning</span>
            <span class="text-xs text-mute font-mono hidden sm:inline">FY Apr–Mar • THB</span>
        </div>

        <div class="flex flex-wrap items-center gap-2">
            <div id="budget-role-switcher" class="hidden flex-wrap items-center gap-2"></div>
            <button type="button" id="budget-mock-reset" class="btn btn-sm btn-outline hidden gap-1"
                title="Reset mock seed data">
                <span class="material-symbols-outlined text-[18px]">restart_alt</span>
                <span>Reset Mock</span>
            </button>
        </div>
    </div>

    {{-- 5-Section Grouped Navigation --}}
    <nav id="budget-module-nav" aria-label="Budget Navigation"
        class="px-space-md py-2 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-base-200 text-sm">
        {{-- Populated & role-filtered by assets/script/budget/shell.js --}}
        <span class="text-sm text-mute">Loading navigation...</span>
    </nav>
</div>
