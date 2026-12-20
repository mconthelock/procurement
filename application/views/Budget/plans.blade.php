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
            {{-- Section 1: Header + Create New Plan CTA --}}
            @include('Budget/plans/header')

            {{-- Section 2: Filter Bar --}}
            @include('Budget/plans/filters')

            {{-- Section 3: Plan List DataTable --}}
            @include('Budget/plans/table')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_plans' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
