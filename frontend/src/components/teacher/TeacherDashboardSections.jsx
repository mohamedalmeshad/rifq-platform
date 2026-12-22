import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarCheck2, FileCheck2, Video } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { CardListSkeleton } from '../ui/Skeleton';
import { getDeliveryModeLabel } from '../ui/OnlineClassRoomModal';
import {
  SESSION_TYPE_LABELS,
  formatArabicDate,
  formatArabicDateTime,
} from '../../utils/formatters';

export const DashboardSubmissionsCard = ({
  loading = false,
  submissions = [],
  onGradeSubmission,
}) => (
  <section className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
    <div className="flex items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-ink">أحدث تسليمات الواجبات</h2>
        <p className="text-xs text-ink-muted mt-0.5">
          مراجعة التسليمات ورصد الدرجات والملاحظات التوجيهية
        </p>
      </div>
      <Link
        to="/teacher/assignments"
        className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
      >
        <span>كل الواجبات</span>
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
      </Link>
    </div>

    {loading ? (
      <CardListSkeleton rows={3} />
    ) : submissions.length === 0 ? (
      <EmptyState
        icon={FileCheck2}
        title="لا توجد تسليمات مستلمة حالياً"
        description="عند تسليم الطلاب لواجباتهم ستظهر هنا للمراجعة والتصحيح المباشر."
      />
    ) : (
      <div className="divide-y divide-hairline-subtle">
        {submissions.slice(0, 6).map((sub) => (
          <div
            key={sub._id}
            className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <p className="text-sm font-bold text-ink">
                  {sub.studentId?.fullName || 'طالب'}
                </p>
                <StatusBadge tone={sub.isLate ? 'danger' : 'success'}>
                  {sub.isLate ? 'متأخر' : 'في الموعد'}
                </StatusBadge>
                {sub.score != null ? (
                  <StatusBadge tone="blue">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {sub.score} / {sub.assignment?.maxScore ?? 10}
                    </span>
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="warning">بانتظار التصحيح</StatusBadge>
                )}
              </div>
              <p className="text-xs text-ink-muted truncate">
                {sub.assignment?.title} — {formatArabicDateTime(sub.submissionDate)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onGradeSubmission?.({ submission: sub, assignment: sub.assignment })}
              className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150 shrink-0"
            >
              {sub.score != null ? 'تعديل التقييم' : 'رصد الدرجة'}
            </button>
          </div>
        ))}
      </div>
    )}
  </section>
);

export const DashboardScheduleColumn = ({
  loading = false,
  onlineClasses = [],
  sessions = [],
  onLaunchClass,
}) => (
  <div className="lg:col-span-5 space-y-6">
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">الحصص المباشرة القادمة</h2>
        <Link
          to="/teacher/online-classes"
          className="text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
        >
          إدارة البث
        </Link>
      </div>

      {loading ? (
        <CardListSkeleton rows={2} />
      ) : onlineClasses.length === 0 ? (
        <EmptyState
          icon={Video}
          title="لا توجد حصص مباشرة قادمة"
          description="يمكنك جدولة حصة مباشرة عبر غرفة رفق أو رابط خارجي من صفحة الحصص المباشرة."
        />
      ) : (
        <div className="space-y-3">
          {onlineClasses.slice(0, 3).map((cls) => (
            <div
              key={cls._id}
              className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-ink truncate">{cls.title}</p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    {cls.groupId?.name || 'حلقة'} — {formatArabicDateTime(cls.scheduledAt)}
                  </p>
                </div>
                <StatusBadge tone="neutral">
                  {getDeliveryModeLabel({ meetingUrl: cls.meetingUrl })}
                </StatusBadge>
              </div>

              <button
                type="button"
                onClick={() => onLaunchClass?.(cls)}
                className="w-full py-2 px-3 rounded-xl border border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand text-xs font-semibold transition-colors duration-150"
              >
                بدء اللقاء المباشر
              </button>
            </div>
          ))}
        </div>
      )}
    </section>

    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">أحدث الجلسات</h2>
        <Link
          to="/teacher/sessions"
          className="text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
        >
          كشوف الحضور
        </Link>
      </div>

      {loading ? (
        <CardListSkeleton rows={2} />
      ) : sessions.length === 0 ? (
        <EmptyState icon={CalendarCheck2} title="لا توجد جلسات مسجلة بعد" />
      ) : (
        <div className="divide-y divide-hairline-subtle">
          {sessions.slice(0, 4).map((s) => (
            <div
              key={s._id}
              className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">
                  {s.notes || s.groupId?.name || 'جلسة حلقة'}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {s.groupId?.name} — {formatArabicDate(s.date)}
                </p>
              </div>
              <StatusBadge tone={s.type === 'ONLINE' ? 'blue' : 'neutral'}>
                {s.type === 'ONLINE'
                  ? 'عن بُعد'
                  : `حضوري — ${SESSION_TYPE_LABELS[s.type] || s.type}`}
              </StatusBadge>
            </div>
          ))}
        </div>
      )}
    </section>
  </div>
);
