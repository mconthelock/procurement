@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
        <input type="hidden" id="category-id" value="{{ $id ?? '' }}">
        <input type="hidden" id="category-mode" value="{{ $mode ?? 'edit' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Category Detail Header --}}
        @include('Categories/detail/header')

        {{-- Section 2: Category Metadata & Parent Editor --}}
        @include('Categories/detail/info')

        {{-- Section 3: Dynamic Attributes Table (Direct + Inherited Indicator) --}}
        @include('Categories/detail/attributes-table')

        {{-- Create / Edit Attribute Modal --}}
        @include('Categories/detail/modal-attribute')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/categories_detail.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
