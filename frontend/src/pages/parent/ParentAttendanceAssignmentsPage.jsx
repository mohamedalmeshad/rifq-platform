import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { parentApi } from '../../api/parentApi';
import { StatCard } from '../../components/common/StatCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { KpiRowSkeleton } from '../../components/ui/Skeleton';
import { ParentGroupAttendanceTable } from '../../components/parent/ParentGroupAttendanceTable';
import { ParentAssignmentsCard } from '../../components/parent/ParentAssignmentsCard';
import { formatArabicDateTime, resolveArabicApiError } from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

const EMPTY_ATTENDANCE = {
  totalSessions: 0,
  counts: { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 },
  attendancePercentage: 0,
};

export const ParentAttendanceAssignmentsPage = () => {
  const {
    loadingChildren,
    childrenError,
    visibleChildren,
    selectedChild,
    refreshChildren,
  } = useParentPortal();
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [overallAttendance, setOverallAttendance] = useState(EMPTY_ATTENDANCE);
  const [groupAttendanceRows, setGroupAttendanceRows] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const loadData = useCallback(async () => {
    abortRef.current?.abort();

    if (loadingChildren) return;
    if (!visibleChildren.length) {
      setOverallAttendance(EMPTY_ATTENDANCE);
      setGroupAttendanceRows([]);
      setAssignments([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const [childSummaryResults, perGroupResults, assignOutcome] = await Promise.all([
      Promise.allSettled(
        visibleChildren.map((child) =>
          parentApi.getChildAttendanceSummary(child.studentId, {}, { signal })
        )
      ),
      Promise.all(
        visibleChildren.flatMap((child) =>
          (child.enrolledGroups || []).map(async (grp) => {
            try {
              const summary = await parentApi.getChildAttendanceSummary(
                child.studentId,
                { groupId: grp._id },
                { signal }
              );
              return {
                key: `${child.studentId}_${grp._id}`,
                childName: child.fullName,
                groupName: grp.name,
                trackType: grp.trackType,
                ...(summary || {}),
              };
            } catch (err) {
              if (isRequestCanceled(err)) return null;
              return null;
            }
          })
        )
      ),
      parentApi
        .listAssignments({ limit: 50 }, { signal })
        .then((value) => ({ status: 'fulfilled', value }))
        .catch((reason) => ({ status: 'rejected', reason })),
    ]);

    if (signal.aborted) return;

    const allPrimaryOutcomes = [...childSummaryResults, assignOutcome];
    const nonCanceledFailures = allPrimaryOutcomes.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    const anyFulfilled = allPrimaryOutcomes.some((r) => r.status === 'fulfilled');

    if (!anyFulfilled && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات الحضور والواجبات حالياً.'
        )
      );
      setLoading(false);
      return;
    }

    const aggCounts = { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 };
    let totalSessions = 0;

    for (const res of childSummaryResults) {
      if (res.status === 'fulfilled' && res.value) {
        const d = res.value;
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

    const rawAssignments =
      assignOutcome.status === 'fulfilled' ? assignOutcome.value : [];
    const allowedChildIds = new Set(visibleChildren.map((c) => String(c.studentId)));
    const allowedGroupIds = new Set(
      visibleChildren.flatMap((c) => [
        ...(c.primaryGroupId ? [String(c.primaryGroupId)] : []),
        ...(c.enrolledGroups || []).map((g) => String(g._id)),
      ])
    );

    setAssignments(
      rawAssignments.filter((a) => {
        const targetStudent = a.studentId?._id || a.studentId;
        const targetGroup = a.groupId?._id || a.groupId;
        if (targetStudent) return allowedChildIds.has(String(targetStudent));
        if (targetGroup) return allowedGroupIds.has(String(targetGroup));
        return false;
      })
    );

    setLoading(false);
  }, [loadingChildren, visibleChildren]);

  useEffect(() => {
    loadData();
    return () => {
      abortRef.current?.abort();
    };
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

  const blockingError = childrenError || loadError;
  const subtitleText = selectedChild
    ? `متابعة انتظام ${selectedChild.fullName} والواجبات المقررة في جميع الحلقات`
    : 'متابعة انتظام الحضور والواجبات المقررة لجميع الأبناء';

  if (blockingError && !loading && !loadingChildren) {
    return (
      <div className="space-y-6">
        <PageHeader title="الحضور والواجبات" subtitle={subtitleText} />
        <ErrorState
          message={blockingError}
          onRetry={() => {
            if (childrenError) refreshChildren();
            loadData();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="الحضور والواجبات" subtitle={subtitleText} />

      <ChildSwitcherBar />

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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <ParentGroupAttendanceTable
          loading={loading || loadingChildren}
          overallAttendance={overallAttendance}
          groupAttendanceRows={groupAttendanceRows}
          showChildName={visibleChildren.length > 1}
        />

        <ParentAssignmentsCard
          loading={loading || loadingChildren}
          assignments={assignments}
          stats={assignmentStats}
        />
      </div>
    </div>
  );
};

export default ParentAttendanceAssignmentsPage;
