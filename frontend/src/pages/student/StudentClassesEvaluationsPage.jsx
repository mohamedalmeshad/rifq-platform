import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isRequestCanceled } from '../../api/axiosClient';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  OnlineClassRoomModal,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { StudentClassesTabView } from '../../components/student/StudentClassesTabView';
import { StudentEvaluationsRecordsTabView } from '../../components/student/StudentEvaluationsRecordsTabView';
import { getUserDisplayName, resolveArabicApiError } from '../../utils/formatters';

export const StudentClassesEvaluationsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const studentId = user?.profileId;
  const userDisplayName = getUserDisplayName(user);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();
  const abortRef = useRef(null);

  const activeTab = searchParams.get('tab') === 'records' ? 'RECORDS' : 'CLASSES';

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [quranProgress, setQuranProgress] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState(null);

  const loadAll = useCallback(async () => {
    abortRef.current?.abort();

    if (!studentId) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      studentApi.listOnlineClasses({ limit: 30 }, { signal }),
      studentApi.listGroups({ limit: 20 }, { signal }),
      studentApi.listSessions({ limit: 30 }, { signal }),
      studentApi.getAttendanceSummary(studentId, {}, { signal }),
      studentApi.listEvaluations(studentId, { limit: 20 }, { signal }),
      studentApi.listQuranProgress(studentId, { limit: 50 }, { signal }),
      studentApi.listRevisionPlans(studentId, { status: 'ACTIVE' }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    const anyFulfilled = results.some((r) => r.status === 'fulfilled');

    if (!anyFulfilled && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات الحصص والتقييمات حالياً.'
        )
      );
      setLoading(false);
      return;
    }

    const [onlineRes, groupsRes, sessionsRes, attRes, evalRes, progRes, plansRes] =
      results;

    if (onlineRes.status === 'fulfilled') setOnlineClasses(onlineRes.value);
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value);
    if (sessionsRes.status === 'fulfilled') setSessions(sessionsRes.value);
    if (attRes.status === 'fulfilled') setAttendance(attRes.value);
    if (evalRes.status === 'fulfilled') setEvaluations(evalRes.value);
    if (progRes.status === 'fulfilled') setQuranProgress(progRes.value);
    if (plansRes.status === 'fulfilled') {
      setActivePlan(plansRes.value.find((p) => p.status === 'ACTIVE') || null);
    }

    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadAll();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadAll]);

  const featuredClass = useMemo(() => {
    if (selectedClassId) {
      const match = onlineClasses.find((c) => String(c._id) === String(selectedClassId));
      if (match) return match;
    }
    const now = Date.now();
    const upcoming = onlineClasses
      .filter((c) => new Date(c.scheduledAt).getTime() >= now)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    const past = onlineClasses
      .filter((c) => new Date(c.scheduledAt).getTime() < now)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
    return upcoming[0] || past[0] || null;
  }, [onlineClasses, selectedClassId]);

  const topRevisionHint = useMemo(() => {
    const items = activePlan?.items || [];
    if (!items.length) return null;
    const sorted = [...items].sort(
      (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
    );
    return sorted.find((i) => !i.isCompleted) || sorted[0];
  }, [activePlan]);

  const handleSwitchTab = (tabValue) => {
    const next = new URLSearchParams(searchParams);
    if (tabValue === 'RECORDS') {
      next.set('tab', 'records');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const tabSwitcher = (
    <FilterPills
      value={activeTab}
      onChange={handleSwitchTab}
      options={[
        { value: 'CLASSES', label: 'الحصص المباشرة والحلقات' },
        { value: 'RECORDS', label: 'التقييمات والسجل القرآني' },
      ]}
    />
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة الطالب / الحصص والتقييمات"
          title="الحصص المباشرة والتقييمات"
          subtitle="تفاصيل حلقاتك وروابط اللقاءات المباشرة، مع سجل الحضور والتقييمات المعتمدة"
          actions={tabSwitcher}
        />
        <ErrorState message={loadError} onRetry={loadAll} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة الطالب / الحصص والتقييمات"
        title="الحصص المباشرة والتقييمات"
        subtitle="تفاصيل حلقاتك وروابط اللقاءات المباشرة، مع سجل الحضور والتقييمات المعتمدة"
        actions={tabSwitcher}
      />

      {activeTab === 'CLASSES' ? (
        <StudentClassesTabView
          loading={loading}
          featuredClass={featuredClass}
          onlineClasses={onlineClasses}
          groups={groups}
          sessions={sessions}
          topRevisionHint={topRevisionHint}
          onSelectClass={setSelectedClassId}
          onLaunchClass={launchOnlineClass}
        />
      ) : (
        <StudentEvaluationsRecordsTabView
          loading={loading}
          attendance={attendance}
          evaluations={evaluations}
          quranProgress={quranProgress}
        />
      )}

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={userDisplayName}
      />
    </div>
  );
};

export default StudentClassesEvaluationsPage;
