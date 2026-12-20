@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Budget Module Shell Bar (5-Section Nav + Mock Role Switcher) --}}
        @include('Budget/shared/shell-bar')

        {{-- Access Denied Guard --}}
        @include('Budget/shared/access-denied')

        {{-- Main Page Content --}}
        <div id="budget-page-content" class="flex flex-col gap-space-md">
            <div class="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-space-md bg-base-100 p-space-lg shadow-sm border border-base-300">
                <div class="space-y-space-xs max-w-3xl">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="badge badge-sm badge-primary font-mono uppercase tracking-wider font-bold">AMEC-BGT-SYS</span>
                        <span id="budget-scope-badge" class="badge badge-sm badge-outline font-mono font-bold">SCOPE: —</span>
                        @if (!empty($phaseNote))
                            <span class="badge badge-sm badge-info badge-outline font-mono">{{ $phaseNote }}</span>
                        @endif
                    </div>
                    <h1 class="text-2xl lg:text-3xl font-bold tracking-tight text-primary">
                        {{ $pageTitle ?? 'Budget Module' }}
                    </h1>
                    <p class="text-sm text-mute leading-relaxed">
                        {{ $pageSubtitle ?? '' }}
                    </p>
                </div>
            </div>

            <div class="bg-base-100 border border-base-300 border-l-4 border-l-info p-space-lg shadow-sm">
                <div class="flex items-start gap-3">
                    <span class="material-symbols-outlined text-[24px] text-info shrink-0">construction</span>
                    <div class="space-y-1">
                        <h2 class="text-base font-bold text-primary">Route &amp; Shell Registered</h2>
                        <p class="text-sm text-mute">
                            หน้านี้เชื่อมต่อ route, role guard และ API facade เรียบร้อยแล้ว — อยู่ระหว่างดำเนินการตามแผนงาน
                            (<strong class="font-mono text-primary">{{ $phaseNote ?? 'Upcoming Phase' }}</strong>)
                        </p>
                    </div>
                </div>
            </div>
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_shell' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
