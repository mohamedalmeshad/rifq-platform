import { Award, Copy, Pencil, Trash2, Video } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { FilterPills } from '../ui/FilterPills';
import { CardListSkeleton } from '../ui/Skeleton';
import { getDeliveryModeLabel } from '../ui/OnlineClassRoomModal';
import {
  EVALUATION_TYPE_LABELS,
  formatArabicDate,
  formatArabicDateTime,
} from '../../utils/formatters';

export const OnlineClassesGrid = ({
  loading = false,
  classes = [],
  classScope,
  onChangeScope,
  upcomingCount = 0,
  totalCount = 0,
  currentUserId = '',
  onLaunchClass,
  onCopyLink,
  onEditClass,
  onDeleteClass,
}) => (
  <section className="space-y-4">
    <FilterPills
      size="sm"
      variant="soft"
      ariaLabel="تصفية الحصص المباشرة"
      value={classScope}
      onChange={onChangeScope}
      options={[
        { value: 'UPCOMING', label: 'القادمة', count: upcomingCount },
        { value: 'ALL', label: 'جميع الحصص', count: totalCount },
      ]}
    />

    {loading ? (
      <CardListSkeleton rows={3} />
    ) : classes.length === 0 ? (
      <EmptyState
        icon={Video}
        title={
          classScope === 'UPCOMING'
            ? 'لا توجد حصص مباشرة قادمة'
            : 'لا توجد حصص مباشرة مجدولة بعد'
        }
        description="جدول حصة جديدة عبر غرفة رفق المباشرة أو رابط خارجي لتظهر لطلاب الحلقة."
      />
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {classes.map((cls) => {
          const isUpcoming = new Date(cls.scheduledAt).getTime() >= Date.now();
          const creatorId = String(cls.createdBy?._id || cls.createdBy || '');
          const canMutate = Boolean(currentUserId && creatorId === currentUserId);

          return (
            <article
              key={cls._id}
              className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center flex-wrap justify-between gap-2">
                  <StatusBadge tone="neutral">
                    {getDeliveryModeLabel({ meetingUrl: cls.meetingUrl })}
                  </StatusBadge>
                  <StatusBadge tone={isUpcoming ? 'success' : 'neutral'}>
                    {isUpcoming ? 'مجدولة' : 'سابقة'}
                  </StatusBadge>
                </div>

                <div>
                  <h3 className="text-base font-bold text-ink leading-snug">{cls.title}</h3>
                  <p className="text-xs text-ink-muted mt-1">
                    {cls.groupId?.name || 'حلقة'} — {formatArabicDateTime(cls.scheduledAt)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-hairline-subtle">
                <button
                  type="button"
                  onClick={() => onLaunchClass?.(cls)}
                  className="flex-1 py-2 px-3 rounded-xl border border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand text-xs font-semibold transition-colors duration-150"
                >
                  بدء اللقاء المباشر
                </button>

                <button
                  type="button"
                  onClick={() => onCopyLink?.(cls.meetingUrl)}
                  aria-label="نسخ رابط الحصة"
                  title="نسخ الرابط"
                  className="p-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-ink-muted hover:text-ink transition-colors duration-150"
                >
                  <Copy className="w-4 h-4" strokeWidth={1.65} />
                </button>

                {canMutate && (
                  <>
                    <button
                      type="button"
                      onClick={() => onEditClass?.(cls)}
                      aria-label="تعديل الحصة المباشرة"
                      title="تعديل"
                      className="p-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-ink-muted hover:text-ink transition-colors duration-150"
                    >
                      <Pencil className="w-4 h-4" strokeWidth={1.65} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteClass?.(cls)}
                      aria-label="حذف الحصة المباشرة"
                      title="حذف"
                      className="p-2 rounded-xl border border-hairline bg-surface hover:bg-status-danger-bg hover:border-status-danger-border text-ink-muted hover:text-status-danger transition-colors duration-150"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    )}
  </section>
);

export const StudentEvaluationsPanel = ({
  students = [],
  selectedStudentId,
  onSelectStudent,
  evalTypeFilter,
  onChangeEvalTypeFilter,
  evaluations = [],
  filteredEvaluations = [],
  loading = false,
}) => (
  <section className="space-y-5">
    <div className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <label htmlFor="eval-view-student" className="text-xs font-semibold text-ink">
          عرض تقييمات الطالب:
        </label>
        <select
          id="eval-view-student"
          value={selectedStudentId}
          onChange={(e) => onSelectStudent?.(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-canvas border border-hairline text-xs font-semibold text-ink outline-none focus:border-brand min-w-[200px]"
        >
          {students.map((st) => (
            <option key={st._id} value={st._id}>
              {st.fullName}
            </option>
          ))}
        </select>
      </div>

      <FilterPills
        size="sm"
        variant="soft"
        ariaLabel="تصفية نوع التقييم"
        value={evalTypeFilter}
        onChange={onChangeEvalTypeFilter}
        options={[
          { value: 'ALL', label: 'الكل', count: evaluations.length },
          {
            value: 'REGULAR',
            label: EVALUATION_TYPE_LABELS.REGULAR,
            count: evaluations.filter((e) => e.type === 'REGULAR').length,
          },
          {
            value: 'FINAL',
            label: EVALUATION_TYPE_LABELS.FINAL,
            count: evaluations.filter((e) => e.type === 'FINAL').length,
          },
        ]}
      />
    </div>

    {loading ? (
      <CardListSkeleton rows={3} />
    ) : filteredEvaluations.length === 0 ? (
      <EmptyState
        icon={Award}
        title="لا توجد تقييمات مسجلة لهذا الطالب"
        description="أصدر بطاقة تقييم دورية أو نهائية ليُحتسب فيها الحضور تلقائياً وتصل للطالب أو ولي الأمر."
      />
    ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredEvaluations.map((ev) => (
          <article
            key={ev._id}
            className="bg-surface border border-hairline rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-ink">
                  {ev.groupId?.name || 'حلقة تعليمية'}
                </p>
                <p className="text-xs text-ink-muted mt-0.5">{formatArabicDate(ev.createdAt)}</p>
              </div>
              <StatusBadge tone={ev.type === 'FINAL' ? 'success' : 'blue'}>
                {EVALUATION_TYPE_LABELS[ev.type] || ev.type}
              </StatusBadge>
            </div>

            <div className="grid grid-cols-2 divide-x divide-x-reverse divide-hairline-subtle rounded-xl bg-canvas border border-hairline-subtle text-center">
              <div className="p-3.5">
                <p className="text-[11px] text-ink-muted">التقدير العام</p>
                <p className="text-lg font-bold text-ink mt-0.5">
                  <span dir="ltr" className="inline-block tabular-nums">
                    {ev.overallScore} / 10
                  </span>
                </p>
              </div>
              <div className="p-3.5">
                <p className="text-[11px] text-ink-muted">نسبة الحضور</p>
                <p className="text-lg font-bold text-brand mt-0.5">
                  <span dir="ltr" className="inline-block tabular-nums">
                    {ev.attendancePercentage ?? 0}%
                  </span>
                </p>
              </div>
            </div>

            {ev.comments && (
              <p className="text-xs text-ink-muted leading-relaxed">{ev.comments}</p>
            )}
          </article>
        ))}
      </div>
    )}
  </section>
);
