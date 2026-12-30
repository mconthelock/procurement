@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        {{-- Section 0: Breadcrumb & System Status Strip --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Standard Page Header --}}
        @include('receiving/index/header')

        {{-- Section 2: Summary KPI Ribbon --}}
        @include('receiving/index/kpi')

        {{-- Section 3: Precision Filter Strip --}}
        @include('receiving/index/filters')

        {{-- Section 4: Enterprise Receiving Data Table --}}
        @include('receiving/index/table')

        {{-- Detail Modal --}}
        @include('receiving/index/modal-detail')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/receiving.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
