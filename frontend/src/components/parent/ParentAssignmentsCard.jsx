import { useMemo, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { FilterPills } from '../ui/FilterPills';
import { CardListSkeleton } from '../ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';
import { ASSIGNMENT_TYPE_LABELS, formatArabicDateTime } from '../../utils/formatters';

export const ParentAssignmentsCard = ({ loading, assignments = [], stats }) => {
  const [filter, setFilter] = useState('ALL');

  const filteredAssignments = useMemo(() => {
    const now = Date.now();
    if (filter === 'UPCOMING') {
      return assignments.filter((a) => new Date(a.dueDate).getTime() >= now);
    }
    if (filter === 'PAST_DUE') {
      return assignments.filter((a) => new Date(a.dueDate).getTime() < now);
    }
    return assignments;
  }, [assignments, filter]);

  return (
    <section className="lg:col-span-5 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <h2 className="text-base font-bold text-ink">الواجبات</h2>

        <FilterPills
          size="sm"
          variant="soft"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'ALL', label: 'الكل', count: stats.total },
            { value: 'UPCOMING', label: 'القادمة', count: stats.upcomingCount },
            { value: 'PAST_DUE', label: 'منتهية الموعد', count: stats.pastDueCount },
          ]}
        />
      </div>

      {loading ? (
        <CardListSkeleton rows={3} />
      ) : filteredAssignments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="لا توجد واجبات ضمن هذا التصنيف"
          description="ستظهر الواجبات المقررة لحلقات الأبناء هنا."
        />
      ) : (
        <div className="divide-y divide-hairline-subtle">
          {filteredAssignments.map((assign) => {
            const isUpcoming = new Date(assign.dueDate).getTime() >= Date.now();
            return (
              <article
                key={assign._id}
                className="py-3.5 first:pt-0 last:pb-0 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-ink leading-snug">
                    {assign.title}
                  </h3>
                  <StatusBadge tone={isUpcoming ? 'amber' : 'slate'}>
                    {isUpcoming ? 'متاح للتسليم' : 'انتهى الموعد'}
                  </StatusBadge>
                </div>

                <p className="text-[11px] text-ink-muted">
                  {ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || 'واجب'}
                  {assign.groupId?.name ? ` — ${assign.groupId.name}` : ''}
                  {assign.studentId?.fullName ? ` — ${assign.studentId.fullName}` : ''}
                  {assign.targetSurah
                    ? ` — ${getSurahArabicName(assign.targetSurah)}`
                    : ''}
                </p>

                <p className="text-[11px] font-medium text-ink-muted">
                  الاستحقاق: {formatArabicDateTime(assign.dueDate)} — الدرجة القصوى:{' '}
                  <span dir="ltr" className="inline-block tabular-nums font-bold text-ink">
                    {assign.maxScore ?? 10}
                  </span>
                </p>

                {assign.instructions && (
                  <p className="text-xs text-ink-muted pt-1.5 border-t border-hairline-subtle leading-relaxed">
                    {assign.instructions}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ParentAssignmentsCard;
