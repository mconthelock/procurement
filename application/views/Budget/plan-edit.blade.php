@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="pe-plan-id" value="{{ $planId ?? '' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Budget Module Shell Bar --}}
        @include('Budget/shared/shell-bar')

        {{-- Access Denied Guard --}}
        @include('Budget/shared/access-denied')

        {{-- Main Workspace Content --}}
        <div id="budget-page-content" class="flex flex-col gap-space-md">
            {{-- Section 1: Sticky Workspace Header & Y0-Y4 Summary Pills --}}
            @include('Budget/plan-edit/header')

            {{-- Section 2: 3-Tab Horizon Switcher (Y0 / Y1 / Y2-Y4) --}}
            @include('Budget/plan-edit/tabs')

            {{-- Section 3: Interactive Tree Grid & Expandable Payment Plan --}}
            @include('Budget/plan-edit/grid')

            {{-- Section 4: Excel Import & Validation Modal --}}
            @include('Budget/plan-edit/modal-import')

            {{-- Section 5: Pre-Submit Review & IEBGP_ Approval Form Modal --}}
            @include('Budget/plan-edit/modal-submit')
        </div>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/{{ $bundle ?? 'Budget_plan_edit' }}.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
