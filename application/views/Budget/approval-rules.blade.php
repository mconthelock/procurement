@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('Budget/approval-rules/header')

        {{-- Section 2: Filter Strip --}}
        @include('Budget/approval-rules/filters')

        {{-- Section 3: Rules DataTable --}}
        @include('Budget/approval-rules/table')

        {{-- Section 4: Create / Edit Rule Modal --}}
        @include('Budget/approval-rules/modal')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/Budget_approval_rules.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
