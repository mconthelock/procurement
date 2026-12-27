@extends('layouts/template')

@section('contents')
    <main class="w-full min-h-screen mx-auto flex flex-col gap-space-md">
        <input type="hidden" id="app-env" value="{{ $_ENV['APP_ENV'] }}">
        <input type="hidden" id="product-id" value="{{ $id ?? '' }}">
        <input type="hidden" id="product-mode" value="{{ $mode ?? 'edit' }}">

        {{-- Section 0: Breadcrumb --}}
        @include('layouts/breadcrumb')

        {{-- Section 1: Product Detail Header --}}
        @include('Products/detail/header')

        @if (($mode ?? 'edit') !== 'create')
            {{-- Section 2: Read-Only Summary Ribbon (including LAST_PURCHASE_* cache) --}}
            @include('Products/detail/summary')
        @endif

        {{-- Section 3: Tabbed Product Dossier --}}
        <section class="bg-base-100 shadow-sm border border-base-300 flex flex-col">
            <div class="flex items-center border-b border-base-200 overflow-x-auto px-space-md pt-2 gap-1"
                 id="productDetailTabs" role="tablist" aria-label="Product Detail Sections">
                <button type="button" role="tab" aria-selected="true" data-tab="tab-specs"
                        class="product-detail-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-bold uppercase tracking-wider text-primary border-b-2 border-primary text-nowrap cursor-pointer">
                    <span class="material-symbols-outlined text-[18px]">tune</span>
                    <span>01. Core &amp; Dynamic Specs</span>
                </button>
                @if (($mode ?? 'edit') !== 'create')
                    <button type="button" role="tab" aria-selected="false" data-tab="tab-prices"
                            class="product-detail-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold uppercase tracking-wider text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors">
                        <span class="material-symbols-outlined text-[18px]">payments</span>
                        <span>02. Active Vendor Prices</span>
                    </button>
                    <button type="button" role="tab" aria-selected="false" data-tab="tab-history"
                            class="product-detail-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold uppercase tracking-wider text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors">
                        <span class="material-symbols-outlined text-[18px]">history</span>
                        <span>03. Price History (Audit)</span>
                    </button>
                    <button type="button" role="tab" aria-selected="false" data-tab="tab-legacy"
                            class="product-detail-tab shrink-0 flex items-center gap-2 px-space-md py-space-sm text-sm font-semibold uppercase tracking-wider text-mute border-b-2 border-transparent text-nowrap cursor-pointer hover:text-primary transition-colors">
                        <span class="material-symbols-outlined text-[18px]">account_balance</span>
                        <span>04. Legacy Tracking</span>
                    </button>
                @endif
            </div>

            @include('Products/detail/tab-specs')
            @if (($mode ?? 'edit') !== 'create')
                @include('Products/detail/tab-prices')
                @include('Products/detail/tab-history')
                @include('Products/detail/tab-legacy')
            @endif
        </section>
    </main>
@endsection

@section('scripts')
    <script src="{{ $_ENV['APP_JS'] }}/products_detail.js?ver={{ $GLOBALS['version'] }}"></script>
@endsection
