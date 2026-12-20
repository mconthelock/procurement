@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Standard Page Header --}}
        @include('Partshortage/index/header')

        {{-- Section 2: Bulk Part Shortage Data Table --}}
        @include('Partshortage/index/table')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/partshortage.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
