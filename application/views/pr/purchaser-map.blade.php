@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('PR/purchaser-map/header')

        {{-- Section 2: Filter Strip --}}
        @include('PR/purchaser-map/filters')

        {{-- Section 3: Mapping DataTable --}}
        @include('PR/purchaser-map/table')

        {{-- Section 4: Create / Edit Mapping Modal --}}
        @include('PR/purchaser-map/modal')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/pr_purchaser_map.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
