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
            @include('Budget/shared-pools/header')

            {{-- Section 2: Pool Summary KPIs --}}
            @include('Budget/shared-pools/kpi')

            {{-- Section 3: Shared Pools Table --}}
            @include('Budget/shared-pools/table')

            {{-- Section 4: Consumer Breakdown Modal --}}
            @include('Budget/shared-pools/modal-consumers')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_shared_pools' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
