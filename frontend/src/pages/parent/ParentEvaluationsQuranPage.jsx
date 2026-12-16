import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, BookOpen, ClipboardCheck } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { CardListSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
} from '../../utils/quranSurahs';
import {
  EVALUATION_TYPE_LABELS,
  QURAN_PROGRESS_TYPE_LABELS,
  QURAN_SOURCE_LABELS,
  VERIFICATION_STATUS_META,
  formatArabicDate,
} from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

export const ParentEvaluationsQuranPage = () => {
  const { loadingChildren, visibleChildren, selectedChild } = useParentPortal();

  const [loading, setLoading] = useState(true);
  const [evaluations, setEvaluations] = useState([]);
  const [quranRecords, setQuranRecords] = useState([]);
  const [activePlans, setActivePlans] = useState([]);
  const [groupFilter, setGroupFilter] = useState('ALL');
  const [quranTypeFilter, setQuranTypeFilter] = useState('ALL');

  const availableGroups = useMemo(() => {
    const map = new Map();
    for (const child of visibleChildren) {
      for (const grp of child.enrolledGroups || []) {
        if (grp?._id) {
          map.set(String(grp._id), grp);
        }
      }
    }
    return [...map.values()];
  }, [visibleChildren]);

  useEffect(() => {
    setGroupFilter('ALL');
  }, [selectedChild?.studentId]);

  const loadAcademicRecords = useCallback(async () => {
    if (loadingChildren) return;
    if (!visibleChildren.length) {
      setEvaluations([]);
      setQuranRecords([]);
      setActivePlans([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const perChildResults = await Promise.all(
      visibleChildren.map(async (child) => {
        const [evalRes, quranRes, plansRes] = await Promise.allSettled([
          axiosClient.get(`/students/${child.studentId}/evaluations?limit=25`),
          axiosClient.get(`/students/${child.studentId}/quran-progress?limit=50`),
          axiosClient.get(`/students/${child.studentId}/revision-plans?status=ACTIVE`),
        ]);

        const evalItems =
          evalRes.status === 'fulfilled' && Array.isArray(evalRes.value.data?.data)
            ? evalRes.value.data.data.map((e) => ({ ...e, childName: child.fullName }))
            : [];

        const quranItems =
          quranRes.status === 'fulfilled' && Array.isArray(quranRes.value.data?.data)
            ? quranRes.value.data.data.map((r) => ({ ...r, childName: child.fullName }))
            : [];

        const plansItems =
          plansRes.status === 'fulfilled' && Array.isArray(plansRes.value.data?.data)
            ? plansRes.value.data.data
                .filter((p) => p.status === 'ACTIVE')
                .map((p) => ({ ...p, childName: child.fullName }))
            : [];

        return { evalItems, quranItems, plansItems };
      })
    );

    const allEvals = perChildResults
      .flatMap((r) => r.evalItems)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const allQuran = perChildResults
      .flatMap((r) => r.quranItems)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const allPlans = perChildResults.flatMap((r) => r.plansItems);

    setEvaluations(allEvals);
    setQuranRecords(allQuran);
    setActivePlans(allPlans);
    setLoading(false);
  }, [loadingChildren, visibleChildren]);

  useEffect(() => {
    loadAcademicRecords();
  }, [loadAcademicRecords]);

  const childScoreAverages = useMemo(() => {
    const byChild = new Map();
    for (const rec of quranRecords) {
      if (rec.verificationStatus !== 'VERIFIED') continue;
      const cid = String(rec.studentId);
      if (!byChild.has(cid)) {
        byChild.set(cid, { memSum: 0, memCount: 0, tajSum: 0, tajCount: 0 });
      }
      const agg = byChild.get(cid);
      if (rec.score != null) {
        agg.memSum += Number(rec.score);
        agg.memCount += 1;
      }
      if (rec.tajweedScore != null) {
        agg.tajSum += Number(rec.tajweedScore);
        agg.tajCount += 1;
      }
    }
    return byChild;
  }, [quranRecords]);

  const filteredEvaluations = useMemo(() => {
    if (groupFilter === 'ALL') return evaluations;
    return evaluations.filter(
      (ev) => String(ev.groupId?._id || ev.groupId) === String(groupFilter)
    );
  }, [evaluations, groupFilter]);

  const filteredQuranRecords = useMemo(() => {
    if (quranTypeFilter === 'ALL') return quranRecords;
    return quranRecords.filter((rec) => rec.type === quranTypeFilter);
  }, [quranRecords, quranTypeFilter]);

  const showChildColumn = visibleChildren.length > 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title="التقييمات والسجل القرآني"
        subtitle={
          selectedChild
            ? `تقييمات ${selectedChild.fullName} وسجل الحفظ والمراجعة في مكان واحد`
            : 'بطاقات التقييم المعتمدة وسجل الحفظ والمراجعة لجميع الأبناء'
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChildSwitcherBar />

        {availableGroups.length > 1 && (
          <FilterPills
            size="sm"
            variant="soft"
            value={groupFilter}
            onChange={setGroupFilter}
            options={[
              { value: 'ALL', label: 'كل الحلقات' },
              ...availableGroups.map((g) => ({ value: String(g._id), label: g.name })),
            ]}
          />
        )}
      </div>

      {/* Section 1: Evaluation Cards matched to 171840.png */}
      <section className="space-y-3.5">
        <h2 className="text-base font-bold text-[#0F172A]">بطاقات التقييم</h2>

        {loading || loadingChildren ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
              <CardListSkeleton rows={2} />
            </div>
            <div className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
              <CardListSkeleton rows={2} />
            </div>
          </div>
        ) : filteredEvaluations.length === 0 ? (
          <div className="bg-white border border-[#E3EAE6] rounded-2xl p-6">
            <EmptyState
              icon={Award}
              title="لا توجد بطاقات تقييم صادرة حالياً"
              description="ستظهر التقييمات الدورية والنهائية فور إصدارها من معلم الحلقة."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredEvaluations.map((ev) => {
              const childAvg = childScoreAverages.get(String(ev.studentId));
              const memAvg =
                childAvg && childAvg.memCount > 0
                  ? (childAvg.memSum / childAvg.memCount).toFixed(1)
                  : null;
              const tajAvg =
                childAvg && childAvg.tajCount > 0
                  ? (childAvg.tajSum / childAvg.tajCount).toFixed(1)
                  : null;

              return (
                <article
                  key={ev._id}
                  className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#0F172A]">
                        {EVALUATION_TYPE_LABELS[ev.type] || 'تقييم'}
                        {showChildColumn ? ` • ${ev.childName}` : ''}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {ev.groupId?.name || 'الحلقة'}
                        {ev.teacherId?.fullName ? ` • ${ev.teacherId.fullName}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge tone={ev.type === 'FINAL' ? 'blue' : 'emerald'}>
                        {ev.type === 'FINAL' ? 'نهائي' : 'دوري'}
                      </StatusBadge>
                      <span className="text-[11px] text-[#64748B]">
                        {formatArabicDate(ev.createdAt)}
                      </span>
                    </div>
                  </div>

                  {/* Inner Metrics Bar matched to 171840.png */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3 text-center">
                    <div>
                      <p className="text-[11px] text-[#64748B]">التقييم العام</p>
                      <p className="text-sm font-bold text-[#0D7A5F] mt-0.5">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {Number(ev.overallScore).toFixed(1)} / 10
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#64748B]">متوسط الحفظ</p>
                      <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {memAvg ?? '—'}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#64748B]">متوسط التجويد</p>
                      <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {tajAvg ?? '—'}
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#64748B]">الحضور</p>
                      <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {ev.attendancePercentage != null ? `${ev.attendancePercentage}%` : '—'}
                        </span>
                      </p>
                    </div>
                  </div>

                  {ev.comments && (
                    <p className="text-xs text-[#475569] leading-relaxed">{ev.comments}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: Read-Only Active Revision Plan */}
      {activePlans.length > 0 && (
        <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
              <h2 className="text-base font-bold text-[#0F172A]">خطة المراجعة النشطة</h2>
            </div>
            <StatusBadge tone="emerald">نشطة</StatusBadge>
          </div>

          <div className="space-y-4">
            {activePlans.map((plan) => {
              const sortedItems = [...(plan.items || [])].sort(
                (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
              );

              return (
                <div key={plan._id} className="space-y-2.5">
                  {showChildColumn && (
                    <p className="text-xs font-bold text-[#0F172A]">{plan.childName}</p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {sortedItems.map((item) => {
                      const prio = getRpiPriorityMeta(item.priorityIndex);
                      return (
                        <div
                          key={item._id}
                          className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-quran text-base font-bold text-[#0F172A]">
                              {getSurahArabicName(item.surah)}
                            </span>
                            <StatusBadge tone={item.isCompleted ? 'emerald' : prio.tone}>
                              {item.isCompleted ? 'تمت المراجعة' : prio.label}
                            </StatusBadge>
                          </div>
                          <p className="text-xs text-[#64748B]">
                            الآيات{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              {item.startAyah}–{item.endAyah}
                            </span>{' '}
                            •{' '}
                            <span dir="ltr" className="inline-block tabular-nums">
                              {countAyahsInRange(item.startAyah, item.endAyah)}
                            </span>{' '}
                            آية
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Section 3: Quran Progress Log Table matched to 171840.png */}
      <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-[#0F172A]">السجل القرآني</h2>

          <FilterPills
            size="sm"
            variant="soft"
            value={quranTypeFilter}
            onChange={setQuranTypeFilter}
            options={[
              { value: 'ALL', label: 'الكل', count: quranRecords.length },
              { value: 'NEW_MEMORIZATION', label: 'حفظ جديد' },
              { value: 'REVISION', label: 'مراجعة' },
            ]}
          />
        </div>

        {loading || loadingChildren ? (
          <TableSkeleton rows={4} />
        ) : filteredQuranRecords.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد سجلات تلاوة مطابقة"
            description="ستظهر هنا جميع جلسات الحفظ والمراجعة المعتمدة من المعلم."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b border-[#EBF0EE] bg-[#F8FAF9] text-[#64748B]">
                  <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                  {showChildColumn && (
                    <th className="py-3 px-3 font-semibold text-start">الطالب</th>
                  )}
                  <th className="py-3 px-3 font-semibold text-start">السورة والآيات</th>
                  <th className="py-3 px-3 font-semibold text-start">النوع</th>
                  <th className="py-3 px-3 font-semibold text-start">الحفظ</th>
                  <th className="py-3 px-3 font-semibold text-start">التجويد</th>
                  <th className="py-3 px-3 font-semibold text-start">الأخطاء</th>
                  <th className="py-3 px-3 font-semibold text-start">ملاحظات المعلم</th>
                  <th className="py-3 px-3 font-semibold text-start rounded-e-xl">المصدر والحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBF0EE]">
                {filteredQuranRecords.map((rec) => {
                  const verifyMeta =
                    VERIFICATION_STATUS_META[rec.verificationStatus] ||
                    VERIFICATION_STATUS_META.VERIFIED;

                  return (
                    <tr key={rec._id} className="hover:bg-[#F8FAF9]">
                      <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                        {formatArabicDate(rec.createdAt)}
                      </td>
                      {showChildColumn && (
                        <td className="py-3.5 px-3 font-semibold text-[#0F172A] whitespace-nowrap">
                          {rec.childName}
                        </td>
                      )}
                      <td className="py-3.5 px-3 font-quran text-base font-bold text-[#0F172A] whitespace-nowrap">
                        {getSurahArabicName(rec.surah, rec.arabicName)} • الآيات{' '}
                        <span dir="ltr" className="inline-block tabular-nums text-xs font-sans">
                          {rec.startAyah}–{rec.endAyah}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-[#0D7A5F] whitespace-nowrap">
                        {QURAN_PROGRESS_TYPE_LABELS[rec.type] || 'تسميع'}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-[#0F172A] whitespace-nowrap">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {Number(rec.score).toFixed(1)} / 10
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-[#475569] whitespace-nowrap">
                        {rec.tajweedScore != null ? (
                          <span dir="ltr" className="inline-block tabular-nums">
                            {Number(rec.tajweedScore).toFixed(1)} / 10
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-[#475569]">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {rec.mistakeCount ?? 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-[#475569] max-w-xs">
                        {rec.notes || '—'}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span className="text-[11px] text-[#64748B]">
                            {QURAN_SOURCE_LABELS[rec.source] || 'تقييم المعلم'}
                          </span>
                          <StatusBadge tone={verifyMeta.tone}>{verifyMeta.label}</StatusBadge>
                        </div>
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
  );
};

export default ParentEvaluationsQuranPage;
