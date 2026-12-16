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
  <section className="lg:col-span-7 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-5">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-base font-bold text-[#0F172A]">سجل الحضور</h2>
      <StatusBadge tone="slate">
        <span dir="ltr" className="inline-block tabular-nums">
          {overallAttendance.totalSessions}
        </span>{' '}
        جلسة
      </StatusBadge>
    </div>

    <div className="grid grid-cols-4 gap-2.5 rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 text-center">
      <div>
        <p className="text-xs text-[#64748B]">حاضر</p>
        <p className="text-base font-bold text-[#0D7A5F] mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.PRESENT}
          </span>
        </p>
      </div>
      <div>
        <p className="text-xs text-[#64748B]">متأخر</p>
        <p className="text-base font-bold text-[#B45309] mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.LATE}
          </span>
        </p>
      </div>
      <div>
        <p className="text-xs text-[#64748B]">بعذر</p>
        <p className="text-base font-bold text-[#475569] mt-1">
          <span dir="ltr" className="inline-block tabular-nums">
            {overallAttendance.counts.EXCUSED}
          </span>
        </p>
      </div>
      <div>
        <p className="text-xs text-[#64748B]">غائب</p>
        <p className="text-base font-bold text-[#DC2626] mt-1">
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
        <table className="w-full text-xs text-start">
          <thead>
            <tr className="border-b border-[#EBF0EE] bg-[#F8FAF9] text-[#64748B]">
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
          <tbody className="divide-y divide-[#EBF0EE]">
            {groupAttendanceRows.map((row) => {
              const track =
                TRACK_TYPE_LABELS[row.trackType] ||
                TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
              return (
                <tr key={row.key} className="hover:bg-[#F8FAF9]">
                  {showChildName && (
                    <td className="py-3.5 px-3 font-semibold text-[#0F172A]">
                      {row.childName}
                    </td>
                  )}
                  <td className="py-3.5 px-3 font-bold text-[#0F172A]">{row.groupName}</td>
                  <td className="py-3.5 px-3 text-[#475569]">{track.label}</td>
                  <td className="py-3.5 px-3 text-[#475569]">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {row.totalSessions ?? 0}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 font-semibold text-[#0D7A5F]">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {(row.counts?.PRESENT ?? 0) + (row.counts?.EXCUSED ?? 0)}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-[#475569]">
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
                      <span dir="ltr" className="inline-block tabular-nums">
                        {(row.totalSessions ?? 0) > 0
                          ? `${row.attendancePercentage}%`
                          : 'لا جلسات'}
                      </span>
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
