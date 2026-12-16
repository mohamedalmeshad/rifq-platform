import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Mic,
  Video,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { ProgressBar } from '../../components/ui/ProgressBar';
import {
  OnlineClassRoomModal,
  getDeliveryModeLabel,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { useToast } from '../../components/ui/ToastProvider';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
} from '../../utils/quranSurahs';
import {
  ASSIGNMENT_TYPE_LABELS,
  EVALUATION_TYPE_LABELS,
  QURAN_PROGRESS_TYPE_LABELS,
  QURAN_SOURCE_LABELS,
  VERIFICATION_STATUS_META,
  formatArabicDate,
  formatArabicDateTime,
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

  const [loading, setLoading] = useState(true);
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
    if (!studentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const [attRes, plansRes, progRes, weakRes, evalRes, onlineRes, assignRes] =
      await Promise.allSettled([
        axiosClient.get(`/students/${studentId}/attendance-summary`),
        axiosClient.get(`/students/${studentId}/revision-plans?status=ACTIVE`),
        axiosClient.get(`/students/${studentId}/quran-progress?limit=15`),
        axiosClient.get(`/students/${studentId}/weakness-analytics`),
        axiosClient.get(`/students/${studentId}/evaluations?limit=5`),
        axiosClient.get('/online-classes?upcoming=true&limit=4'),
        axiosClient.get('/assignments?limit=8'),
      ]);

    if (attRes.status === 'fulfilled') {
      setAttendance(attRes.value.data?.data || null);
    }

    if (plansRes.status === 'fulfilled') {
      const plans = Array.isArray(plansRes.value.data?.data) ? plansRes.value.data.data : [];
      const currentActive = plans.find((p) => p.status === 'ACTIVE') || null;
      setActivePlan(currentActive);
    }

    if (progRes.status === 'fulfilled') {
      setProgressRecords(
        Array.isArray(progRes.value.data?.data) ? progRes.value.data.data : []
      );
    }

    if (weakRes.status === 'fulfilled') {
      setWeaknessAnalytics(weakRes.value.data?.data || null);
    }

    if (evalRes.status === 'fulfilled') {
      setEvaluations(Array.isArray(evalRes.value.data?.data) ? evalRes.value.data.data : []);
    }

    if (onlineRes.status === 'fulfilled') {
      setOnlineClasses(
        Array.isArray(onlineRes.value.data?.data) ? onlineRes.value.data.data : []
      );
    }

    if (assignRes.status === 'fulfilled') {
      setAssignments(
        Array.isArray(assignRes.value.data?.data) ? assignRes.value.data.data : []
      );
    }

    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleTogglePlanItem = async (itemId) => {
    if (!activePlan || activePlan.status !== 'ACTIVE' || togglingItemId) return;
    setTogglingItemId(itemId);
    try {
      const res = await axiosClient.patch(
        `/revision-plans/${activePlan._id}/items/${itemId}/toggle`
      );
      if (res.data?.data) {
        setActivePlan(res.data.data);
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
    const nextFocusItem = sortedItems.find((item) => !item.isCompleted) || sortedItems[0] || null;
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
    const match = progressRecords.find(
      (rec) => Number(rec.surah) === Number(targetSurah) && rec.notes?.trim()
    );
    return match || null;
  }, [progressRecords, revisionStats.nextFocusItem]);

  const combinedRecentRecords = useMemo(() => {
    const quranRows = progressRecords.map((rec) => {
      const verifyMeta =
        VERIFICATION_STATUS_META[rec.verificationStatus] || VERIFICATION_STATUS_META.VERIFIED;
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

  return (
    <div className="space-y-6">
      <PageHeader
        title="الرئيسية والتحضير اليومي"
        subtitle="خطوات صغيرة، وأثر يبقى. واصل رحلتك مع القرآن الكريم"
      />

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="نسبة الحضور العامة"
          value={
            attendance?.attendancePercentage != null ? `${attendance.attendancePercentage}%` : '—'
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

      {/* Main 2-Column Daily Preparation Grid */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#0F172A]">التحضير والاستعداد اليومي</h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right Column (RTL Start): Active Plan Quick List + Today's Classes + Assignments */}
          <div className="lg:col-span-5 space-y-5">
            {/* Active Revision Plan Quick Card */}
            <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h3 className="text-sm font-bold text-[#0F172A]">خطة المراجعة النشطة</h3>
                {activePlan && (
                  <StatusBadge tone={revisionStats.remaining === 0 ? 'emerald' : 'amber'}>
                    {revisionStats.remaining === 0
                      ? 'اكتملت الخطة'
                      : `بقي ${revisionStats.remaining} من ${revisionStats.total}`}
                  </StatusBadge>
                )}
              </div>

              {loading ? (
                <div className="space-y-2.5 animate-pulse">
                  <div className="h-14 rounded-xl bg-[#F3F6F5]" />
                  <div className="h-14 rounded-xl bg-[#F3F6F5]" />
                </div>
              ) : !activePlan || revisionStats.sortedItems.length === 0 ? (
                <EmptyState
                  icon={ClipboardCheck}
                  title="لا توجد خطة مراجعة نشطة"
                  description="ستظهر مقاطع المراجعة هنا فور تفعيلها من معلم الحلقة."
                />
              ) : (
                <div className="divide-y divide-[#EBF0EE]">
                  {revisionStats.sortedItems.slice(0, 3).map((item) => {
                    const priority = getRpiPriorityMeta(item.priorityIndex);
                    const isToggling = togglingItemId === item._id;
                    const canToggle = activePlan.status === 'ACTIVE';

                    return (
                      <div
                        key={item._id}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p
                            className={`font-quran text-base font-bold ${
                              item.isCompleted ? 'line-through text-[#64748B]' : 'text-[#0F172A]'
                            }`}
                          >
                            {getSurahArabicName(item.surah)} (الآيات{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              {item.startAyah}–{item.endAyah}
                            </span>
                            )
                          </p>
                          <div className="mt-1">
                            <StatusBadge tone={item.isCompleted ? 'emerald' : priority.tone}>
                              {item.isCompleted ? 'تمت المراجعة' : priority.label}
                            </StatusBadge>
                          </div>
                        </div>

                        {canToggle && (
                          <button
                            type="button"
                            onClick={() => handleTogglePlanItem(item._id)}
                            disabled={isToggling}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors shrink-0 ${
                              item.isCompleted
                                ? 'bg-[#EAF7F2] text-[#0D7A5F] border-[#CBEAD9]'
                                : 'bg-white text-[#0D7A5F] border-[#E3EAE6] hover:bg-[#EAF7F2]'
                            }`}
                          >
                            {isToggling ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                            ) : item.isCompleted ? (
                              <>
                                <Check className="w-3.5 h-3.5" strokeWidth={1.65} />
                                <span>مكتمل</span>
                              </>
                            ) : (
                              <span>إتمام المقطع</span>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-[#EBF0EE] flex justify-end">
                <Link
                  to="/student/revision-plan"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
                >
                  <span>فتح خطة المراجعة الكاملة</span>
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
                </Link>
              </div>
            </section>

            {/* Upcoming Online Classes Card */}
            <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h3 className="text-sm font-bold text-[#0F172A]">الحصص المباشرة القادمة</h3>
                <span className="text-xs text-[#64748B]">
                  {onlineClasses.length > 0 ? `${onlineClasses.length} مجدولة` : 'لا توجد حصص قريبة'}
                </span>
              </div>

              {loading ? (
                <div className="h-20 rounded-xl bg-[#F3F6F5] animate-pulse" />
              ) : onlineClasses.length === 0 ? (
                <EmptyState
                  icon={Video}
                  title="لا توجد حصص مرئية مجدولة حالياً"
                  description="يمكنك متابعة جدول حلقاتك وسجل الجلسات من صفحة الحصص المباشرة."
                />
              ) : (
                <div className="space-y-3">
                  {onlineClasses.slice(0, 2).map((cls) => (
                    <div
                      key={cls._id}
                      className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A] truncate">{cls.title}</p>
                        <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                          {cls.groupId?.name || 'حلقة قرآنية'} •{' '}
                          {getDeliveryModeLabel({ meetingUrl: cls.meetingUrl })}
                        </p>
                        <p className="text-[11px] font-medium text-[#0D7A5F] mt-1">
                          {formatArabicDateTime(cls.scheduledAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => launchOnlineClass(cls)}
                        className="px-3.5 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold shrink-0 transition-colors"
                      >
                        انضمام
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3.5 pt-3 border-t border-[#EBF0EE] flex justify-end">
                <Link
                  to="/student/classes-evaluations"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
                >
                  <span>تفاصيل الحلقات والحصص</span>
                  <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
                </Link>
              </div>
            </section>

            {/* Required Assignments Card */}
            <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <h3 className="text-sm font-bold text-[#0F172A]">الواجبات المطلوبة</h3>
                <StatusBadge tone={pendingAssignments.length > 0 ? 'amber' : 'slate'}>
                  {pendingAssignments.length > 0
                    ? `${pendingAssignments.length} متاحة للتسليم`
                    : 'لا توجد واجبات معلّقة'}
                </StatusBadge>
              </div>

              {loading ? (
                <div className="h-24 rounded-xl bg-[#F3F6F5] animate-pulse" />
              ) : assignments.length === 0 ? (
                <EmptyState
                  icon={BookOpen}
                  title="لا توجد واجبات مقررة حالياً"
                  description="ستظهر الواجبات الموجهة لحلقتك أو حسابك هنا."
                />
              ) : (
                <div className="space-y-3">
                  {(pendingAssignments.length > 0 ? pendingAssignments : assignments)
                    .slice(0, 2)
                    .map((assign) => {
                      const isReciting =
                        assign.assignmentType === 'RECITING' || assign.isLiveRecordingOnly;
                      const isSubmitted = Boolean(sessionSubmissions[String(assign._id)]);

                      return (
                        <div
                          key={assign._id}
                          className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#0F172A] leading-snug">
                              {assign.title}
                            </p>
                            <StatusBadge tone={isSubmitted ? 'emerald' : 'slate'}>
                              {isSubmitted
                                ? 'تم التسليم'
                                : ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || 'واجب'}
                            </StatusBadge>
                          </div>

                          {isReciting && (
                            <div>
                              <span className="inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#FFF8EB] text-[#B45309] border border-[#F5DEC0]">
                                تسليم صوتي مباشر داخل المنصة
                              </span>
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="text-[11px] font-medium text-[#B45309]">
                              الموعد النهائي: {formatArabicDateTime(assign.dueDate)}
                            </span>

                            <Link
                              to={
                                isSubmitted
                                  ? '/student/assignments'
                                  : `/student/assignments?submit=${assign._id}`
                              }
                              className="px-3 py-1.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#EAF7F2] hover:text-[#0D7A5F] hover:border-[#CBEAD9] text-xs font-semibold text-[#0F172A] transition-colors"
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
          </div>

          {/* Left Column (RTL End): Focused Daily Ward & Real Per-Surah Mastery Analytics */}
          <div className="lg:col-span-7 space-y-5">
            {/* Focused Ward Preparation Card */}
            <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EBF0EE]">
                <div>
                  <p className="text-xs font-semibold text-[#0D7A5F]">ورد التركيز المقترح اليوم</p>
                  <h3 className="font-quran text-2xl font-bold text-[#0F172A] mt-1">
                    {revisionStats.nextFocusItem
                      ? `${getSurahArabicName(revisionStats.nextFocusItem.surah)} — الآيات (${revisionStats.nextFocusItem.startAyah} إلى ${revisionStats.nextFocusItem.endAyah})`
                      : 'استعراض مستوى الإتقان والمراجعة'}
                  </h3>
                </div>

                {revisionStats.nextFocusItem && (
                  <StatusBadge
                    tone={
                      revisionStats.nextFocusItem.isCompleted
                        ? 'emerald'
                        : getRpiPriorityMeta(revisionStats.nextFocusItem.priorityIndex).tone
                    }
                  >
                    {revisionStats.nextFocusItem.isCompleted
                      ? 'تمت مراجعة الورد'
                      : getRpiPriorityMeta(revisionStats.nextFocusItem.priorityIndex).label}
                  </StatusBadge>
                )}
              </div>

              {loading ? (
                <div className="py-8 space-y-3 animate-pulse">
                  <div className="h-16 rounded-xl bg-[#F3F6F5]" />
                  <div className="h-12 rounded-xl bg-[#F3F6F5]" />
                </div>
              ) : revisionStats.nextFocusItem ? (
                <div className="pt-4 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#64748B]">نطاق المراجعة</p>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        الآيات{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {revisionStats.nextFocusItem.startAyah} –{' '}
                          {revisionStats.nextFocusItem.endAyah}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#64748B]">عدد الآيات</p>
                      <p className="text-sm font-bold text-[#0F172A] mt-1">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {countAyahsInRange(
                            revisionStats.nextFocusItem.startAyah,
                            revisionStats.nextFocusItem.endAyah
                          )}
                        </span>{' '}
                        آية
                      </p>
                    </div>

                    <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
                      <p className="text-[11px] text-[#64748B]">حالة المقطع</p>
                      <p className="text-sm font-bold text-[#0D7A5F] mt-1">
                        {revisionStats.nextFocusItem.isCompleted ? 'مكتمل' : 'جاهز للمراجعة'}
                      </p>
                    </div>
                  </div>

                  {focusSurahNote && (
                    <div className="rounded-xl border border-[#F5DEC0] bg-[#FFF8EB] p-4">
                      <p className="text-xs font-bold text-[#B45309]">
                        آخر ملاحظة مسجلة من المعلم على هذه السورة
                      </p>
                      <p className="text-xs text-[#78350F] mt-1 leading-relaxed">
                        {focusSurahNote.notes}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    {activePlan?.status === 'ACTIVE' && (
                      <button
                        type="button"
                        onClick={() => handleTogglePlanItem(revisionStats.nextFocusItem._id)}
                        disabled={togglingItemId === revisionStats.nextFocusItem._id}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors disabled:opacity-60"
                      >
                        {togglingItemId === revisionStats.nextFocusItem._id ? (
                          <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
                        ) : (
                          <Check className="w-4 h-4" strokeWidth={1.65} />
                        )}
                        <span>
                          {revisionStats.nextFocusItem.isCompleted
                            ? 'إلغاء تحديد المقطع كمكتمل'
                            : 'تحديد المقطع كمكتمل بعد المراجعة'}
                        </span>
                      </button>
                    )}

                    <Link
                      to="/student/ai-studio"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#0F172A] transition-colors"
                    >
                      <Mic className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
                      <span>استوديو التسميع الذكي</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="pt-4">
                  <EmptyState
                    icon={BookOpen}
                    title="لا يوجد ورد مراجعة محدد حالياً"
                    description="فور اعتماد معلم الحلقة لخطة مراجعتك، سيظهر هنا المقطع الأعلى أولوية للبدء به."
                  />
                </div>
              )}
            </section>

            {/* Real Per-Surah Mastery & Weakness Analytics */}
            <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-[#0F172A]">مستوى إتقان السور في سجلك</h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    مرتبة وفق السور الأكثر احتياجاً للتثبيت والمراجعة بناءً على تقييمات المعلم
                  </p>
                </div>
                {weaknessAnalytics?.totalSurahsTracked > 0 && (
                  <StatusBadge tone="slate">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {weaknessAnalytics.totalSurahsTracked}
                    </span>{' '}
                    سور
                  </StatusBadge>
                )}
              </div>

              {loading ? (
                <div className="space-y-3 animate-pulse">
                  <div className="h-16 rounded-xl bg-[#F3F6F5]" />
                  <div className="h-16 rounded-xl bg-[#F3F6F5]" />
                </div>
              ) : !weaknessAnalytics?.surahs?.length ? (
                <EmptyState
                  icon={BarChart3}
                  title="لم تُسجّل جلسات تسميع بعد"
                  description="ستظهر مؤشرات إتقان السور وتوصيات المراجعة فور تسجيل تقييماتك المعتمدة."
                />
              ) : (
                <div className="space-y-3">
                  {weaknessAnalytics.surahs.slice(0, 4).map((item) => {
                    const scoreNum = Number(item.averageScore) || 0;
                    const tone = scoreNum < 7 ? 'rose' : scoreNum < 8.5 ? 'amber' : 'emerald';
                    const daysAgo = Math.round(Number(item.daysSinceLastReview) || 0);

                    return (
                      <div
                        key={item.surah}
                        className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5">
                            <span className="font-quran text-base font-bold text-[#0F172A]">
                              {getSurahArabicName(item.surah, item.arabicName)}
                            </span>
                            <StatusBadge tone={tone}>
                              {scoreNum < 7
                                ? 'تحتاج تثبيتاً'
                                : scoreNum < 8.5
                                ? 'مراجعة قريبة'
                                : 'إتقان مستقر'}
                            </StatusBadge>
                          </div>

                          <div className="flex items-center gap-3 text-xs text-[#64748B]">
                            <span>
                              الحفظ:{' '}
                              <strong className="text-[#0F172A]">
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {item.averageScore} / 10
                                </span>
                              </strong>
                            </span>
                            <span>
                              التجويد:{' '}
                              <strong className="text-[#0F172A]">
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {item.averageTajweedScore} / 10
                                </span>
                              </strong>
                            </span>
                            <span>
                              الأخطاء:{' '}
                              <strong className="text-[#0F172A]">
                                <span dir="ltr" className="inline-block tabular-nums">
                                  {item.totalMistakes}
                                </span>
                              </strong>
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <ProgressBar
                            value={scoreNum}
                            max={10}
                            tone={tone}
                            size="sm"
                            className="flex-1"
                          />
                          <span className="text-[11px] text-[#64748B] shrink-0">
                            {daysAgo === 0 ? 'روجعت اليوم' : `آخر مراجعة منذ ${daysAgo} يوم`}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Table: Recent Recitations & Evaluations */}
      <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-[#0F172A]">أحدث سجلات التسميع والتقييم</h2>
          <Link
            to="/student/classes-evaluations?tab=records"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
          >
            <span>عرض السجل الكامل</span>
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2.5 animate-pulse">
            <div className="h-10 rounded-xl bg-[#F3F6F5]" />
            <div className="h-10 rounded-xl bg-[#F3F6F5]" />
            <div className="h-10 rounded-xl bg-[#F3F6F5]" />
          </div>
        ) : combinedRecentRecords.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد سجلات تسميع أو تقييمات بعد"
            description="ستظهر هنا جميع درجات التسميع والتقييمات الدورية فور رصدها من معلم الحلقة."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-[#EBF0EE] text-[#64748B] bg-[#F8FAF9]">
                  <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                  <th className="py-3 px-3 font-semibold text-start">السورة / المسار</th>
                  <th className="py-3 px-3 font-semibold text-start">الدرجة</th>
                  <th className="py-3 px-3 font-semibold text-start">مصدر التقييم</th>
                  <th className="py-3 px-3 font-semibold text-start rounded-e-xl">حالة الاعتماد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF0EE]">
                {combinedRecentRecords.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAF9] transition-colors">
                    <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                      {formatArabicDate(row.date)}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-[#0F172A]">{row.title}</td>
                    <td className="py-3.5 px-3 font-bold text-[#0F172A] whitespace-nowrap">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {Number(row.score).toFixed(1)} / 10
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-[#475569]">{row.sourceLabel}</td>
                    <td className="py-3.5 px-3">
                      <StatusBadge tone={row.statusTone}>{row.statusLabel}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
