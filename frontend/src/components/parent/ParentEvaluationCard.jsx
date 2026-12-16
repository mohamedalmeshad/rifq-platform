import { StatusBadge } from '../common/StatusBadge';
import { EVALUATION_TYPE_LABELS, formatArabicDate } from '../../utils/formatters';

export const ParentEvaluationCard = ({
  evaluation,
  showChildName = false,
  memorizationAvg = null,
  tajweedAvg = null,
}) => (
  <article className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-4">
    <div className="flex items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-bold text-[#0F172A]">
          {EVALUATION_TYPE_LABELS[evaluation.type] || 'تقييم'}
          {showChildName ? ` • ${evaluation.childName}` : ''}
        </h3>
        <p className="text-xs text-[#64748B] mt-0.5">
          {evaluation.groupId?.name || 'الحلقة'}
          {evaluation.teacherId?.fullName ? ` • ${evaluation.teacherId.fullName}` : ''}
        </p>
      </div>

      <div className="flex flex-col items-end gap-1">
        <StatusBadge tone={evaluation.type === 'FINAL' ? 'blue' : 'emerald'}>
          {evaluation.type === 'FINAL' ? 'نهائي' : 'دوري'}
        </StatusBadge>
        <span className="text-[11px] text-[#64748B]">
          {formatArabicDate(evaluation.createdAt)}
        </span>
      </div>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3 text-center">
      <div>
        <p className="text-[11px] text-[#64748B]">التقييم العام</p>
        <p className="text-sm font-bold text-[#0D7A5F] mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {Number(evaluation.overallScore).toFixed(1)} / 10
          </span>
        </p>
      </div>
      <div>
        <p className="text-[11px] text-[#64748B]">متوسط الحفظ</p>
        <p className="text-sm font-bold text-[#0F172A] mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {memorizationAvg ?? '—'}
          </span>
        </p>
      </div>
      <div>
        <p className="text-[11px] text-[#64748B]">متوسط التجويد</p>
        <p className="text-sm font-bold text-[#0F172A] mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {tajweedAvg ?? '—'}
          </span>
        </p>
      </div>
      <div>
        <p className="text-[11px] text-[#64748B]">الحضور</p>
        <p className="text-sm font-bold text-[#0F172A] mt-0.5">
          <span dir="ltr" className="inline-block tabular-nums">
            {evaluation.attendancePercentage != null
              ? `${evaluation.attendancePercentage}%`
              : '—'}
          </span>
        </p>
      </div>
    </div>

    {evaluation.comments && (
      <p className="text-xs text-[#475569] leading-relaxed">{evaluation.comments}</p>
    )}
  </article>
);

export default ParentEvaluationCard;
