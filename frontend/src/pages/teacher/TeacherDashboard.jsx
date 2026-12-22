import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarCheck2, FileCheck2, Users, Video } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { teacherApi } from '../../api/teacherApi';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import {
  OnlineClassRoomModal,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { useToast } from '../../components/ui/ToastProvider';
import { GroupOverviewCard } from '../../components/teacher/GroupOverviewCard';
import { GradeSubmissionModal } from '../../components/teacher/GradeSubmissionModal';
import {
  DashboardScheduleColumn,
  DashboardSubmissionsCard,
} from '../../components/teacher/TeacherDashboardSections';
import { getUserDisplayName, resolveArabicApiError } from '../../utils/formatters';

export const TeacherDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const abortRef = useRef(null);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [totalSessionsCount, setTotalSessionsCount] = useState(0);
  const [assignments, setAssignments] = useState([]);
  const [submissionsByAssignment, setSubmissionsByAssignment] = useState({});
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [gradingTarget, setGradingTarget] = useState(null);

  const loadDashboard = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      teacherApi.listGroups({ limit: 30 }, { signal }),
      teacherApi.listSessions({ limit: 6 }, { signal }),
      teacherApi.listAssignments({ limit: 6 }, { signal }),
      teacherApi.listOnlineClasses({ upcoming: true, limit: 5 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات لوحة المعلم حالياً.'
        )
      );
      setLoading(false);
      return;
    }

    const [groupsRes, sessionsRes, assignRes, onlineRes] = results;

    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);
    if (sessionsRes.status === 'fulfilled') {
      setSessions(sessionsRes.value.items);
      setTotalSessionsCount(
        sessionsRes.value.pagination?.totalItems ?? sessionsRes.value.items.length
      );
    }

    const loadedAssignments = assignRes.status === 'fulfilled' ? assignRes.value.items : [];
    if (assignRes.status === 'fulfilled') setAssignments(loadedAssignments);
    if (onlineRes.status === 'fulfilled') setOnlineClasses(onlineRes.value.items);

    if (loadedAssignments.length > 0) {
      const subResults = await Promise.allSettled(
        loadedAssignments.slice(0, 4).map((a) =>
          teacherApi.listAssignmentSubmissions(a._id, { limit: 10 }, { signal })
        )
      );
      if (signal.aborted) return;

      const nextMap = {};
      loadedAssignments.slice(0, 4).forEach((a, idx) => {
        if (subResults[idx]?.status === 'fulfilled') {
          nextMap[a._id] = subResults[idx].value.items;
        }
      });
      setSubmissionsByAssignment(nextMap);
    } else {
      setSubmissionsByAssignment({});
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadDashboard]);

  const totalUniqueStudents = useMemo(() => {
    const ids = new Set();
    groups.forEach((g) => (g.studentIds || []).forEach((s) => ids.add(String(s?._id || s))));
    return ids.size;
  }, [groups]);

  const recentSubmissions = useMemo(() => {
    const rows = [];
    assignments.forEach((assign) => {
      (submissionsByAssignment[assign._id] || []).forEach((sub) =>
        rows.push({ ...sub, assignment: assign })
      );
    });
    return rows.sort(
      (a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime()
    );
  }, [assignments, submissionsByAssignment]);

  const ungradedCount = useMemo(
    () => recentSubmissions.filter((s) => s.score == null).length,
    [recentSubmissions]
  );

  const handleGraded = (updated) => {
    if (!gradingTarget) return;
    const assignId = gradingTarget.assignment._id;
    setSubmissionsByAssignment((prev) => ({
      ...prev,
      [assignId]: (prev[assignId] || []).map((item) =>
        item._id === gradingTarget.submission._id
          ? { ...item, score: updated.score, feedback: updated.feedback }
          : item
      ),
    }));
    toast.success('تم اعتماد درجة الطالب بنجاح.');
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="لوحة إدارة الحلقات والتسميع"
          subtitle="متابعة الحلقات المسندة والجلسات وتسليمات الطلاب من مساحة واحدة"
        />
        <ErrorState message={loadError} onRetry={loadDashboard} />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="لوحة إدارة الحلقات والتسميع"
        subtitle="متابعة الحلقات المسندة والجلسات وتسليمات الطلاب من مساحة واحدة"
        actions={
          <Link
            to="/teacher/rpi-studio"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
          >
            <BookOpen className="w-4 h-4" strokeWidth={1.65} />
            <span>تسجيل تسميع اليوم</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="حلقاتي المسندة"
          value={groups.length}
          subtitle={`${totalUniqueStudents} طالباً عبر الحلقات النشطة`}
          subtitleTone="emerald"
          icon={Users}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="الجلسات المسجلة"
          value={totalSessionsCount}
          subtitle="حضوري وعن بُعد"
          icon={CalendarCheck2}
          tone="slate"
        />
        <StatCard
          loading={loading}
          title="تسليمات بانتظار التصحيح"
          value={ungradedCount}
          subtitle={
            assignments.length > 0
              ? `ضمن ${assignments.length} واجبات مسندة`
              : 'لا توجد واجبات حالياً'
          }
          subtitleTone={ungradedCount > 0 ? 'amber' : 'emerald'}
          icon={FileCheck2}
          tone="amber"
        />
        <StatCard
          loading={loading}
          title="الحصص المباشرة القادمة"
          value={onlineClasses.length}
          subtitle="غرف رفق والروابط المجدولة"
          icon={Video}
          tone="emerald"
        />
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">حلقاتي المسندة</h2>
          <Link
            to="/teacher/groups"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
          >
            <span>عرض جميع الحلقات والطلاب</span>
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
          </Link>
        </div>

        {loading ? (
          <CardListSkeleton rows={2} />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={Users}
            title="لا توجد حلقات مسندة إليك حالياً"
            description="ستظهر حلقاتك القرآنية والعلمية هنا فور إسنادها من إدارة الفرع."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups.slice(0, 3).map((group) => (
              <GroupOverviewCard
                key={group._id}
                group={group}
                footerAction={
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/teacher/sessions?groupId=${group._id}`}
                      className="flex-1 text-center py-2 px-3 rounded-xl border border-hairline bg-canvas hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150"
                    >
                      كشف الحضور
                    </Link>
                    <Link
                      to={`/teacher/rpi-studio?groupId=${group._id}`}
                      className="flex-1 text-center py-2 px-3 rounded-xl border border-hairline bg-canvas hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150"
                    >
                      التسميع والخطط
                    </Link>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <DashboardSubmissionsCard
          loading={loading}
          submissions={recentSubmissions}
          onGradeSubmission={setGradingTarget}
        />
        <DashboardScheduleColumn
          loading={loading}
          onlineClasses={onlineClasses}
          sessions={sessions}
          onLaunchClass={launchOnlineClass}
        />
      </div>

      <GradeSubmissionModal
        open={Boolean(gradingTarget)}
        onClose={() => setGradingTarget(null)}
        submission={gradingTarget?.submission}
        assignment={gradingTarget?.assignment}
        onGraded={handleGraded}
      />

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={getUserDisplayName(user)}
      />
    </div>
  );
};

export default TeacherDashboard;
