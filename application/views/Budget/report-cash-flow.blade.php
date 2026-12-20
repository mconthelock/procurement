@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        @include('layouts/breadcrumb')
        @include('Budget/shared/shell-bar')
        @include('Budget/shared/access-denied')

        <div id="budget-page-content" class="flex flex-col gap-space-md">
            @include('Budget/report-cash-flow/header')
            @include('Budget/shared/report-filter-bar')
            @include('Budget/report-cash-flow/chart')
            @include('Budget/report-cash-flow/table')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_report_cash_flow' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
