@php
    $title = $title ?? '';
    $value = $value ?? '0';
    $unit = $unit ?? '';
    $secondaryValue = $secondaryValue ?? null;
    $icon = $icon ?? null;
    $variant = $variant ?? 'default';
    $badge = $badge ?? null;
    $badgeVariant = $badgeVariant ?? 'error';
    $footerText = $footerText ?? null;
    $footerTrend = $footerTrend ?? null;
    $footerTrendType = $footerTrendType ?? 'up';
    $link = $link ?? null;
    $linkText = $linkText ?? 'Review List';

    $borderTopMap = [
        'primary' => 'border-t-2 border-primary',
        'error' => 'border-t-2 border-error',
        'danger' => 'border-t-2 border-error',
        'reject' => 'border-t-2 border-error',
        'warning' => 'border-t-2 border-warning',
        'pending' => 'border-t-2 border-warning',
        'success' => 'border-t-2 border-success',
        'secondary' => 'border-t-2 border-secondary',
    ];
    $borderTopClass = $borderTopMap[$variant] ?? 'border-t-2 border-base-300';

    $valueColorMap = [
        'error' => 'text-error',
        'danger' => 'text-error',
        'reject' => 'text-error',
        'warning' => 'text-warning',
        'pending' => 'text-warning',
    ];
    $valueColorClass = $valueColorMap[$variant] ?? 'text-primary';

    $badgeClassMap = [
        'warning' => 'badge-warning',
        'pending' => 'badge-warning',
        'success' => 'badge-success',
        'neutral' => 'badge-neutral',
    ];
    $badgeClass = $badgeClassMap[$badgeVariant] ?? 'badge-error';
@endphp

<div
    class="card bg-base-100 p-4 shadow-sm border border-base-300 relative flex flex-col justify-between {{ $borderTopClass }}">
    <div>
        <div class="flex items-center justify-between text-mute">
            <span class="text-sm uppercase tracking-wider font-bold">
                {{ $title }}
            </span>
            @if (!empty($badge))
                <span class="badge badge-sm {{ $badgeClass }} font-mono font-bold">
                    {{ $badge }}
                </span>
            @elseif (!empty($icon))
                <span
                    class="material-symbols-outlined text-[20px] {{ $variant === 'error' ? 'text-error' : 'text-mute' }}">
                    {{ $icon }}
                </span>
            @endif
        </div>

        <div class="mt-2 flex items-baseline justify-between">
            <div class="font-bold {{ $valueColorClass }}">
                {{ $value }}
                @if (!empty($unit))
                    <span class="text-body-sm text-mute font-normal ml-1">{{ $unit }}</span>
                @endif
            </div>
            @if (!empty($secondaryValue))
                <div class="font-mono text-body-sm text-secondary font-semibold">
                    {{ $secondaryValue }}
                </div>
            @endif
        </div>
    </div>

    @if (!empty($footerText) || !empty($footerTrend) || !empty($link) || !empty($slot))
        <div class="mt-2 pt-2 border-t border-base-200 flex items-center justify-between text-sm text-mute">
            @if (!empty($footerText))
                <span>{{ $footerText }}</span>
            @endif

            @if (!empty($footerTrend))
                <span
                    class="{{ $footerTrendType === 'down' ? 'text-error' : 'text-success' }} font-semibold flex items-center gap-0.5">
                    <span class="material-symbols-outlined text-[14px]">
                        {{ $footerTrendType === 'down' ? 'trending_down' : 'trending_up' }}
                    </span>
                    {{ $footerTrend }}
                </span>
            @endif

            @if (!empty($link))
                <a href="{{ $link }}"
                    class="text-secondary hover:underline font-semibold flex items-center gap-1">
                    {{ $linkText }}
                    <span class="material-symbols-outlined text-[14px]">arrow_forward</span>
                </a>
            @endif

            @if (!empty($slot))
                {!! $slot !!}
            @endif
        </div>
    @endif
</div>
