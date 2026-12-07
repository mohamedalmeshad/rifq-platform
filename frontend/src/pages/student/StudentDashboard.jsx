import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  BarChart3,
  BookOpen,
  Video,
  Sparkles,
  ExternalLink,
  Check,
  Loader2,
  AlertTriangle,
  Award,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { getRpiPriorityMeta, getSurahArabicName } from '../../utils/quranSurahs';
import {
  ASSIGNMENT_TYPE_LABELS,
  formatArabicDate,
  formatArabicDateTime,
} from '../../utils/formatters';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const studentId = user?.profileId;

  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState(null);
  const [activePlan, setActivePlan] = useState(null);
  const [progressRecords, setProgressRecords] = useState([]);
  const [weaknessAnalytics, setWeaknessAnalytics] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [togglingItemId, setTogglingItemId] = useState(null);

  const loadDashboard = useCallback(async () => {
    if (!studentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const [attRes, plansRes, progRes, weakRes, evalRes, onlineRes, assignRes] =
      await Promise.allSettled([
        axiosClient.get(`/students/${studentId}/attendance-summary`),
        axiosClient.get(`/students/${studentId}/revision-plans`),
        axiosClient.get(`/students/${studentId}/quran-progress?limit=8`),
        axiosClient.get(`/students/${studentId}/weakness-analytics`),
        axiosClient.get(`/students/${studentId}/evaluations?limit=4`),
        axiosClient.get('/online-classes?upcoming=true&limit=4'),
        axiosClient.get('/assignments?limit=6'),
      ]);

    if (attRes.status === 'fulfilled') {
      setAttendance(attRes.value.data?.data || null);
    }

    if (plansRes.status === 'fulfilled') {
      const plans = Array.isArray(plansRes.value.data?.data) ? plansRes.value.data.data : [];
      const currentActive =
        plans.find((p) => p.status === 'ACTIVE') ||
        plans.find((p) => p.status === 'APPROVED') ||
        plans[0] ||
        null;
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
      }
    } catch {
      // Keep UI stable if request fails
    } finally {
      setTogglingItemId(null);
    }
  };

  const revisionStats = useMemo(() => {
    const items = activePlan?.items || [];
    const total = items.length;
    const completed = items.filter((item) => item.isCompleted).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const sortedItems = [...items].sort(
      (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
    );
    return { total, completed, remaining: Math.max(0, total - completed), percent, sortedItems };
  }, [activePlan]);

  const avgQuranScore = useMemo(() => {
    const surahs = weaknessAnalytics?.surahs || [];
    if (surahs.length > 0) {
      const sum = surahs.reduce((acc, s) => acc + (Number(s.averageScore) || 0), 0);
      return (sum / surahs.length).toFixed(1);
    }
    if (progressRecords.length > 0) {
      const sum = progressRecords.reduce((acc, r) => acc + (Number(r.score) || 0), 0);
      return (sum / progressRecords.length).toFixed(1);
    }
    return '—';
  }, [progressRecords, weaknessAnalytics]);

  const upcomingAssignmentsCount = useMemo(() => {
    const now = Date.now();
    return assignments.filter((a) => new Date(a.dueDate).getTime() >= now).length;
  }, [assignments]);

  return (
    <div className="space-y-6">
      {/* Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
            الرئيسية والتحضير اليومي
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            خطوات صغيرة، وأثر يبقى. واصل رحلتك مع القرآن الكريم
          </p>
        </div>

        <Link
          to="/student/ai-studio"
          className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2.5 rounded-xl bg-[#FFF8EB] border border-[#F5DEC0] text-xs font-semibold text-[#B45309] hover:bg-[#fef1d6] transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          <span>معاينة استوديو التسميع الذكي (المرحلة 3)</span>
        </Link>
      </div>

      {/* Top 4 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="نسبة الحضور العامة"
          value={
            attendance?.attendancePercentage != null
              ? `${attendance.attendancePercentage}%`
              : '0%'
          }
          subtitle={
            attendance?.totalSessions
              ? `عبر ${attendance.totalSessions} جلسات مسجلة`
              : 'لا توجد جلسات مسجلة بعد'
          }
          subtitleTone="emerald"
          icon={CheckCircle2}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="متوسط الحفظ والتجويد"
          value={avgQuranScore === '—' ? '—' : `${avgQuranScore} / 10`}
          subtitle={
            weaknessAnalytics?.totalSurahsTracked
              ? `عبر ${weaknessAnalytics.totalSurahsTracked} سور معتمدة`
              : 'بانتظار أول تسميع معتمد'
          }
          icon={BarChart3}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="إنجاز خطة المراجعة (RPI)"
          value={activePlan ? `${revisionStats.percent}%` : '—'}
          subtitle={
            activePlan
              ? `${revisionStats.completed} / ${revisionStats.total} عناصر منجزة`
              : 'لا توجد خطة مراجعة نشطة'
          }
          progressPercent={activePlan ? revisionStats.percent : null}
          icon={ClipboardCheck}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="الواجبات المطلوبة"
          value={upcomingAssignmentsCount}
          subtitle={
            assignments.length > 0
              ? `من إجمالي ${assignments.length} واجبات مسندة`
              : 'لا توجد واجبات معلّقة'
          }
          subtitleTone={upcomingAssignmentsCount > 0 ? 'amber' : 'muted'}
          icon={BookOpen}
          tone="amber"
        />
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right / Main Column (7 cols): Active RPI Plan + Weakness Analytics */}
        <div className="lg:col-span-7 space-y-6">
          {/* Active RPI Revision Plan Card */}
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                  خطة المراجعة النشطة (RPI)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  مرتبة تلقائياً حسب مؤشر الاحتفاظ والأولوية المعتمد من معلمك
                </p>
              </div>

              {activePlan && (
                <StatusBadge
                  tone={activePlan.status === 'COMPLETED' ? 'blue' : 'emerald'}
                  dot
                >
                  {activePlan.status === 'COMPLETED'
                    ? 'اكتملت الخطة ✓'
                    : revisionStats.remaining > 0
                    ? `متبقٍ ${revisionStats.remaining}`
                    : 'مكتملة'}
                </StatusBadge>
              )}
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-xl bg-slate-100 animate-pulse"
                  />
                ))}
              </div>
            ) : !activePlan || revisionStats.sortedItems.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="لا توجد خطة مراجعة نشطة حالياً"
                description="سيقوم معلم الحلقة بتوليد واعتماد خطة مراجعتك الذكية قريباً بناءً على سجل تسميعك."
              />
            ) : (
              <div className="space-y-3">
                {revisionStats.sortedItems.map((item) => {
                  const rpiMeta = getRpiPriorityMeta(item.priorityIndex);
                  const isToggling = togglingItemId === item._id;
                  const canToggle = activePlan.status === 'ACTIVE';

                  return (
                    <div
                      key={item._id}
                      className={`rounded-2xl border border-[#E6ECEA] p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 ${
                        item.isCompleted
                          ? 'bg-slate-50/80 opacity-80'
                          : `bg-white hover:border-[#C5DBD4] ${rpiMeta.cardBorder}`
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2">
                          <p
                            className={`text-sm sm:text-base font-bold ${
                              item.isCompleted
                                ? 'line-through text-slate-400'
                                : 'text-[#0F172A]'
                            }`}
                          >
                            {getSurahArabicName(item.surah)} (الآيات {item.startAyah}–
                            {item.endAyah})
                          </p>

                          <StatusBadge tone={item.isCompleted ? 'emerald' : rpiMeta.tone}>
                            {item.isCompleted
                              ? 'تمت المراجعة ✓'
                              : `RPI: ${item.priorityIndex} • ${rpiMeta.label}`}
                          </StatusBadge>
                        </div>

                        <p className="text-xs text-slate-500">
                          {item.isCompleted
                            ? 'أحسنت! تم تسجيل إتمام هذا الورد ضمن خطتك.'
                            : 'اضغط على زر الإتمام بعد مراجعة الآيات بإتقان.'}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={!canToggle || isToggling}
                        onClick={() => handleTogglePlanItem(item._id)}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all shrink-0 min-h-[42px] ${
                          item.isCompleted
                            ? 'bg-[#EAF7F2] text-[#0D7A5F] hover:bg-[#d6efe6]'
                            : 'bg-[#0D7A5F] text-white hover:bg-[#0A634D] shadow-2xs'
                        } disabled:opacity-60 disabled:cursor-not-allowed`}
                      >
                        {isToggling ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Check className="w-4 h-4" />
                        )}
                        <span>{item.isCompleted ? 'مكتمل (تراجع)' : 'تحديد كمكتمل'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Weakness Analytics Card (Surahs Needing Focus) */}
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">
                  مؤشر السور الأكثر احتياجاً للتركيز
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  تحليل تلقائي مبني على درجات الحفظ والتجويد وعدد الأخطاء وتاريخ آخر مراجعة
                </p>
              </div>
              <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" />
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
                <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ) : !weaknessAnalytics?.surahs?.length ? (
              <EmptyState
                icon={BarChart3}
                title="لا توجد بيانات تحليلية بعد"
                description="ستظهر تحليلات القوة والضعف فور تسجيل جلسات تسميع معتمدة."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {weaknessAnalytics.surahs.slice(0, 4).map((s) => {
                  const meta = getRpiPriorityMeta(s.weaknessScore);
                  return (
                    <div
                      key={s.surah}
                      className="rounded-xl border border-[#E6ECEA] bg-[#F7F9F8]/70 p-4 flex flex-col justify-between gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-[#0F172A]">
                          {getSurahArabicName(s.surah, s.arabicName)}
                        </span>
                        <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 text-center">
                        <div>
                          <p className="text-[11px] text-slate-500">الحفظ</p>
                          <p className="text-xs font-bold text-[#0F172A] tabular-nums">
                            {s.averageScore}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500">التجويد</p>
                          <p className="text-xs font-bold text-[#0F172A] tabular-nums">
                            {s.averageTajweedScore}/10
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-500">الأخطاء</p>
                          <p className="text-xs font-bold text-[#DC2626] tabular-nums">
                            {s.totalMistakes}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Left / Secondary Column (5 cols): Upcoming Online Classes + Assignments */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Online Classes */}
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">الحصص المباشرة القادمة</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  انضم مباشرة إلى حلقاتك المرئية عبر الروابط الآمنة
                </p>
              </div>
              <StatusBadge tone="emerald">{onlineClasses.length} قادمة</StatusBadge>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ) : onlineClasses.length === 0 ? (
              <EmptyState
                icon={Video}
                title="لا توجد حصص مباشرة مجدولة حالياً"
                description="ستظهر هنا روابط الحصص المرئية القادمة فور جدولتها من قِبل المعلم."
              />
            ) : (
              <div className="space-y-3">
                {onlineClasses.map((cls) => (
                  <div
                    key={cls._id}
                    className="rounded-xl border border-[#E6ECEA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F7F9F8]/50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A] truncate">{cls.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {cls.groupId?.name || 'حلقة علمية'} •{' '}
                        {formatArabicDateTime(cls.scheduledAt)}
                      </p>
                    </div>

                    <a
                      href={cls.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A634D] text-white text-xs font-semibold transition-colors shrink-0 min-h-[40px]"
                    >
                      <span>انضمام</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Assignments */}
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">الواجبات والاختبارات</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  المهام الفردية والجماعية المسندة إليك
                </p>
              </div>
              <StatusBadge tone="amber">{assignments.length} واجب</StatusBadge>
            </div>

            {loading ? (
              <div className="space-y-3">
                <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
                <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ) : assignments.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="لا توجد واجبات مسندة حالياً"
                description="أنت على اطلاع كامل؛ لا توجد مهام مطلوبة حالياً."
              />
            ) : (
              <div className="space-y-3">
                {assignments.slice(0, 4).map((assign) => {
                  const isPastDue = new Date(assign.dueDate).getTime() < Date.now();
                  const isIndividual = Boolean(assign.studentId);

                  return (
                    <div
                      key={assign._id}
                      className="rounded-xl border border-[#E6ECEA] p-4 space-y-2 hover:border-[#C5DBD4] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-[#0F172A]">{assign.title}</p>
                        <StatusBadge tone={isIndividual ? 'blue' : 'slate'}>
                          {isIndividual ? 'مهمة فردية' : 'واجب الحلقة'}
                        </StatusBadge>
                      </div>

                      {assign.instructions && (
                        <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                          {assign.instructions}
                        </p>
                      )}

                      <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100 text-xs">
                        <span className="font-medium text-slate-500">
                          {ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || assign.assignmentType}
                          {assign.targetSurah
                            ? ` • ${getSurahArabicName(assign.targetSurah)}`
                            : ''}
                        </span>

                        <span
                          className={`font-semibold ${
                            isPastDue ? 'text-[#DC2626]' : 'text-[#B45309]'
                          }`}
                        >
                          {isPastDue ? 'انتهى الموعد: ' : 'آخر موعد: '}
                          {formatArabicDate(assign.dueDate)}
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

      {/* Bottom Full-Width Table: Recent Quran Progress & Evaluations */}
      <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              أحدث سجلات التسميع والتقييمات المعتمدة
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              سجل موثق لدرجات الحفظ والتجويد وبطاقات التقييم الدورية
            </p>
          </div>
          {evaluations.length > 0 && (
            <StatusBadge tone="blue">
              <Award className="w-3.5 h-3.5" />
              <span>آخر تقييم دوري: {evaluations[0].overallScore} / 10</span>
            </StatusBadge>
          )}
        </div>

        {loading ? (
          <div className="h-36 rounded-xl bg-slate-100 animate-pulse" />
        ) : progressRecords.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد سجلات تسميع مسجلة بعد"
            description="ستظهر هنا تفاصيل التسميع والدرجات المعتمدة من المعلم بعد كل جلسة."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-[#E6ECEA] text-xs font-semibold text-slate-500 bg-[#F7F9F8]">
                  <th className="py-3 px-4 text-start rounded-s-xl">التاريخ</th>
                  <th className="py-3 px-4 text-start">السورة / النطاق</th>
                  <th className="py-3 px-4 text-start">النوع</th>
                  <th className="py-3 px-4 text-start">الدرجة</th>
                  <th className="py-3 px-4 text-start">التجويد</th>
                  <th className="py-3 px-4 text-start">مصدر التقييم</th>
                  <th className="py-3 px-4 text-start rounded-e-xl">حالة الاعتماد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {progressRecords.map((rec) => (
                  <tr key={rec._id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {formatArabicDate(rec.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#0F172A] whitespace-nowrap">
                      {getSurahArabicName(rec.surah, rec.arabicName)} ({rec.startAyah}–
                      {rec.endAyah})
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {rec.type === 'NEW_MEMORIZATION' ? 'حفظ جديد' : 'مراجعة'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#0F172A] tabular-nums whitespace-nowrap">
                      {rec.score} / 10
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                      {rec.tajweedScore != null ? `${rec.tajweedScore} / 10` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {rec.source === 'AI_ASSISTED'
                        ? 'مساعد الذكاء الاصطناعي'
                        : 'تقييم المعلم'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusBadge
                        tone={
                          rec.verificationStatus === 'PENDING_MONITOR' ? 'amber' : 'emerald'
                        }
                      >
                        {rec.verificationStatus === 'PENDING_MONITOR'
                          ? 'بانتظار مراجعة المعلم'
                          : 'معتمد ✓'}
                      </StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default StudentDashboard;
