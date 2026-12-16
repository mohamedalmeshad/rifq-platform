import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Check,
  ClipboardCheck,
  Loader2,
  Mic,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ProgressBar } from '../../components/ui/ProgressBar';
import { CardListSkeleton, KpiRowSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
  getSurahBareName,
} from '../../utils/quranSurahs';
import { formatArabicDate, resolveArabicApiError } from '../../utils/formatters';

export const StudentRevisionPlanPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const studentId = user?.profileId;

  const [loading, setLoading] = useState(true);
  const [activePlan, setActivePlan] = useState(null);
  const [weaknessAnalytics, setWeaknessAnalytics] = useState(null);
  const [progressRecords, setProgressRecords] = useState([]);
  const [filterMode, setFilterMode] = useState('ALL');
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [togglingItemId, setTogglingItemId] = useState(null);

  const loadData = useCallback(async () => {
    if (!studentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const [plansRes, weakRes, progRes] = await Promise.allSettled([
      axiosClient.get(`/students/${studentId}/revision-plans?status=ACTIVE`),
      axiosClient.get(`/students/${studentId}/weakness-analytics`),
      axiosClient.get(`/students/${studentId}/quran-progress?limit=30`),
    ]);

    if (plansRes.status === 'fulfilled') {
      const plans = Array.isArray(plansRes.value.data?.data) ? plansRes.value.data.data : [];
      const current = plans.find((p) => p.status === 'ACTIVE') || null;
      setActivePlan(current);
    }

    if (weakRes.status === 'fulfilled') {
      setWeaknessAnalytics(weakRes.value.data?.data || null);
    }

    if (progRes.status === 'fulfilled') {
      setProgressRecords(
        Array.isArray(progRes.value.data?.data) ? progRes.value.data.data : []
      );
    }

    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadData();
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

  useEffect(() => {
    if (!planSummary.sorted.length) {
      setSelectedItemId(null);
      return;
    }
    const stillExists = planSummary.sorted.some(
      (item) => String(item._id) === String(selectedItemId)
    );
    if (!stillExists) {
      const firstUncompleted =
        planSummary.sorted.find((item) => !item.isCompleted) || planSummary.sorted[0];
      setSelectedItemId(firstUncompleted?._id || null);
    }
  }, [planSummary.sorted, selectedItemId]);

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
    return (
      planSummary.sorted.find((item) => String(item._id) === String(selectedItemId)) ||
      planSummary.sorted.find((item) => !item.isCompleted) ||
      planSummary.sorted[0]
    );
  }, [planSummary.sorted, selectedItemId]);

  const focusedSurahContext = useMemo(() => {
    if (!focusedItem) return null;
    const surahNum = Number(focusedItem.surah);
    const analytics = (weaknessAnalytics?.surahs || []).find(
      (s) => Number(s.surah) === surahNum
    );
    const latestRecord = progressRecords.find((r) => Number(r.surah) === surahNum) || null;
    return { analytics, latestRecord };
  }, [focusedItem, progressRecords, weaknessAnalytics]);

  const handleToggleItem = async (itemId) => {
    if (!activePlan || activePlan.status !== 'ACTIVE' || togglingItemId) return;
    setTogglingItemId(itemId);
    try {
      const res = await axiosClient.patch(
        `/revision-plans/${activePlan._id}/items/${itemId}/toggle`
      );
      const updated = res.data?.data;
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
              activePlan ? `${planSummary.completed} من ${planSummary.total} مقاطع` : 'لا توجد خطة'
            }
            subtitle={activePlan ? `نسبة الإتمام ${planSummary.percent}%` : 'بانتظار اعتماد خطة جديدة'}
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

      {/* Main 2-Column Plan Architecture matched to 173405.png */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column: Ordered Revision Segments + Surah Analytics */}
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
                {filteredItems.map((item, index) => {
                  const priority = getRpiPriorityMeta(item.priorityIndex);
                  const isSelected = String(focusedItem?._id) === String(item._id);
                  const isToggling = togglingItemId === item._id;
                  const canToggle = activePlan.status === 'ACTIVE';
                  const ayahCount = countAyahsInRange(item.startAyah, item.endAyah);

                  return (
                    <div
                      key={item._id}
                      onClick={() => setSelectedItemId(item._id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedItemId(item._id);
                        }
                      }}
                      className={`rounded-xl border p-4 transition-colors cursor-pointer flex flex-wrap items-center justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#DDF2E9] border-[#0D7A5F]'
                          : 'bg-white border-[#E3EAE6] hover:bg-[#F8FAF9]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                            item.isCompleted
                              ? 'bg-[#0D7A5F] text-white'
                              : isSelected
                              ? 'bg-[#0D7A5F] text-white'
                              : 'bg-[#EAF7F2] text-[#0D7A5F]'
                          }`}
                        >
                          {item.isCompleted ? (
                            <Check className="w-4 h-4" strokeWidth={1.65} />
                          ) : (
                            <span dir="ltr" className="inline-block tabular-nums">
                              {index + 1}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p
                            className={`font-quran text-lg font-bold leading-snug ${
                              item.isCompleted ? 'line-through text-[#64748B]' : 'text-[#0F172A]'
                            }`}
                          >
                            {getSurahArabicName(item.surah)}
                          </p>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            الآيات{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              {item.startAyah}–{item.endAyah}
                            </span>{' '}
                            •{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              {ayahCount}
                            </span>{' '}
                            آية
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <StatusBadge tone={item.isCompleted ? 'emerald' : priority.tone}>
                          {item.isCompleted ? 'مكتمل' : priority.label}
                        </StatusBadge>

                        {canToggle && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleItem(item._id);
                            }}
                            disabled={isToggling}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                              item.isCompleted
                                ? 'bg-white text-[#0D7A5F] border-[#CBEAD9] hover:bg-[#F8FAF9]'
                                : 'bg-[#0D7A5F] text-white border-[#0D7A5F] hover:bg-[#0A644E]'
                            }`}
                          >
                            {isToggling ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                            ) : item.isCompleted ? (
                              <span>تمت المراجعة</span>
                            ) : (
                              <span>تحديد كمكتمل</span>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Real Surah Weakness Analytics Card */}
          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#0F172A]">تحليل مستوى السور المحفوظة</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                متوسط درجات الحفظ والتجويد وعدد الأخطاء المسجلة في الجلسات المعتمدة
              </p>
            </div>

            {loading ? (
              <CardListSkeleton rows={3} />
            ) : !weaknessAnalytics?.surahs?.length ? (
              <EmptyState
                icon={BarChart3}
                title="لا توجد إحصاءات سور بعد"
                description="تُحسب المؤشرات تلقائياً من تقييمات التسميع المعتمدة."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-[#EBF0EE] bg-[#F8FAF9] text-[#64748B]">
                      <th className="py-3 px-3 font-semibold text-start rounded-s-xl">السورة</th>
                      <th className="py-3 px-3 font-semibold text-start">متوسط الحفظ</th>
                      <th className="py-3 px-3 font-semibold text-start">متوسط التجويد</th>
                      <th className="py-3 px-3 font-semibold text-start">إجمالي الأخطاء</th>
                      <th className="py-3 px-3 font-semibold text-start rounded-e-xl">آخر مراجعة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF0EE]">
                    {weaknessAnalytics.surahs.map((surahRow) => {
                      const daysAgo = Math.round(Number(surahRow.daysSinceLastReview) || 0);
                      return (
                        <tr key={surahRow.surah} className="hover:bg-[#F8FAF9]">
                          <td className="py-3 px-3 font-quran text-base font-bold text-[#0F172A]">
                            {getSurahArabicName(surahRow.surah, surahRow.arabicName)}
                          </td>
                          <td className="py-3 px-3 font-bold text-[#0F172A]">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {surahRow.averageScore} / 10
                            </span>
                          </td>
                          <td className="py-3 px-3 font-semibold text-[#475569]">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {surahRow.averageTajweedScore} / 10
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[#475569]">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {surahRow.totalMistakes}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[#64748B]">
                            {daysAgo === 0 ? 'اليوم' : `منذ ${daysAgo} يوم`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Left Column: Focused Next Revision Action Card matched to 173405.png */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#0D7A5F]">مراجعتك التالية</p>
            <h3 className="text-lg font-bold text-[#0F172A] mt-1">
              ابدأ بالأكثر احتياجاً للتثبيت
            </h3>
          </div>

          {!focusedItem ? (
            <EmptyState
              icon={BookOpen}
              title="اختر مقطعاً للمراجعة"
              description="ستظهر تفاصيل المقطع المختار وملاحظات المعلم هنا."
            />
          ) : (
            <>
              <div className="pt-1">
                <StatusBadge
                  tone={
                    focusedItem.isCompleted
                      ? 'emerald'
                      : getRpiPriorityMeta(focusedItem.priorityIndex).tone
                  }
                >
                  {focusedItem.isCompleted
                    ? 'تمت مراجعة المقطع'
                    : getRpiPriorityMeta(focusedItem.priorityIndex).label}
                </StatusBadge>

                <h4 className="font-quran text-2xl font-bold text-[#0F172A] mt-3">
                  {getSurahArabicName(focusedItem.surah)}
                </h4>
                <p className="text-xs text-[#64748B] mt-1">
                  الآيات{' '}
                  <span dir="ltr" className="inline-block tabular-nums">
                    {focusedItem.startAyah}–{focusedItem.endAyah}
                  </span>{' '}
                  •{' '}
                  <span dir="ltr" className="inline-block tabular-nums">
                    {countAyahsInRange(focusedItem.startAyah, focusedItem.endAyah)}
                  </span>{' '}
                  آية
                </p>
              </div>

              {focusedSurahContext?.analytics && (
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EBF0EE]">
                  <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
                    <p className="text-[11px] text-[#64748B]">متوسط الحفظ</p>
                    <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {focusedSurahContext.analytics.averageScore} / 10
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
                    <p className="text-[11px] text-[#64748B]">متوسط التجويد</p>
                    <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {focusedSurahContext.analytics.averageTajweedScore} / 10
                      </span>
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#F5DEC0] bg-[#FFF8EB] p-4 space-y-1.5">
                <p className="text-xs font-bold text-[#B45309]">مراجعة متأنية، تثبيت أعمق</p>
                <p className="text-xs text-[#78350F] leading-relaxed">
                  {focusedSurahContext?.latestRecord?.notes?.trim()
                    ? focusedSurahContext.latestRecord.notes
                    : 'اقرأ المقطع نظراً بتأنٍّ، ثم سمّعه من حفظك وركّز على ضبط أواخر الآيات وأحكام التجويد.'}
                </p>
              </div>

              {activePlan?.status === 'ACTIVE' && (
                <button
                  type="button"
                  onClick={() => handleToggleItem(focusedItem._id)}
                  disabled={togglingItemId === focusedItem._id}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                >
                  {togglingItemId === focusedItem._id ? (
                    <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
                  ) : (
                    <Check className="w-4 h-4" strokeWidth={1.65} />
                  )}
                  <span>
                    {focusedItem.isCompleted
                      ? 'إعادة فتح المقطع للمراجعة'
                      : `إتمام مراجعة ${getSurahArabicName(focusedItem.surah)}`}
                  </span>
                </button>
              )}

              <Link
                to="/student/ai-studio"
                className="w-full py-2.5 px-4 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-[#0F172A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Mic className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
                <span>فتح استوديو التسميع الذكي</span>
              </Link>
            </>
          )}
        </aside>
      </div>
    </div>
  );
};

export default StudentRevisionPlanPage;
