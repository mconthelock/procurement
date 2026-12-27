@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
        <input type="hidden" id="pr-id" value="{{ $prId ?? '' }}">
        <input type="hidden" id="pr-version" value="1">
        <input type="hidden" id="pr-status" value="DRAFT">
        <input type="hidden" id="current-empno" value="{{ $_SESSION['user']->SEMPNO ?? '' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Page Header --}}
        @include('PR/form/header')

        {{-- Return Banner (visible only when editing a RETURNED PR) --}}
        <div id="pr-return-banner" class="hidden bg-warning/10 border-l-4 border-warning p-space-md shadow-sm">
            <div class="flex items-start gap-3">
                <span class="material-symbols-outlined text-[22px] text-warning">undo</span>
                <div>
                    <div class="font-bold text-primary">PR Returned for Revision</div>
                    <p id="pr-return-reason" class="text-sm text-secondary mt-0.5"></p>
                </div>
            </div>
        </div>

        <form id="pr-editor-form" class="flex flex-col gap-space-md">
            {{-- Section 2: Quotation & Header Info --}}
            @include('PR/form/quotation')

            {{-- Section 3: Line Items & Mandatory Budget Allocation --}}
            @include('PR/form/items')

            {{-- Section 4: 3-Group Approval & YTD Budget Preview --}}
            @include('PR/form/preview')
        </form>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/pr_form.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
