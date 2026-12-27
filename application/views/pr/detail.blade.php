@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
        <input type="hidden" id="pr-id" value="{{ $prId ?? '' }}">
        <input type="hidden" id="current-empno" value="{{ $_SESSION['user']->SEMPNO ?? '' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Detail Header & Actions --}}
        @include('PR/detail/header')

        {{-- Warning Banners (Quotation Expired / Over Budget) --}}
        <div id="detail-warnings" class="hidden flex flex-col gap-2"></div>

        {{-- Section 2: Summary & Quotation Reference --}}
        @include('PR/detail/summary')

        {{-- Section 3: Line Items --}}
        @include('PR/detail/items')

        {{-- Section 4: 3-Group Approval Timeline & Revision Diff History --}}
        @include('PR/detail/timeline')
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/pr_detail.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
