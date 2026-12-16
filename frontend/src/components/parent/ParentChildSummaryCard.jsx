import { Link } from 'react-router-dom';
import { ClipboardCheck } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { ProgressBar } from '../ui/ProgressBar';
import { getRpiPriorityMeta, getSurahArabicName } from '../../utils/quranSurahs';

export const ParentChildSummaryCard = ({ child, detailedPlan, onFocusChild }) => {
  const plan = child.activeRevisionPlan;
  const planPercent =
    plan && plan.totalItems > 0
      ? Math.round((plan.completedItems / plan.totalItems) * 100)
      : 0;

  return (
    <article className="rounded-2xl border border-[#E3EAE6] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div>
          <h3 className="text-base font-bold text-[#0F172A]">{child.fullName}</h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            {child.primaryGroup
              ? `الحلقة الأساسية: ${child.primaryGroup}`
              : 'بانتظار الإدراج في حلقة أساسية'}
          </p>
        </div>

        <StatusBadge tone={child.isIndependent ? 'blue' : 'amber'}>
          {child.isIndependent ? 'طالب مستقل' : 'بمتابعة ولي الأمر'}
        </StatusBadge>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
          <p className="text-[11px] text-[#64748B]">نسبة الحضور</p>
          <p className="text-sm font-bold text-[#0D7A5F] mt-1">
            <span dir="ltr" className="inline-block tabular-nums">
              {child.attendanceRate != null ? `${child.attendanceRate}%` : '—'}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
          <p className="text-[11px] text-[#64748B]">متوسط الدرجات</p>
          <p className="text-sm font-bold text-[#0F172A] mt-1">
            <span dir="ltr" className="inline-block tabular-nums">
              {child.averageQuranScore != null ? `${child.averageQuranScore} / 10` : '—'}
            </span>
          </p>
        </div>

        <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
          <p className="text-[11px] text-[#64748B]">خطة المراجعة</p>
          <p className="text-sm font-bold text-[#1D4ED8] mt-1">
            <span dir="ltr" className="inline-block tabular-nums">
              {plan ? `${plan.completedItems} / ${plan.totalItems}` : '—'}
            </span>
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#64748B]">تقدم خطة المراجعة النشطة</span>
          <span className="font-bold text-[#0D7A5F]">
            <span dir="ltr" className="inline-block tabular-nums">
              {plan ? `${planPercent}%` : 'لا توجد خطة نشطة'}
            </span>
          </span>
        </div>
        <ProgressBar value={plan ? planPercent : 0} max={100} size="md" />
      </div>

      {detailedPlan?.items?.length > 0 && (
        <div className="pt-2 border-t border-[#EBF0EE] space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
            <ClipboardCheck className="w-3.5 h-3.5 text-[#0D7A5F]" strokeWidth={1.65} />
            <span>مقاطع الخطة النشطة الحالية</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[...detailedPlan.items]
              .sort(
                (a, b) =>
                  (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
              )
              .slice(0, 4)
              .map((item) => {
                const prio = getRpiPriorityMeta(item.priorityIndex);
                return (
                  <div
                    key={item._id}
                    className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] px-3 py-2 flex items-center justify-between gap-2"
                  >
                    <span className="font-quran text-sm font-bold text-[#0F172A] truncate">
                      {getSurahArabicName(item.surah)} (
                      <span
                        dir="ltr"
                        className="inline-block tabular-nums font-sans text-xs"
                      >
                        {item.startAyah}–{item.endAyah}
                      </span>
                      )
                    </span>
                    <StatusBadge tone={item.isCompleted ? 'emerald' : prio.tone}>
                      {item.isCompleted ? 'مكتمل' : prio.label}
                    </StatusBadge>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      <div className="pt-2 border-t border-[#EBF0EE] flex flex-wrap items-center justify-end gap-2">
        <Link
          to="/parent/attendance-assignments"
          onClick={() => onFocusChild?.(String(child.studentId))}
          className="px-3 py-1.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#475569] transition-colors"
        >
          الحضور والواجبات
        </Link>
        <Link
          to="/parent/evaluations"
          onClick={() => onFocusChild?.(String(child.studentId))}
          className="px-3 py-1.5 rounded-xl bg-[#EAF7F2] hover:bg-[#DDF2E9] text-xs font-semibold text-[#0D7A5F] transition-colors"
        >
          التقييمات والسجل القرآني
        </Link>
      </div>
    </article>
  );
};

export default ParentChildSummaryCard;
