@php
    $status = strtolower($status ?? 'neutral');
    $label = $label ?? ucfirst($status);
    $dot = $dot ?? false;
    $size = $size ?? 'sm'; // xs, sm, md, lg

    $sizeMap = [
        'xs' => 'badge-xs text-[10px]',
        'md' => 'badge-md',
        'lg' => 'badge-lg',
    ];
    $sizeClass = $sizeMap[$size] ?? 'badge-sm text-[11px]';

    $badgeVariantMap = [
        'error' => 'badge-error',
        'danger' => 'badge-error',
        'reject' => 'badge-error',
        'critical' => 'badge-error',
        'overdue' => 'badge-error',
        'warning' => 'badge-warning',
        'pending' => 'badge-warning',
        'awaiting' => 'badge-warning',
        'in_production' => 'badge-warning',
        'review' => 'badge-warning',
        'success' => 'badge-success',
        'approved' => 'badge-success',
        'delivered' => 'badge-success',
        'completed' => 'badge-success',
        'active' => 'badge-success',
        'released' => 'badge-success',
        'primary' => 'badge-primary',
        'secondary' => 'badge-secondary',
        'in_transit' => 'badge-secondary',
        'info' => 'badge-info',
    ];
    $badgeVariantClass = $badgeVariantMap[$status] ?? 'badge-neutral';

    $dotColorMap = [
        'error' => 'bg-error',
        'danger' => 'bg-error',
        'reject' => 'bg-error',
        'critical' => 'bg-error',
        'overdue' => 'bg-error',
        'warning' => 'bg-warning',
        'pending' => 'bg-warning',
        'awaiting' => 'bg-warning',
        'in_production' => 'bg-warning',
        'review' => 'bg-warning',
        'success' => 'bg-success',
        'approved' => 'bg-success',
        'delivered' => 'bg-success',
        'completed' => 'bg-success',
        'active' => 'bg-success',
        'released' => 'bg-success',
        'primary' => 'bg-primary-content',
    ];
    $dotColorClass = $dotColorMap[$status] ?? 'bg-base-content';
@endphp

<span class="badge {{ $badgeVariantClass }} {{ $sizeClass }} font-mono font-bold uppercase tracking-wider gap-1">
    @if ($dot)
        <span class="w-1.5 h-1.5 rounded-full {{ $dotColorClass }}"></span>
    @endif
    <span>{{ $label }}</span>
</span>
