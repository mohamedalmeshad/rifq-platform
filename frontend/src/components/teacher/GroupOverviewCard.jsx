import { Clock, Users } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { TRACK_TYPE_LABELS, formatScheduleDay } from '../../utils/formatters';

export const GroupOverviewCard = ({
  group,
  selected = false,
  onSelect = null,
  footerAction = null,
}) => {
  const trackMeta = TRACK_TYPE_LABELS[group.trackType] || {
    label: group.trackType,
    tone: 'emerald',
  };
  const studentCount = Array.isArray(group.studentIds) ? group.studentIds.length : 0;

  const cardClasses = `w-full text-start rounded-2xl border p-5 transition-colors duration-150 flex flex-col justify-between gap-4 ${
    selected
      ? 'bg-brand-soft border-brand-border'
      : 'bg-surface border-hairline hover:border-brand-border'
  }`;

  const body = (
    <>
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <StatusBadge tone={trackMeta.tone}>{trackMeta.label}</StatusBadge>
          <StatusBadge tone={group.status === 'ACTIVE' ? 'success' : 'neutral'} dot>
            {group.status === 'ACTIVE' ? 'نشطة' : 'متوقفة'}
          </StatusBadge>
        </div>

        <div>
          <h3 className="text-base font-bold text-ink leading-snug">{group.name}</h3>
          {group.subject && (
            <p className="text-xs text-ink-muted mt-1 line-clamp-2 leading-relaxed">
              {group.subject}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-3 pt-3 border-t border-hairline-subtle">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <Users className="w-3.5 h-3.5 text-brand" strokeWidth={1.65} />
            <span dir="ltr" className="inline-block tabular-nums">
              {studentCount}
            </span>
            <span>{studentCount === 1 ? 'طالب' : 'طلاب'}</span>
          </span>
          {group.level && <span className="truncate">المستوى: {group.level}</span>}
        </div>

        {group.schedule?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {group.schedule.map((slot, idx) => (
              <span
                key={`${slot.day}-${slot.time}-${idx}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-canvas border border-hairline-subtle text-[11px] text-ink-muted font-medium"
              >
                <Clock className="w-3 h-3 text-brand shrink-0" strokeWidth={1.65} />
                <span>{formatScheduleDay(slot.day)}</span>
                <span dir="ltr" className="inline-block tabular-nums">
                  {slot.time}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );

  if (onSelect && !footerAction) {
    return (
      <button type="button" onClick={() => onSelect(group)} className={cardClasses}>
        {body}
      </button>
    );
  }

  return (
    <div className={cardClasses}>
      {body}
      {footerAction && <div className="pt-1">{footerAction}</div>}
    </div>
  );
};

export default GroupOverviewCard;
