@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Budget Module Shell Bar --}}
        @include('Budget/shared/shell-bar')

        {{-- Access Denied Guard --}}
        @include('Budget/shared/access-denied')

        {{-- Main Page Content --}}
        <div id="budget-page-content" class="flex flex-col gap-space-md">
            {{-- Section 1: Header --}}
            @include('Budget/categories/header')

            {{-- Section 2: Filter Strip & Tree Controls --}}
            @include('Budget/categories/filters')

            {{-- Section 3: Recursive Category Tree --}}
            @include('Budget/categories/tree')

            {{-- Section 4: Add / Edit Category Modal --}}
            @include('Budget/categories/modal')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_categories' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
