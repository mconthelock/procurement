@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('Quotations/index/header')

        {{-- Section 2: Filter Strip --}}
        @include('Quotations/index/filters')

        {{-- Section 3: Quotations DataTable --}}
        @include('Quotations/index/table')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/quotations.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
