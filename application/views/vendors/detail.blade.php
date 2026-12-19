@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="vnd-id" value="{{ $id }}">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        @include('layouts/breadcrumb')
        @include('vendors/detail/header')
        @include('vendors/detail/summary')
        @include('vendors/detail/tabs')
        @include('vendors/detail/directives')
    </main>

    @include('vendors/detail/drawer-diff')
    @include('vendors/detail/drawer-group')
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/vendors_detail.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
