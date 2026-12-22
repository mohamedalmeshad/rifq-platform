const ICON_TONES = {
  emerald: 'bg-brand-soft text-brand',
  amber: 'bg-status-warning-bg text-status-warning',
  blue: 'bg-brand-soft text-brand',
  rose: 'bg-status-danger-bg text-status-danger',
  slate: 'bg-surface-subtle text-ink-muted',
};

export const StatCard = ({
  title,
  value,
  ltrValue = false,
  subtitle,
  subtitleTone = 'muted',
  icon: Icon,
  tone = 'emerald',
  progressPercent = null,
  loading = false,
}) => {
  if (loading) {
    return (
      <div className="bg-surface border border-hairline rounded-2xl p-5 rifq-skeleton-delayed">
        <div className="flex items-start justify-between gap-3 animate-pulse">
          <div className="space-y-2.5 flex-1">
            <div className="h-3.5 w-28 bg-surface-subtle rounded" />
            <div className="h-7 w-20 bg-surface-subtle rounded" />
            <div className="h-3 w-32 bg-surface-subtle rounded" />
          </div>
          <div className="w-10 h-10 rounded-xl bg-surface-subtle shrink-0" />
        </div>
      </div>
    );
  }

  const iconStyle = ICON_TONES[tone] || ICON_TONES.emerald;
  const subColor =
    subtitleTone === 'emerald'
      ? 'text-status-success font-medium'
      : subtitleTone === 'rose'
      ? 'text-status-danger font-medium'
      : subtitleTone === 'amber'
      ? 'text-status-warning font-medium'
      : 'text-ink-muted';

  const shouldForceLtr =
    ltrValue ||
    typeof value === 'number' ||
    (typeof value === 'string' && /^[0-9.\s/%+-]+$/.test(value.trim()));

  return (
    <div className="bg-surface border border-hairline rounded-2xl p-5 transition-colors duration-150 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-ink-muted truncate">{title}</p>
          <div className="text-2xl sm:text-[26px] font-bold text-ink mt-1.5 leading-tight">
            {shouldForceLtr ? (
              <span dir="ltr" className="inline-block tabular-nums">
                {value}
              </span>
            ) : (
              value
            )}
          </div>
        </div>

        {Icon && (
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}
          >
            <Icon className="w-5 h-5" strokeWidth={1.65} />
          </div>
        )}
      </div>

      {(subtitle || typeof progressPercent === 'number') && (
        <div className="mt-3.5 pt-2.5 border-t border-hairline-subtle">
          {subtitle && <p className={`text-xs ${subColor}`}>{subtitle}</p>}
          {typeof progressPercent === 'number' && (
            <div className="w-full h-1.5 bg-hairline-subtle rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-brand rounded-full transition-all duration-150"
                style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StatCard;
