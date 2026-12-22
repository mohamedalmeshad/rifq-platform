import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Video } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { getDeliveryModeLabel } from '../ui/OnlineClassRoomModal';
import { ASSIGNMENT_TYPE_LABELS, formatArabicDateTime } from '../../utils/formatters';

export const StudentUpcomingClassesCard = ({
  loading,
  onlineClasses = [],
  onLaunchClass,
}) => (
  <section className="bg-surface border border-hairline rounded-2xl p-5">
    <div className="flex items-center justify-between gap-2 mb-3.5">
      <h3 className="text-sm font-bold text-ink">الحصص المباشرة القادمة</h3>
      <span className="text-xs text-ink-muted">
        {onlineClasses.length > 0 ? (
          <>
            <span dir="ltr" className="inline-block tabular-nums">
              {onlineClasses.length}
            </span>{' '}
            مجدولة
          </>
        ) : (
          'لا توجد حصص قريبة'
        )}
      </span>
    </div>

    {loading ? (
      <div className="h-20 rounded-xl bg-surface-subtle animate-pulse" />
    ) : onlineClasses.length === 0 ? (
      <EmptyState
        icon={Video}
        title="لا توجد حصص مرئية مجدولة حالياً"
        description="يمكنك متابعة جدول حلقاتك وسجل الجلسات من صفحة الحصص المباشرة."
      />
    ) : (
      <div className="divide-y divide-hairline-subtle">
        {onlineClasses.slice(0, 2).map((cls) => (
          <div
            key={cls._id}
            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink truncate">{cls.title}</p>
              <p className="text-[11px] text-ink-muted mt-0.5 truncate">
                {cls.groupId?.name || 'حلقة قرآنية'} —{' '}
                {getDeliveryModeLabel({ meetingUrl: cls.meetingUrl })}
              </p>
              <p className="text-[11px] font-medium text-brand mt-1">
                {formatArabicDateTime(cls.scheduledAt)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onLaunchClass(cls)}
              className="px-3.5 py-2 rounded-xl border border-brand-border bg-brand-soft hover:bg-brand text-brand hover:text-ivory text-xs font-semibold shrink-0 transition-colors duration-150"
            >
              انضمام
            </button>
          </div>
        ))}
      </div>
    )}

    <div className="mt-3.5 pt-3 border-t border-hairline-subtle flex justify-end">
      <Link
        to="/student/classes-evaluations"
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
      >
        <span>تفاصيل الحلقات والحصص</span>
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
      </Link>
    </div>
  </section>
);

export const StudentRequiredAssignmentsCard = ({
  loading,
  assignments = [],
  pendingAssignments = [],
  sessionSubmissions = {},
}) => (
  <section className="bg-surface border border-hairline rounded-2xl p-5">
    <div className="flex items-center justify-between gap-2 mb-3.5">
      <h3 className="text-sm font-bold text-ink">الواجبات المطلوبة</h3>
      <StatusBadge tone={pendingAssignments.length > 0 ? 'amber' : 'slate'}>
        {pendingAssignments.length > 0
          ? `${pendingAssignments.length} متاحة للتسليم`
          : 'لا توجد واجبات معلّقة'}
      </StatusBadge>
    </div>

    {loading ? (
      <div className="h-24 rounded-xl bg-surface-subtle animate-pulse" />
    ) : assignments.length === 0 ? (
      <EmptyState
        icon={BookOpen}
        title="لا توجد واجبات مقررة حالياً"
        description="ستظهر الواجبات الموجهة لحلقتك أو حسابك هنا."
      />
    ) : (
      <div className="divide-y divide-hairline-subtle">
        {(pendingAssignments.length > 0 ? pendingAssignments : assignments)
          .slice(0, 2)
          .map((assign) => {
            const isReciting =
              assign.assignmentType === 'RECITING' || assign.isLiveRecordingOnly;
            const isSubmitted = Boolean(sessionSubmissions[String(assign._id)]);

            return (
              <div
                key={assign._id}
                className="py-3.5 first:pt-0 last:pb-0 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-ink leading-snug">{assign.title}</p>
                  <StatusBadge tone={isSubmitted ? 'emerald' : 'slate'}>
                    {isSubmitted
                      ? 'تم التسليم'
                      : ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || 'واجب'}
                  </StatusBadge>
                </div>

                {isReciting && (
                  <p className="text-[11px] font-medium text-status-warning">
                    تسليم صوتي مباشر داخل المنصة
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] font-medium text-ink-muted">
                    الموعد النهائي: {formatArabicDateTime(assign.dueDate)}
                  </span>

                  <Link
                    to={
                      isSubmitted
                        ? '/student/assignments'
                        : `/student/assignments?submit=${assign._id}`
                    }
                    className="px-3 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-brand-soft hover:text-brand hover:border-brand-border text-xs font-semibold text-ink transition-colors duration-150"
                  >
                    {isSubmitted ? 'عرض التسليم' : 'بدء التسليم'}
                  </Link>
                </div>
              </div>
            );
          })}
      </div>
    )}
  </section>
);
