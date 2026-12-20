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
            @include('Budget/cycles/header')

            {{-- Section 2: Cycles DataTable --}}
            @include('Budget/cycles/table')

            {{-- Section 3: Open / Close Cycle Modal --}}
            @include('Budget/cycles/modal-cycle')

            {{-- Section 4: Trigger OB Annual Roll-over Preview Modal --}}
            @include('Budget/cycles/modal-rollover')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_cycles' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
