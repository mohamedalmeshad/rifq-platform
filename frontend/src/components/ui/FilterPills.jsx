export const FilterPills = ({
  options = [],
  value,
  onChange,
  variant = 'solid',
  size = 'md',
  ariaLabel = 'خيارات التصفية',
}) => {
  const sizeClass =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs rounded-xl'
      : 'px-3.5 py-2 text-xs sm:text-[13px] rounded-xl';

  return (
    <div className="flex items-center flex-wrap gap-2" role="tablist" aria-label={ariaLabel}>
      {options.map((opt) => {
        const isActive = opt.value === value;
        const activeClass =
          variant === 'soft'
            ? 'bg-brand-soft text-brand border-brand-border font-semibold'
            : 'bg-brand text-ivory border-brand font-semibold';
        const idleClass =
          'bg-surface text-ink-muted border-hairline hover:bg-canvas hover:text-ink font-medium';

        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(opt.value)}
            className={`inline-flex items-center gap-1.5 border transition-colors duration-150 ${sizeClass} ${
              isActive ? activeClass : idleClass
            }`}
          >
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                dir="ltr"
                className={`inline-block tabular-nums text-[11px] px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? variant === 'soft'
                      ? 'bg-brand/10 text-brand'
                      : 'bg-ivory/15 text-ivory'
                    : 'bg-surface-subtle text-ink-muted'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default FilterPills;
