export const FilterPills = ({
  options = [],
  value,
  onChange,
  variant = 'solid',
  size = 'md',
  ariaLabel = 'خيارات التصفية',
}) => {
  const sizeClass =
    size === 'sm' ? 'px-3 py-1.5 text-xs rounded-xl' : 'px-3.5 py-2 text-xs sm:text-[13px] rounded-xl';

  return (
    <div className="flex items-center flex-wrap gap-2" role="tablist" aria-label={ariaLabel}>
      {options.map((opt) => {
        const isActive = opt.value === value;
        const activeClass =
          variant === 'soft'
            ? 'bg-[#EAF7F2] text-[#0D7A5F] border-[#0D7A5F]/40 font-semibold'
            : 'bg-[#0D7A5F] text-white border-[#0D7A5F] font-semibold';
        const idleClass =
          'bg-white text-[#475569] border-[#E3EAE6] hover:bg-[#F8FAF9] hover:border-[#CBD7D2] font-medium';

        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange?.(opt.value)}
            className={`inline-flex items-center gap-1.5 border transition-colors ${sizeClass} ${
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
                      ? 'bg-[#0D7A5F]/15 text-[#0D7A5F]'
                      : 'bg-white/20 text-white'
                    : 'bg-[#F3F6F5] text-[#64748B]'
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
