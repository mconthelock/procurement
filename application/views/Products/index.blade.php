@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('Products/index/header')

        {{-- Section 2: KPI Summary Ribbon --}}
        @include('Products/index/kpi')

        {{-- Section 3: Filter Strip --}}
        @include('Products/index/filters')

        {{-- Section 4: Server-Side Product Catalog DataTable --}}
        @include('Products/index/table')

        {{-- Quick Create / Edit Product Modal --}}
        @include('Products/index/modal-product')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/products.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
