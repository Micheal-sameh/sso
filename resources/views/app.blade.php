@php
    $locale = app()->getLocale();
    // The auth host redirects everything but the OAuth flow to the accounts host, so an app
    // installed from it would leave its own origin on launch. Only offer install elsewhere.
    $authHost = strtolower((string) config('app.auth_host'));
    $installable = $authHost === '' || strtolower(request()->getHost()) !== $authHost;
    $direction = $locale === 'ar' ? 'rtl' : 'ltr';
@endphp
<!DOCTYPE html>
<html lang="{{ $locale }}" dir="{{ $direction }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title inertia>{{ config('app.name', 'Ava Rewase Development Center') }}</title>

    @if ($installable)
        <link rel="manifest" href="/manifest.webmanifest">
    @endif
    {{-- Matches --ava-primary (light) and --ava-bg (dark) in tokens.css. --}}
    <meta name="theme-color" content="#343a40" media="(prefers-color-scheme: light)">
    <meta name="theme-color" content="#1b201f" media="(prefers-color-scheme: dark)">

    @if ($installable)
        {{-- iOS: Safari ignores the web manifest's own install/standalone hints --}}
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="apple-mobile-web-app-title" content="Ava Rewase">
    @endif
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
    <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png">
    {{-- iOS launch screens (logo on the theme background) so the installed app doesn't flash white.
         iOS only uses an image whose size matches the phone exactly, hence one per iPhone size;
         generated from public/images/logo.png. --}}
    @if ($installable)
    @foreach ([[375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [440, 956, 3]] as [$w, $h, $r])
        @foreach (['light', 'dark'] as $mode)
            <link rel="apple-touch-startup-image" href="/icons/splash/{{ $w }}x{{ $h }}-{{ $r }}x-{{ $mode }}.png" media="(device-width: {{ $w }}px) and (device-height: {{ $h }}px) and (-webkit-device-pixel-ratio: {{ $r }}) and (orientation: portrait) and (prefers-color-scheme: {{ $mode }})">
        @endforeach
    @endforeach
    @endif

    {{-- Start the hero banner download with the HTML instead of waiting for React to render it.
         Keep in sync with resources/ts/shared/ui/HeroImage.tsx. --}}
    @if (in_array($page['component'] ?? null, ['Welcome', 'Account/MyApps'], true))
        <link rel="preload" as="image" type="image/webp" fetchpriority="high"
              imagesrcset="/images/hero-banner-768.webp 768w, /images/hero-banner-1376.webp 1376w"
              imagesizes="{{ $page['component'] === 'Welcome' ? '(min-width: 920px) 880px, 100vw' : '(min-width: 700px) 640px, 100vw' }}">
    @endif

    @php
        // Bootstrap first so app.css (bundled with app.tsx) overrides it. The
        // current page's module is included so Vite emits modulepreload tags
        // for it, instead of the browser discovering it only after app.js runs.
        // Translations are code-split too (see resources/ts/i18n/index.ts).
        $i18nLocale = $locale === 'ar' ? 'ar' : 'en';
        $viteEntries = [
            "resources/ts/styles/bootstrap-{$direction}.css",
            'resources/ts/app.tsx',
            "resources/ts/i18n/locales/{$i18nLocale}/index.ts",
        ];
        $component = $page['component'] ?? null;
        $pageEntry = "resources/ts/pages/{$component}.tsx";
        if ($component !== null && is_file(base_path($pageEntry))) {
            $viteEntries[] = $pageEntry;
        }
        if ($component !== null && str_starts_with($component, 'Admin/')) {
            $viteEntries[] = "resources/ts/i18n/locales/{$i18nLocale}/admin.json";
        }
    @endphp
    {{-- Critical splash styles, inlined: the bundled CSS (base.css) arrives after
         first paint, so without these the splash renders unstyled in the corner.
         Keep in sync with .app-splash in resources/ts/styles/partials/base.css. --}}
    <style>
        .app-splash{position:fixed;inset:0;z-index:2000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:var(--ava-bg,#f2f4f0);opacity:1;transition:opacity .25s ease-out}
        .app-splash img{display:block}
        .app-splash-spinner{width:28px;height:28px;border-radius:50%;border:3px solid var(--ava-border,#dbdfd8);border-top-color:var(--ava-secondary,#3f6b64);animation:app-splash-spin .8s linear infinite}
        .app-splash-hide{opacity:0;pointer-events:none}
        @keyframes app-splash-spin{to{transform:rotate(360deg)}}
    </style>
    @php
        // Load the bundled CSS without blocking first paint, so the splash above shows
        // immediately instead of a white screen. app.tsx switches these to media="all"
        // (inline onload handlers would be blocked by the CSP).
        \Illuminate\Support\Facades\Vite::useStyleTagAttributes(['media' => 'print', 'data-defer' => '1']);
    @endphp
    @viteReactRefresh
    @vite($viteEntries)
    @inertiaHead
</head>
<body>
    <div id="app-splash" class="app-splash">
        <img src="/images/logo-240.webp" alt="" width="120" height="87" style="object-fit: contain;">
        <div class="app-splash-spinner"></div>
    </div>

    @inertia
</body>
</html>
