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
            @include('Budget/transactions/header')

            {{-- Section 2: Filter Bar --}}
            @include('Budget/transactions/filters')

            {{-- Section 3: Transactions Ledger DataTable --}}
            @include('Budget/transactions/table')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_transactions' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
