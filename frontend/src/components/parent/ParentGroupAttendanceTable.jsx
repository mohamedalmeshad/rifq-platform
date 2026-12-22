import { CalendarCheck2 } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { TableSkeleton } from '../ui/Skeleton';
import { TRACK_TYPE_LABELS } from '../../utils/formatters';

export const ParentGroupAttendanceTable = ({
  loading,
  overallAttendance,
  groupAttendanceRows = [],
  showChildName = false,
}) => (
  <section className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-bold text-ink">سجل الحضور</h2>
      <StatusBadge tone="slate">
        <span dir="ltr" className="inline-block tabular-nums">
          {overallAttendance.totalSessions}
        </span>{' '}
        جلسة
      </StatusBadge>
    </div>

    <div className="grid grid-cols-4 divide-x divide-x-reverse divide-hairline-subtle rounded-xl border border-hairline-subtle bg-canvas text-center">
      <div className="p-3.5">
        <p className="text-xs text-ink-muted">حاضر</p>
        <p className="text-base font-bold text-brand mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.PRESENT}
          </span>
        </p>
      </div>
      <div className="p-3.5">
        <p className="text-xs text-ink-muted">متأخر</p>
        <p className="text-base font-bold text-status-warning mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.LATE}
          </span>
        </p>
      </div>
      <div className="p-3.5">
        <p className="text-xs text-ink-muted">بعذر</p>
        <p className="text-base font-bold text-ink-muted mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.EXCUSED}
          </span>
        </p>
      </div>
      <div className="p-3.5">
        <p className="text-xs text-ink-muted">غائب</p>
        <p className="text-base font-bold text-status-danger mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.ABSENT}
          </span>
        </p>
      </div>
    </div>

    {loading ? (
      <TableSkeleton rows={3} />
    ) : groupAttendanceRows.length === 0 ? (
      <EmptyState
        icon={CalendarCheck2}
        title="لا توجد إحصاءات حضور مسجلة بعد"
        description="ستظهر نسب الحضور لكل حلقة هنا فور تسجيل الجلسات."
      />
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-start border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-ink-muted">
              {showChildName && (
                <th className="py-3 px-3 font-semibold text-start rounded-s-xl">الطالب</th>
              )}
              <th
                className={`py-3 px-3 font-semibold text-start ${
                  !showChildName ? 'rounded-s-xl' : ''
                }`}
              >
                الحلقة
              </th>
              <th className="py-3 px-3 font-semibold text-start">المسار</th>
              <th className="py-3 px-3 font-semibold text-start">الجلسات</th>
              <th className="py-3 px-3 font-semibold text-start">حاضر / بعذر</th>
              <th className="py-3 px-3 font-semibold text-start">تأخر / غياب</th>
              <th className="py-3 px-3 font-semibold text-start rounded-e-xl">نسبة الحضور</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-subtle">
            {groupAttendanceRows.map((row) => {
              const track =
                TRACK_TYPE_LABELS[row.trackType] ||
                TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
              return (
                <tr key={row.key} className="hover:bg-canvas transition-colors duration-150">
                  {showChildName && (
                    <td className="py-3.5 px-3 font-semibold text-ink">{row.childName}</td>
                  )}
                  <td className="py-3.5 px-3 font-bold text-ink">{row.groupName}</td>
                  <td className="py-3.5 px-3 text-ink-muted">{track.label}</td>
                  <td className="py-3.5 px-3 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {row.totalSessions ?? 0}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-brand">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {(row.counts?.PRESENT ?? 0) + (row.counts?.EXCUSED ?? 0)}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {(row.counts?.LATE ?? 0) + (row.counts?.ABSENT ?? 0)}
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <StatusBadge
                      tone={
                        (row.totalSessions ?? 0) === 0
                          ? 'slate'
                          : (row.attendancePercentage ?? 0) >= 85
                          ? 'emerald'
                          : 'amber'
                      }
                    >
                      {(row.totalSessions ?? 0) > 0 ? (
                        <span dir="ltr" className="inline-block tabular-nums">
                          {row.attendancePercentage}%
                        </span>
                      ) : (
                        'لا جلسات'
                      )}
                    </StatusBadge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export default ParentGroupAttendanceTable;
