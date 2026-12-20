@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
        <input type="hidden" id="quotation-id" value="{{ $id ?? '' }}">
        <input type="hidden" id="quotation-mode" value="{{ $mode ?? 'create' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Quotation Detail Header --}}
        @include('Quotations/detail/header')

        {{-- Section 2: Quotation Header Form --}}
        @include('Quotations/detail/form-header')

        {{-- Section 3: Dynamic Quotation Line Items Grid --}}
        @include('Quotations/detail/items-table')

        {{-- Section 4: Workflow & Approval Action Bar --}}
        @include('Quotations/detail/approval-bar')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/quotations_detail.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
