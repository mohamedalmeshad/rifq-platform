import { Link } from 'react-router-dom';
import { Award, BookOpen, CalendarCheck2, ClipboardCheck, Users } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { CardListSkeleton } from '../ui/Skeleton';
import { TRACK_TYPE_LABELS, formatScheduleDay } from '../../utils/formatters';

export const GroupStudentRosterPanel = ({
  group,
  students = [],
  attendanceByStudent = {},
  loading = false,
}) => {
  if (!group) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-6">
        <EmptyState
          icon={Users}
          title="اختر حلقة لعرض طلابها"
          description="حدد إحدى الحلقات المسندة إليك لاستعراض قائمة الطلاب المسجلين ومتابعة التسميع وخطط المراجعة."
        />
      </section>
    );
  }

  const trackMeta = TRACK_TYPE_LABELS[group.trackType] || {
    label: group.trackType,
    tone: 'emerald',
  };

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-hairline-subtle">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h2 className="text-base sm:text-lg font-bold text-ink">{group.name}</h2>
            <StatusBadge tone={trackMeta.tone}>{trackMeta.label}</StatusBadge>
          </div>
          {group.curriculumDescription && (
            <p className="text-xs text-ink-muted leading-relaxed">{group.curriculumDescription}</p>
          )}
          {group.schedule?.length > 0 && (
            <p className="text-xs text-ink-muted">
              المواعيد:{' '}
              {group.schedule
                .map((s) => `${formatScheduleDay(s.day)} ${s.time}`)
                .join('، ')}
            </p>
          )}
        </div>

        <Link
          to={`/teacher/sessions?groupId=${group._id}`}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 shrink-0"
        >
          <CalendarCheck2 className="w-4 h-4" strokeWidth={1.65} />
          <span>الجلسات وكشف الحضور</span>
        </Link>
      </div>

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="لا يوجد طلاب مسجلون في هذه الحلقة حالياً"
          description="عند إلحاق طلاب بهذه الحلقة عبر إدارة الفرع سيظهرون هنا تلقائياً."
        />
      ) : (
        <div className="divide-y divide-hairline-subtle">
          {students.map((student) => {
            const studentId = String(student._id);
            const att = attendanceByStudent[studentId];
            const attendancePct =
              att && Number.isFinite(Number(att.attendancePercentage))
                ? Number(att.attendancePercentage)
                : null;

            return (
              <div
                key={studentId}
                className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center flex-wrap gap-2">
                    <p className="text-sm font-bold text-ink">{student.fullName}</p>
                    <StatusBadge tone={student.isIndependent ? 'neutral' : 'warning'}>
                      {student.isIndependent ? 'طالب مستقل' : 'بمتابعة ولي الأمر'}
                    </StatusBadge>
                    {attendancePct !== null && (
                      <StatusBadge
                        tone={
                          attendancePct >= 85
                            ? 'success'
                            : attendancePct >= 65
                            ? 'warning'
                            : 'danger'
                        }
                      >
                        الحضور{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {attendancePct}%
                        </span>
                      </StatusBadge>
                    )}
                  </div>

                  {att && (
                    <p className="text-xs text-ink-muted">
                      الجلسات المرصودة:{' '}
                      <span dir="ltr" className="inline-block tabular-nums font-medium text-ink">
                        {att.totalSessions}
                      </span>{' '}
                      — حاضر:{' '}
                      <span dir="ltr" className="inline-block tabular-nums">
                        {att.counts?.PRESENT ?? 0}
                      </span>
                      ، بعذر:{' '}
                      <span dir="ltr" className="inline-block tabular-nums">
                        {att.counts?.EXCUSED ?? 0}
                      </span>
                      ، غائب:{' '}
                      <span dir="ltr" className="inline-block tabular-nums">
                        {att.counts?.ABSENT ?? 0}
                      </span>
                    </p>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-2 shrink-0">
                  <Link
                    to={`/teacher/rpi-studio?tab=log&studentId=${studentId}&groupId=${group._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-medium text-ink transition-colors duration-150"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-brand" strokeWidth={1.65} />
                    <span>تسجيل تسميع</span>
                  </Link>

                  <Link
                    to={`/teacher/rpi-studio?tab=plans&studentId=${studentId}&groupId=${group._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-medium text-ink transition-colors duration-150"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5 text-brand" strokeWidth={1.65} />
                    <span>خطة المراجعة</span>
                  </Link>

                  <Link
                    to={`/teacher/online-classes?tab=evaluations&studentId=${studentId}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-medium text-ink transition-colors duration-150"
                  >
                    <Award className="w-3.5 h-3.5 text-brand" strokeWidth={1.65} />
                    <span>التقييمات</span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default GroupStudentRosterPanel;
