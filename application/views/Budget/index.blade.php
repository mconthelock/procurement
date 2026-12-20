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
            {{-- Section 1: Standard Page Header --}}
            @include('Budget/index/header')

            {{-- Section 1.5: Active Open Cycle Banner --}}
            @include('Budget/index/cycle-banner')

            {{-- Section 2: KPI Summary Row --}}
            @include('Budget/index/kpi')

            {{-- Section 3: Monthly Budget vs. Commitment vs. Actual Chart (Apr–Mar) --}}
            @include('Budget/index/chart')

            {{-- Section 4: YTD Over-Budget Warning Card --}}
            @include('Budget/index/warnings')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_dashboard' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
