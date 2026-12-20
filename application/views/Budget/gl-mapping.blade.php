@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Budget Module Shell Bar --}}
        @include('Budget/shared/shell-bar')

        {{-- Access Denied Guard (ACCOUNTING / ADMIN only) --}}
        @include('Budget/shared/access-denied')

        {{-- Main Page Content --}}
        <div id="budget-page-content" class="flex flex-col gap-space-md">
            {{-- Section 1: Header --}}
            @include('Budget/gl-mapping/header')

            {{-- Section 2: Filters --}}
            @include('Budget/gl-mapping/filters')

            {{-- Section 3: Bulk Assign GL Bar --}}
            @include('Budget/gl-mapping/bulk-bar')

            {{-- Section 4: Leaf Categories DataTable --}}
            @include('Budget/gl-mapping/table')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_gl_mapping' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
