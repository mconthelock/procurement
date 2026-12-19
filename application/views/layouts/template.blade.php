<!DOCTYPE html>
<html lang="en" data-theme="light">

<head>
    <meta charset="UTF-8">
    <meta http-equiv="X-UA-Compatible" content="ie=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=0" />
    <meta name="base_url" content="{{ $_ENV['APP_ENV'] }}">
    <meta name="appname" content="{{ $_ENV['APP_NAME'] }}">
    <meta name="appstatus" content="{{ $_ENV['STATE'] }}">
    <meta name="theme-color" content="#C0C0C0">
    <title>AMEC PROCUREMENT</title>
    <link rel="manifest" href="{{ $_ENV['APP_ENV'] }}/manifest.json">
    <link rel="shortcut icon" href="{{ $_ENV['APP_IMG'] }}/favicon.ico">
    <link rel="apple-touch-icon" href="{{ $_ENV['APP_IMG'] }}/favicon.ico">
    <link rel="apple-touch-startup-image" href="{{ $_ENV['APP_IMG'] }}/cube.png">
    <link rel="preload" as="font" type="font/woff2" crossorigin
        href="{{ $_ENV['APP_ENV'] }}/assets/fonts/material-symbols/material-symbols-outlined.woff2">
    <link rel="stylesheet" href="{{ $_ENV['APP_CSS'] }}/tailwind.css?ver={{ $GLOBALS['version'] }}">
    <script>
        if (localStorage.getItem('pin') === null) {
            localStorage.setItem('pin', 'true');
        }
        if (localStorage.getItem('pin') === 'false') {
            document.documentElement.classList.add('sidebar-collapsed');
        }
    </script>
    @yield('styles')
    <script src="{{ $_ENV['APP_ENV'] }}/script.js?ver={{ $GLOBALS['version'] }}"></script>
</head>

<body menuTitle="{{ $title ?? '' }}" class="flex flex-col min-h-screen">
    <div id="nav-progress-bar" aria-hidden="true"></div>
    <input type="hidden" id="appid" value="{{ $_ENV['APP_ID'] }}">
    <!-- Reserve h-16 on mobile to prevent CLS before navbar.js loads -->
    <div id="navbar" class="h-16 md:hidden! max-w-full!"></div>
    <div class="drawer md:drawer-open">
        <input id="my-drawer-2" type="checkbox" class="drawer-toggle" />
        <div class="drawer-content flex flex-col items-center justify-start w-full h-full">
            <!-- Page content here -->
            <div class="flex-1 flex flex-col w-full px-2 my-5 md:px-4">
                <div class="min-h-[calc(100vh-3rem)]" id="main-contents">
                    @yield('contents')
                </div>
            </div>
        </div>
        <div class="drawer-side z-51!">
            <div id="sidebar" class="size-xl h-full"></div>
            <script>
                (function () {
                    try {
                        var html = sessionStorage.getItem('amec_sidebar_html');
                        var el = document.getElementById('sidebar');
                        if (!html || !el) return;
                        el.outerHTML = html;
                        var sb = document.getElementById('sidebar');
                        if (!sb) return;
                        var collapsed = localStorage.getItem('pin') === 'false';
                        sb.classList.toggle('collapsed', collapsed);
                        sb.classList.remove('collapsed-hover');
                        sb.querySelectorAll('.menu-focus').forEach(function (a) {
                            a.classList.remove('menu-focus');
                        });
                        sb.querySelectorAll('details[open]').forEach(function (d) {
                            d.removeAttribute('open');
                        });
                        var title = document.body.getAttribute('menuTitle');
                        if (title) {
                            var item = sb.querySelector('.' + CSS.escape(title));
                            if (item) {
                                var det = item.closest('details');
                                if (det) det.setAttribute('open', '');
                                var link = item.querySelector('a');
                                if (link) link.classList.add('menu-focus');
                            }
                        }
                    } catch (e) {}
                })();
            </script>
        </div>
    </div>

    <div class="toast toast-end z-50 min-w-80" id="toast-alert"></div>
    <script src="{{ $_ENV['APP_JS'] }}/apps.js?ver={{ $GLOBALS['version'] }}"></script>
    @section('scripts')
    @show
</body>

</html>
