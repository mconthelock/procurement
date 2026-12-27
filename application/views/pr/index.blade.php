@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
        <input type="hidden" id="current-empno" value="{{ $_SESSION['user']->SEMPNO ?? '' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('PR/index/header')

        {{-- Section 2: KPI Ribbon --}}
        @include('PR/index/kpi')

        {{-- Section 3: Filter Strip --}}
        @include('PR/index/filters')

        {{-- Section 4: PR DataTable --}}
        @include('PR/index/table')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/pr_list.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
