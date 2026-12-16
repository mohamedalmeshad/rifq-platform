import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, BookOpen, ClipboardCheck } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton, KpiRowSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { RevisionPlanItemRow } from '../../components/student/RevisionPlanItemRow';
import { RevisionFocusSidebarCard } from '../../components/student/RevisionFocusSidebarCard';
import { SurahAnalyticsTable } from '../../components/student/SurahAnalyticsTable';
import { countAyahsInRange, getSurahBareName } from '../../utils/quranSurahs';
import { formatArabicDate, resolveArabicApiError } from '../../utils/formatters';

export const StudentRevisionPlanPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const studentId = user?.profileId;
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activePlan, setActivePlan] = useState(null);
  const [weaknessAnalytics, setWeaknessAnalytics] = useState(null);
  const [progressRecords, setProgressRecords] = useState([]);
  const [filterMode, setFilterMode] = useState('ALL');
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [togglingItemId, setTogglingItemId] = useState(null);

  const loadData = useCallback(async () => {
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
      studentApi.listRevisionPlans(studentId, { status: 'ACTIVE' }, { signal }),
      studentApi.getWeaknessAnalytics(studentId, { signal }),
      studentApi.listQuranProgress(studentId, { limit: 30 }, { signal }),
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
          'تعذّر تحميل بيانات خطة المراجعة النشطة.'
        )
      );
      setLoading(false);
      return;
    }

    const [plansRes, weakRes, progRes] = results;

    if (plansRes.status === 'fulfilled') {
      setActivePlan(plansRes.value.find((p) => p.status === 'ACTIVE') || null);
    }
    if (weakRes.status === 'fulfilled') setWeaknessAnalytics(weakRes.value);
    if (progRes.status === 'fulfilled') setProgressRecords(progRes.value);

    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadData]);

  const planSummary = useMemo(() => {
    const items = activePlan?.items || [];
    const sorted = [...items].sort(
      (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
    );
    const total = sorted.length;
    const completedItems = sorted.filter((i) => i.isCompleted);
    const remainingItems = sorted.filter((i) => !i.isCompleted);
    const completed = completedItems.length;
    const remaining = remainingItems.length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const remainingAyahs = remainingItems.reduce(
      (acc, i) => acc + countAyahsInRange(i.startAyah, i.endAyah),
      0
    );
    const remainingSurahNames = [
      ...new Set(remainingItems.map((i) => `سورة ${getSurahBareName(i.surah)}`)),
    ]
      .slice(0, 2)
      .join(' و');

    return {
      sorted,
      total,
      completed,
      remaining,
      percent,
      remainingAyahs,
      remainingSurahNames,
    };
  }, [activePlan]);

  const filteredItems = useMemo(() => {
    if (filterMode === 'REMAINING') {
      return planSummary.sorted.filter((item) => !item.isCompleted);
    }
    if (filterMode === 'COMPLETED') {
      return planSummary.sorted.filter((item) => item.isCompleted);
    }
    return planSummary.sorted;
  }, [filterMode, planSummary.sorted]);

  const focusedItem = useMemo(() => {
    if (!planSummary.sorted.length) return null;
    if (selectedItemId) {
      const explicit = planSummary.sorted.find(
        (item) => String(item._id) === String(selectedItemId)
      );
      if (explicit) return explicit;
    }
    return (
      planSummary.sorted.find((item) => !item.isCompleted) || planSummary.sorted[0]
    );
  }, [planSummary.sorted, selectedItemId]);

  const focusedSurahContext = useMemo(() => {
    if (!focusedItem) return null;
    const surahNum = Number(focusedItem.surah);
    const analytics = (weaknessAnalytics?.surahs || []).find(
      (s) => Number(s.surah) === surahNum
    );
    const latestRecord =
      progressRecords.find((r) => Number(r.surah) === surahNum) || null;
    return { analytics, latestRecord };
  }, [focusedItem, progressRecords, weaknessAnalytics]);

  const handleToggleItem = async (itemId) => {
    if (!activePlan || activePlan.status !== 'ACTIVE' || togglingItemId) return;
    setTogglingItemId(itemId);
    try {
      const updated = await studentApi.toggleRevisionPlanItem(activePlan._id, itemId);
      if (updated) {
        setActivePlan(updated);
        if (updated.status === 'COMPLETED') {
          toast.success('أحسنت، اكتملت جميع مقاطع خطة المراجعة النشطة.');
        } else {
          toast.success('تم تحديث حالة المقطع في خطة المراجعة.');
        }
      }
    } catch (err) {
      toast.error(resolveArabicApiError(err));
    } finally {
      setTogglingItemId(null);
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة الطالب / خطة المراجعة"
          title="خطة المراجعة النشطة"
          subtitle="ثبّت ما حفظت، وابدأ بالمقاطع الأكثر احتياجاً للمراجعة"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة الطالب / خطة المراجعة"
        title="خطة المراجعة النشطة"
        subtitle="ثبّت ما حفظت، وابدأ بالمقاطع الأكثر احتياجاً للمراجعة"
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إنجاز الخطة الحالية"
            value={
              activePlan
                ? `${planSummary.completed} من ${planSummary.total} مقاطع`
                : 'لا توجد خطة'
            }
            subtitle={
              activePlan
                ? `نسبة الإتمام ${planSummary.percent}%`
                : 'بانتظار اعتماد خطة جديدة'
            }
            progressPercent={activePlan ? planSummary.percent : null}
            icon={ClipboardCheck}
            tone="emerald"
          />

          <StatCard
            title="المتبقي للمراجعة"
            value={
              activePlan
                ? planSummary.remaining === 0
                  ? 'اكتملت المقاطع'
                  : `${planSummary.remaining} مقاطع • ${planSummary.remainingAyahs} آية`
                : '—'
            }
            subtitle={
              planSummary.remainingSurahNames ||
              (activePlan ? 'تمت مراجعة جميع مقاطع الخطة' : 'لا توجد مقاطع متبقية')
            }
            icon={BookOpen}
            tone="amber"
          />

          <StatCard
            title="السور المتابعة في السجل"
            value={`${weaknessAnalytics?.totalSurahsTracked ?? 0} سور`}
            subtitle={
              activePlan?.approvedBy?.fullName
                ? `اعتماد: ${activePlan.approvedBy.fullName} • ${formatArabicDate(
                    activePlan.approvedAt || activePlan.createdAt
                  )}`
                : 'مبنية على سجلات التسميع المعتمدة'
            }
            icon={BarChart3}
            tone="emerald"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">مقاطع المراجعة</h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  مرتبة حسب أولوية المراجعة وحاجة السورة للتثبيت
                </p>
              </div>

              {activePlan && (
                <FilterPills
                  size="sm"
                  variant="soft"
                  value={filterMode}
                  onChange={setFilterMode}
                  options={[
                    { value: 'ALL', label: 'كل المقاطع', count: planSummary.total },
                    { value: 'REMAINING', label: 'المتبقية', count: planSummary.remaining },
                    { value: 'COMPLETED', label: 'المكتملة', count: planSummary.completed },
                  ]}
                />
              )}
            </div>

            {loading ? (
              <CardListSkeleton rows={4} />
            ) : !activePlan ? (
              <EmptyState
                icon={ClipboardCheck}
                title="لا توجد خطة مراجعة نشطة حالياً"
                description="يقوم معلم الحلقة بإعداد واعتماد خطة المراجعة المناسبة لك بناءً على سجلات تسميعك."
              />
            ) : filteredItems.length === 0 ? (
              <EmptyState
                icon={ClipboardCheck}
                title="لا توجد مقاطع ضمن هذا التصنيف"
                description="جرّب التبديل إلى عرض كل المقاطع."
              />
            ) : (
              <div className="space-y-2.5">
                {filteredItems.map((item, index) => (
                  <RevisionPlanItemRow
                    key={item._id}
                    item={item}
                    index={index}
                    isSelected={String(focusedItem?._id) === String(item._id)}
                    canToggle={activePlan.status === 'ACTIVE'}
                    isToggling={togglingItemId === item._id}
                    onSelect={setSelectedItemId}
                    onToggle={handleToggleItem}
                  />
                ))}
              </div>
            )}
          </section>

          <SurahAnalyticsTable
            loading={loading}
            surahs={weaknessAnalytics?.surahs || []}
          />
        </div>

        <RevisionFocusSidebarCard
          activePlan={activePlan}
          focusedItem={focusedItem}
          focusedSurahContext={focusedSurahContext}
          togglingItemId={togglingItemId}
          onToggleItem={handleToggleItem}
        />
      </div>
    </div>
  );
};

export default StudentRevisionPlanPage;
