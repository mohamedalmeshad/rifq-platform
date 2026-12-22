import { StatusBadge } from '../common/StatusBadge';
import { EVALUATION_TYPE_LABELS, formatArabicDate } from '../../utils/formatters';

export const ParentEvaluationCard = ({
  evaluation,
  showChildName = false,
  memorizationAvg = null,
  tajweedAvg = null,
}) => (
  <article className="bg-surface border border-hairline rounded-2xl p-5 space-y-4">
    <div className="flex items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-bold text-ink">
          {EVALUATION_TYPE_LABELS[evaluation.type] || 'تقييم'}
          {showChildName ? ` — ${evaluation.childName}` : ''}
        </h3>
        <p className="text-xs text-ink-muted mt-0.5">
          {evaluation.groupId?.name || 'الحلقة'}
          {evaluation.teacherId?.fullName ? ` — ${evaluation.teacherId.fullName}` : ''}
        </p>
      </div>

      <div className="flex flex-col items-end gap-1">
        <StatusBadge tone={evaluation.type === 'FINAL' ? 'blue' : 'emerald'}>
          {evaluation.type === 'FINAL' ? 'نهائي' : 'دوري'}
        </StatusBadge>
        <span className="text-[11px] text-ink-muted">
          {formatArabicDate(evaluation.createdAt)}
        </span>
      </div>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-hairline-subtle rounded-xl border border-hairline-subtle bg-canvas text-center">
      <div className="p-3">
        <p className="text-[11px] text-ink-muted">التقييم العام</p>
        <p className="text-sm font-bold text-brand mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {Number(evaluation.overallScore).toFixed(1)} / 10
          </span>
        </p>
      </div>
      <div className="p-3">
        <p className="text-[11px] text-ink-muted">متوسط الحفظ</p>
        <p className="text-sm font-bold text-ink mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {memorizationAvg ?? '—'}
          </span>
        </p>
      </div>
      <div className="p-3">
        <p className="text-[11px] text-ink-muted">متوسط التجويد</p>
        <p className="text-sm font-bold text-ink mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {tajweedAvg ?? '—'}
          </span>
        </p>
      </div>
      <div className="p-3">
        <p className="text-[11px] text-ink-muted">الحضور</p>
        <p className="text-sm font-bold text-ink mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {evaluation.attendancePercentage != null
              ? `${evaluation.attendancePercentage}%`
              : '—'}
          </span>
        </p>
      </div>
    </div>

    {evaluation.comments && (
      <p className="text-xs text-ink-muted leading-relaxed">{evaluation.comments}</p>
    )}
  </article>
);

export default ParentEvaluationCard;
