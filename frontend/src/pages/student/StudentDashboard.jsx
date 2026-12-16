import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, BookOpen, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  OnlineClassRoomModal,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { useToast } from '../../components/ui/ToastProvider';
import { StudentQuickRevisionCard } from '../../components/student/StudentQuickRevisionCard';
import {
  StudentRequiredAssignmentsCard,
  StudentUpcomingClassesCard,
} from '../../components/student/StudentDashboardActionCards';
import { StudentDailyFocusWardCard } from '../../components/student/StudentDailyFocusWardCard';
import { StudentSurahMasteryCard } from '../../components/student/StudentSurahMasteryCard';
import { StudentRecentRecordsTable } from '../../components/student/StudentRecentRecordsTable';
import { countAyahsInRange, getSurahArabicName } from '../../utils/quranSurahs';
import {
  EVALUATION_TYPE_LABELS,
  QURAN_PROGRESS_TYPE_LABELS,
  QURAN_SOURCE_LABELS,
  VERIFICATION_STATUS_META,
  getUserDisplayName,
  resolveArabicApiError,
} from '../../utils/formatters';
import { getStudentSessionSubmissions } from '../../utils/sessionSubmissionsStore';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const toast = useToast();
  const studentId = user?.profileId;
  const userDisplayName = getUserDisplayName(user);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attendance, setAttendance] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [progressRecords, setProgressRecords] = useState([]);
  const [weaknessAnalytics, setWeaknessAnalytics] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [togglingItemId, setTogglingItemId] = useState(null);

  const sessionSubmissions = useMemo(
    () => getStudentSessionSubmissions(studentId),
    [studentId]
  );

  const loadDashboard = useCallback(async () => {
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
      studentApi.getAttendanceSummary(studentId, {}, { signal }),
      studentApi.listRevisionPlans(studentId, { status: 'ACTIVE' }, { signal }),
      studentApi.listQuranProgress(studentId, { limit: 15 }, { signal }),
      studentApi.getWeaknessAnalytics(studentId, { signal }),
      studentApi.listEvaluations(studentId, { limit: 5 }, { signal }),
      studentApi.listOnlineClasses({ upcoming: true, limit: 4 }, { signal }),
      studentApi.listAssignments({ limit: 8 }, { signal }),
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
          'تعذّر تحميل بيانات لوحة الطالب الرئيسية.'
        )
      );
      setLoading(false);
      return;
    }

    const [attRes, plansRes, progRes, weakRes, evalRes, onlineRes, assignRes] = results;

    if (attRes.status === 'fulfilled') setAttendance(attRes.value);
    if (plansRes.status === 'fulfilled') {
      setActivePlan(plansRes.value.find((p) => p.status === 'ACTIVE') || null);
    }
    if (progRes.status === 'fulfilled') setProgressRecords(progRes.value);
    if (weakRes.status === 'fulfilled') setWeaknessAnalytics(weakRes.value);
    if (evalRes.status === 'fulfilled') setEvaluations(evalRes.value);
    if (onlineRes.status === 'fulfilled') setOnlineClasses(onlineRes.value);
    if (assignRes.status === 'fulfilled') setAssignments(assignRes.value);

    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadDashboard();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadDashboard]);

  const handleTogglePlanItem = async (itemId) => {
    if (!activePlan || activePlan.status !== 'ACTIVE' || togglingItemId) return;
    setTogglingItemId(itemId);
    try {
      const updated = await studentApi.toggleRevisionPlanItem(activePlan._id, itemId);
      if (updated) {
        setActivePlan(updated);
        toast.success('تم تحديث حالة المقطع في خطة المراجعة.');
      }
    } catch (err) {
      toast.error(resolveArabicApiError(err));
    } finally {
      setTogglingItemId(null);
    }
  };

  const revisionStats = useMemo(() => {
    const items = activePlan?.items || [];
    const total = items.length;
    const completed = items.filter((item) => item.isCompleted).length;
    const remaining = Math.max(0, total - completed);
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const sortedItems = [...items].sort(
      (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
    );
    const nextFocusItem =
      sortedItems.find((item) => !item.isCompleted) || sortedItems[0] || null;
    return { total, completed, remaining, percent, sortedItems, nextFocusItem };
  }, [activePlan]);

  const avgQuranScore = useMemo(() => {
    const surahs = weaknessAnalytics?.surahs || [];
    if (surahs.length > 0) {
      const sum = surahs.reduce((acc, s) => acc + (Number(s.averageScore) || 0), 0);
      return (sum / surahs.length).toFixed(1);
    }
    const verified = progressRecords.filter((r) => r.verificationStatus === 'VERIFIED');
    if (verified.length > 0) {
      const sum = verified.reduce((acc, r) => acc + (Number(r.score) || 0), 0);
      return (sum / verified.length).toFixed(1);
    }
    return null;
  }, [progressRecords, weaknessAnalytics]);

  const trackedProgressSummary = useMemo(() => {
    const surahCount =
      weaknessAnalytics?.totalSurahsTracked ??
      new Set(progressRecords.map((r) => Number(r.surah)).filter(Boolean)).size;
    const distinctRanges = new Map();
    for (const rec of progressRecords) {
      const key = `${rec.surah}:${rec.startAyah}-${rec.endAyah}`;
      if (!distinctRanges.has(key)) {
        distinctRanges.set(key, countAyahsInRange(rec.startAyah, rec.endAyah));
      }
    }
    const totalAyahs = [...distinctRanges.values()].reduce((acc, n) => acc + n, 0);
    return { surahCount, totalAyahs };
  }, [progressRecords, weaknessAnalytics]);

  const pendingAssignments = useMemo(() => {
    const now = Date.now();
    return assignments.filter((a) => {
      const isSubmittedInSession = Boolean(sessionSubmissions[String(a._id)]);
      return !isSubmittedInSession && new Date(a.dueDate).getTime() >= now;
    });
  }, [assignments, sessionSubmissions]);

  const focusSurahNote = useMemo(() => {
    const targetSurah = revisionStats.nextFocusItem?.surah;
    if (!targetSurah) return null;
    return (
      progressRecords.find(
        (rec) => Number(rec.surah) === Number(targetSurah) && rec.notes?.trim()
      ) || null
    );
  }, [progressRecords, revisionStats.nextFocusItem]);

  const combinedRecentRecords = useMemo(() => {
    const quranRows = progressRecords.map((rec) => {
      const verifyMeta =
        VERIFICATION_STATUS_META[rec.verificationStatus] ||
        VERIFICATION_STATUS_META.VERIFIED;
      return {
        id: `qp_${rec._id}`,
        date: rec.createdAt,
        title: `${getSurahArabicName(rec.surah, rec.arabicName)} (${rec.startAyah}–${rec.endAyah}) — ${
          QURAN_PROGRESS_TYPE_LABELS[rec.type] || 'تسميع'
        }`,
        score: rec.score,
        sourceLabel: QURAN_SOURCE_LABELS[rec.source] || 'تقييم المعلم',
        statusLabel: verifyMeta.label,
        statusTone: verifyMeta.tone,
      };
    });

    const evalRows = evaluations.map((ev) => ({
      id: `ev_${ev._id}`,
      date: ev.createdAt,
      title: `${EVALUATION_TYPE_LABELS[ev.type] || 'تقييم'} — ${ev.groupId?.name || 'الحلقة'}`,
      score: ev.overallScore,
      sourceLabel: 'بطاقة تقييم المعلم',
      statusLabel: 'صادر',
      statusTone: 'blue',
    }));

    return [...quranRows, ...evalRows]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
  }, [evaluations, progressRecords]);

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="الرئيسية والتحضير اليومي"
          subtitle="خطوات صغيرة، وأثر يبقى. واصل رحلتك مع القرآن الكريم"
        />
        <ErrorState message={loadError} onRetry={loadDashboard} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="الرئيسية والتحضير اليومي"
        subtitle="خطوات صغيرة، وأثر يبقى. واصل رحلتك مع القرآن الكريم"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="نسبة الحضور العامة"
          value={
            attendance?.attendancePercentage != null
              ? `${attendance.attendancePercentage}%`
              : '—'
          }
          ltrValue
          subtitle={
            attendance?.totalSessions
              ? `عبر ${attendance.totalSessions} جلسة مسجلة`
              : 'لا توجد جلسات مرصودة بعد'
          }
          subtitleTone="emerald"
          icon={CheckCircle2}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="متوسط الحفظ والتجويد"
          value={avgQuranScore != null ? `${avgQuranScore} / 10` : '—'}
          ltrValue
          subtitle={
            progressRecords.length > 0
              ? `من واقع ${progressRecords.length} سجلات تلاوة`
              : 'بانتظار أول تسميع معتمد'
          }
          icon={BarChart3}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="إنجاز خطة المراجعة"
          value={activePlan ? `${revisionStats.percent}%` : '—'}
          ltrValue
          subtitle={
            activePlan
              ? `${revisionStats.completed} من ${revisionStats.total} مقاطع مكتملة`
              : 'لا توجد خطة مراجعة نشطة حالياً'
          }
          progressPercent={activePlan ? revisionStats.percent : null}
          icon={ClipboardCheck}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="السور المتابعة في السجل"
          value={`${trackedProgressSummary.surahCount} سور`}
          subtitle={
            trackedProgressSummary.totalAyahs > 0
              ? `${trackedProgressSummary.totalAyahs} آية مسجلة في المتابعة`
              : 'يُحدّث تلقائياً بعد كل تسميع'
          }
          icon={BookOpen}
          tone="amber"
        />
      </div>

      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">التحضير والاستعداد اليومي</h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <StudentQuickRevisionCard
              loading={loading}
              activePlan={activePlan}
              revisionStats={revisionStats}
              togglingItemId={togglingItemId}
              onToggleItem={handleTogglePlanItem}
            />

            <StudentUpcomingClassesCard
              loading={loading}
              onlineClasses={onlineClasses}
              onLaunchClass={launchOnlineClass}
            />

            <StudentRequiredAssignmentsCard
              loading={loading}
              assignments={assignments}
              pendingAssignments={pendingAssignments}
              sessionSubmissions={sessionSubmissions}
            />
          </div>

          <div className="lg:col-span-7 space-y-5">
            <StudentDailyFocusWardCard
              loading={loading}
              activePlan={activePlan}
              nextFocusItem={revisionStats.nextFocusItem}
              focusSurahNote={focusSurahNote}
              togglingItemId={togglingItemId}
              onToggleItem={handleTogglePlanItem}
            />

            <StudentSurahMasteryCard
              loading={loading}
              weaknessAnalytics={weaknessAnalytics}
            />
          </div>
        </div>
      </div>

      <StudentRecentRecordsTable loading={loading} rows={combinedRecentRecords} />

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={userDisplayName}
      />
    </div>
  );
};

export default StudentDashboard;
