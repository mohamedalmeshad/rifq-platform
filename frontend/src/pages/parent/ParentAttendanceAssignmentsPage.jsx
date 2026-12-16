import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, BookOpen, CalendarCheck2, CheckCircle2, Clock } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { CardListSkeleton, KpiRowSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  ASSIGNMENT_TYPE_LABELS,
  TRACK_TYPE_LABELS,
  formatArabicDateTime,
} from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

export const ParentAttendanceAssignmentsPage = () => {
  const { loadingChildren, visibleChildren, selectedChild } = useParentPortal();

  const [loading, setLoading] = useState(true);
  const [overallAttendance, setOverallAttendance] = useState({
    totalSessions: 0,
    counts: { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 },
    attendancePercentage: 0,
  });
  const [groupAttendanceRows, setGroupAttendanceRows] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [assignmentFilter, setAssignmentFilter] = useState('ALL');

  const loadData = useCallback(async () => {
    if (loadingChildren) return;
    if (!visibleChildren.length) {
      setOverallAttendance({
        totalSessions: 0,
        counts: { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 },
        attendancePercentage: 0,
      });
      setGroupAttendanceRows([]);
      setAssignments([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const [childSummaryResults, perGroupResults, assignRes] = await Promise.all([
      Promise.allSettled(
        visibleChildren.map((child) =>
          axiosClient.get(`/students/${child.studentId}/attendance-summary`)
        )
      ),
      Promise.all(
        visibleChildren.flatMap((child) =>
          (child.enrolledGroups || []).map(async (grp) => {
            try {
              const res = await axiosClient.get(
                `/students/${child.studentId}/attendance-summary?groupId=${grp._id}`
              );
              return {
                key: `${child.studentId}_${grp._id}`,
                childName: child.fullName,
                groupName: grp.name,
                trackType: grp.trackType,
                ...(res.data?.data || {}),
              };
            } catch {
              return null;
            }
          })
        )
      ),
      axiosClient.get('/assignments?limit=50').catch(() => ({ data: { data: [] } })),
    ]);

    const aggCounts = { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 };
    let totalSessions = 0;

    for (const res of childSummaryResults) {
      if (res.status === 'fulfilled' && res.value.data?.data) {
        const d = res.value.data.data;
        totalSessions += Number(d.totalSessions) || 0;
        aggCounts.PRESENT += Number(d.counts?.PRESENT) || 0;
        aggCounts.LATE += Number(d.counts?.LATE) || 0;
        aggCounts.EXCUSED += Number(d.counts?.EXCUSED) || 0;
        aggCounts.ABSENT += Number(d.counts?.ABSENT) || 0;
      }
    }

    const attendancePercentage =
      totalSessions > 0
        ? Number((((aggCounts.PRESENT + aggCounts.EXCUSED) / totalSessions) * 100).toFixed(1))
        : 0;

    setOverallAttendance({
      totalSessions,
      counts: aggCounts,
      attendancePercentage,
    });

    setGroupAttendanceRows(perGroupResults.filter(Boolean));

    const rawAssignments = Array.isArray(assignRes.data?.data) ? assignRes.data.data : [];
    const allowedChildIds = new Set(visibleChildren.map((c) => String(c.studentId)));
    const allowedGroupIds = new Set(
      visibleChildren.flatMap((c) => [
        ...(c.primaryGroupId ? [String(c.primaryGroupId)] : []),
        ...(c.enrolledGroups || []).map((g) => String(g._id)),
      ])
    );

    const scopedAssignments = rawAssignments.filter((a) => {
      const targetStudent = a.studentId?._id || a.studentId;
      const targetGroup = a.groupId?._id || a.groupId;
      if (targetStudent) {
        return allowedChildIds.has(String(targetStudent));
      }
      if (targetGroup) {
        return allowedGroupIds.has(String(targetGroup));
      }
      return false;
    });

    setAssignments(scopedAssignments);
    setLoading(false);
  }, [loadingChildren, visibleChildren]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const assignmentStats = useMemo(() => {
    const now = Date.now();
    const upcoming = assignments.filter((a) => new Date(a.dueDate).getTime() >= now);
    const pastDue = assignments.filter((a) => new Date(a.dueDate).getTime() < now);
    const recitingCount = assignments.filter((a) => a.assignmentType === 'RECITING').length;
    const nearestUpcoming = [...upcoming].sort(
      (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    )[0];

    return {
      total: assignments.length,
      upcomingCount: upcoming.length,
      pastDueCount: pastDue.length,
      recitingCount,
      nearestDueDate: nearestUpcoming?.dueDate || null,
    };
  }, [assignments]);

  const filteredAssignments = useMemo(() => {
    const now = Date.now();
    if (assignmentFilter === 'UPCOMING') {
      return assignments.filter((a) => new Date(a.dueDate).getTime() >= now);
    }
    if (assignmentFilter === 'PAST_DUE') {
      return assignments.filter((a) => new Date(a.dueDate).getTime() < now);
    }
    return assignments;
  }, [assignmentFilter, assignments]);

  const showChildName = visibleChildren.length > 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="الحضور والواجبات"
        subtitle={
          selectedChild
            ? `متابعة انتظام ${selectedChild.fullName} والواجبات المقررة في جميع الحلقات`
            : 'متابعة انتظام الحضور والواجبات المقررة لجميع الأبناء'
        }
      />

      <ChildSwitcherBar />

      {/* Top 4 KPI Cards matched to 171905.png */}
      {loading || loadingChildren ? (
        <KpiRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="نسبة الحضور"
            value={
              overallAttendance.totalSessions > 0
                ? `${overallAttendance.attendancePercentage}%`
                : '—'
            }
            ltrValue
            subtitle={`${
              overallAttendance.counts.PRESENT + overallAttendance.counts.EXCUSED
            } من ${overallAttendance.totalSessions} جلسة`}
            subtitleTone="emerald"
            icon={CheckCircle2}
            tone="emerald"
          />

          <StatCard
            title="الغياب دون عذر"
            value={overallAttendance.counts.ABSENT}
            subtitle={`من أصل ${overallAttendance.totalSessions} جلسة`}
            subtitleTone={overallAttendance.counts.ABSENT > 0 ? 'rose' : 'muted'}
            icon={AlertCircle}
            tone={overallAttendance.counts.ABSENT > 0 ? 'rose' : 'slate'}
          />

          <StatCard
            title="واجبات قادمة"
            value={assignmentStats.upcomingCount}
            subtitle={
              assignmentStats.nearestDueDate
                ? `أقرب موعد: ${formatArabicDateTime(assignmentStats.nearestDueDate)}`
                : 'لا توجد مواعيد قريبة حالياً'
            }
            subtitleTone={assignmentStats.upcomingCount > 0 ? 'amber' : 'muted'}
            icon={Clock}
            tone="amber"
          />

          <StatCard
            title="إجمالي الواجبات المقررة"
            value={assignmentStats.total}
            subtitle={`${assignmentStats.recitingCount} واجبات تسميع قرآني`}
            icon={BookOpen}
            tone="blue"
          />
        </div>
      )}

      {/* Main 2-Column Split matched to 171905.png */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column (7 cols): Attendance Summary & Per-Group Breakdown */}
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

          {/* 4 Inner Status Counters matched to 171905.png */}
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

          {/* Per-Group Real Attendance Breakdown Table */}
          {loading || loadingChildren ? (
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
                      TRACK_TYPE_LABELS[row.trackType] || TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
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

        {/* Left Column (5 cols): Assignments List matched to 171905.png */}
        <section className="lg:col-span-5 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <h2 className="text-base font-bold text-[#0F172A]">الواجبات</h2>

            <FilterPills
              size="sm"
              variant="soft"
              value={assignmentFilter}
              onChange={setAssignmentFilter}
              options={[
                { value: 'ALL', label: 'الكل', count: assignmentStats.total },
                { value: 'UPCOMING', label: 'القادمة', count: assignmentStats.upcomingCount },
                { value: 'PAST_DUE', label: 'منتهية الموعد', count: assignmentStats.pastDueCount },
              ]}
            />
          </div>

          {loading || loadingChildren ? (
            <CardListSkeleton rows={3} />
          ) : filteredAssignments.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="لا توجد واجبات ضمن هذا التصنيف"
              description="ستظهر الواجبات المقررة لحلقات الأبناء هنا."
            />
          ) : (
            <div className="space-y-3">
              {filteredAssignments.map((assign) => {
                const isUpcoming = new Date(assign.dueDate).getTime() >= Date.now();
                return (
                  <article
                    key={assign._id}
                    className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug">
                        {assign.title}
                      </h3>
                      <StatusBadge tone={isUpcoming ? 'amber' : 'slate'}>
                        {isUpcoming ? 'متاح للتسليم' : 'انتهى الموعد'}
                      </StatusBadge>
                    </div>

                    <p className="text-[11px] text-[#64748B]">
                      {ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || 'واجب'}
                      {assign.groupId?.name ? ` • ${assign.groupId.name}` : ''}
                      {assign.studentId?.fullName ? ` • ${assign.studentId.fullName}` : ''}
                      {assign.targetSurah
                        ? ` • ${getSurahArabicName(assign.targetSurah)}`
                        : ''}
                    </p>

                    <p className="text-[11px] font-medium text-[#475569]">
                      الاستحقاق: {formatArabicDateTime(assign.dueDate)} • الدرجة القصوى:{' '}
                      <span dir="ltr" className="inline-block tabular-nums font-bold">
                        {assign.maxScore ?? 10}
                      </span>
                    </p>

                    {assign.instructions && (
                      <p className="text-xs text-[#475569] pt-1 border-t border-[#E3EAE6] leading-relaxed">
                        {assign.instructions}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ParentAttendanceAssignmentsPage;
