import { Link } from 'react-router-dom';
import { ArrowLeft, Check, ClipboardCheck, Loader2 } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { getRpiPriorityMeta, getSurahArabicName } from '../../utils/quranSurahs';

export const StudentQuickRevisionCard = ({
  loading,
  activePlan,
  revisionStats,
  togglingItemId,
  onToggleItem,
}) => (
  <section className="bg-surface border border-hairline rounded-2xl p-5">
    <div className="flex items-center justify-between gap-2 mb-3.5">
      <h3 className="text-sm font-bold text-ink">خطة المراجعة النشطة</h3>
      {activePlan && (
        <StatusBadge tone={revisionStats.remaining === 0 ? 'emerald' : 'amber'}>
          {revisionStats.remaining === 0
            ? 'اكتملت الخطة'
            : `بقي ${revisionStats.remaining} من ${revisionStats.total}`}
        </StatusBadge>
      )}
    </div>

    {loading ? (
      <div className="space-y-2.5 animate-pulse">
        <div className="h-14 rounded-xl bg-surface-subtle" />
        <div className="h-14 rounded-xl bg-surface-subtle" />
      </div>
    ) : !activePlan || revisionStats.sortedItems.length === 0 ? (
      <EmptyState
        icon={ClipboardCheck}
        title="لا توجد خطة مراجعة نشطة"
        description="ستظهر مقاطع المراجعة هنا فور تفعيلها من معلم الحلقة."
      />
    ) : (
      <div className="divide-y divide-hairline-subtle">
        {revisionStats.sortedItems.slice(0, 3).map((item) => {
          const priority = getRpiPriorityMeta(item.priorityIndex);
          const isToggling = togglingItemId === item._id;
          const canToggle = activePlan.status === 'ACTIVE';

          return (
            <div
              key={item._id}
              className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p
                  className={`font-quran text-base font-bold ${
                    item.isCompleted ? 'line-through text-ink-muted' : 'text-ink'
                  }`}
                >
                  {getSurahArabicName(item.surah)} (الآيات{' '}
                  <span dir="ltr" className="inline-block tabular-nums">
                    {item.startAyah}–{item.endAyah}
                  </span>
                  )
                </p>
                <div className="mt-1">
                  <StatusBadge tone={item.isCompleted ? 'emerald' : priority.tone}>
                    {item.isCompleted ? 'تمت المراجعة' : priority.label}
                  </StatusBadge>
                </div>
              </div>

              {canToggle && (
                <button
                  type="button"
                  onClick={() => onToggleItem(item._id)}
                  disabled={isToggling}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150 shrink-0 ${
                    item.isCompleted
                      ? 'bg-brand-soft text-brand border-brand-border'
                      : 'bg-surface text-brand border-hairline hover:bg-brand-soft hover:border-brand-border'
                  }`}
                >
                  {isToggling ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                  ) : item.isCompleted ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={1.65} />
                      <span>مكتمل</span>
                    </>
                  ) : (
                    <span>إتمام المقطع</span>
                  )}
                </button>
              )}
            </div>
          );
        })}
      </div>
    )}

    <div className="mt-4 pt-3 border-t border-hairline-subtle flex justify-end">
      <Link
        to="/student/revision-plan"
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
      >
        <span>فتح خطة المراجعة الكاملة</span>
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
      </Link>
    </div>
  </section>
);

export default StudentQuickRevisionCard;
