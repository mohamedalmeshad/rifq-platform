const ICON_TONES = {
  emerald: 'bg-[#EAF7F2] text-[#0D7A5F]',
  amber: 'bg-[#FFF8EB] text-[#B45309]',
  blue: 'bg-[#EFF6FF] text-[#1D4ED8]',
  rose: 'bg-[#FEF2F2] text-[#DC2626]',
};

export const StatCard = ({
  title,
  value,
  subtitle,
  subtitleTone = 'muted',
  icon: Icon,
  tone = 'emerald',
  progressPercent = null,
  loading = false,
}) => {
  if (loading) {
    return (
      <div className="bg-white border border-[#E6ECEA] rounded-2xl p-5 shadow-card animate-pulse">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2.5 flex-1">
            <div className="h-3.5 w-28 bg-slate-200 rounded" />
            <div className="h-7 w-20 bg-slate-200 rounded" />
            <div className="h-3 w-32 bg-slate-100 rounded" />
          </div>
          <div className="w-11 h-11 rounded-xl bg-slate-100 shrink-0" />
        </div>
      </div>
    );
  }

  const iconStyle = ICON_TONES[tone] || ICON_TONES.emerald;
  const subColor =
    subtitleTone === 'emerald'
      ? 'text-[#0D7A5F] font-semibold'
      : subtitleTone === 'rose'
      ? 'text-[#DC2626] font-semibold'
      : subtitleTone === 'amber'
      ? 'text-[#B45309] font-semibold'
      : 'text-slate-500';

  return (
    <div className="bg-white border border-[#E6ECEA] rounded-2xl p-5 shadow-card hover:border-[#D0DDD9] transition-colors flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 truncate">{title}</p>
          <p className="text-2xl sm:text-[28px] font-bold text-[#0F172A] tabular-nums mt-1.5 leading-tight">
            {value}
          </p>
        </div>

        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconStyle}`}
          >
            <Icon className="w-5 h-5" strokeWidth={2} />
          </div>
        )}
      </div>

      {(subtitle || typeof progressPercent === 'number') && (
        <div className="mt-3.5 pt-2.5 border-t border-slate-100">
          {subtitle && <p className={`text-xs ${subColor}`}>{subtitle}</p>}
          {typeof progressPercent === 'number' && (
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-[#0D7A5F] rounded-full transition-all duration-300"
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
