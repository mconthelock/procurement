@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('Categories/index/header')

        {{-- Section 2: Split Layout — Category Tree (4 cols) + Category Directory Table (8 cols) --}}
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-space-md items-start">
            @include('Categories/index/tree')
            @include('Categories/index/table')
        </div>

        {{-- Create / Edit Category Modal --}}
        @include('Categories/index/modal-category')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/categories.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
