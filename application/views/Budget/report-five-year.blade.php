@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        @include('layouts/breadcrumb')
        @include('Budget/shared/shell-bar')
        @include('Budget/shared/access-denied')

        <div id="budget-page-content" class="flex flex-col gap-space-md">
            @include('Budget/report-five-year/header')
            @include('Budget/shared/report-filter-bar')
            @include('Budget/report-five-year/chart')
            @include('Budget/report-five-year/table')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_report_five_year' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
