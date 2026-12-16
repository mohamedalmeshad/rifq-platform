import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, ClipboardCheck } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { parentApi } from '../../api/parentApi';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import { ParentEvaluationCard } from '../../components/parent/ParentEvaluationCard';
import { ParentQuranLogTable } from '../../components/parent/ParentQuranLogTable';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
} from '../../utils/quranSurahs';
import { resolveArabicApiError } from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

export const ParentEvaluationsQuranPage = () => {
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
  const [evaluations, setEvaluations] = useState([]);
  const [quranRecords, setQuranRecords] = useState([]);
  const [activePlans, setActivePlans] = useState([]);
  const [groupFilter, setGroupFilter] = useState('ALL');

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

  const effectiveGroupFilter = useMemo(() => {
    if (groupFilter === 'ALL') return 'ALL';
    return availableGroups.some((g) => String(g._id) === String(groupFilter))
      ? groupFilter
      : 'ALL';
  }, [availableGroups, groupFilter]);

  const loadAcademicRecords = useCallback(async () => {
    abortRef.current?.abort();

    if (loadingChildren) return;
    if (!visibleChildren.length) {
      setEvaluations([]);
      setQuranRecords([]);
      setActivePlans([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const perChildResults = await Promise.all(
      visibleChildren.map(async (child) => {
        const results = await Promise.allSettled([
          parentApi.listChildEvaluations(child.studentId, { limit: 25 }, { signal }),
          parentApi.listChildQuranProgress(child.studentId, { limit: 50 }, { signal }),
          parentApi.listChildRevisionPlans(
            child.studentId,
            { status: 'ACTIVE' },
            { signal }
          ),
        ]);

        const [evalRes, quranRes, plansRes] = results;

        const evalItems =
          evalRes.status === 'fulfilled'
            ? evalRes.value.map((e) => ({ ...e, childName: child.fullName }))
            : [];

        const quranItems =
          quranRes.status === 'fulfilled'
            ? quranRes.value.map((r) => ({ ...r, childName: child.fullName }))
            : [];

        const plansItems =
          plansRes.status === 'fulfilled'
            ? plansRes.value
                .filter((p) => p.status === 'ACTIVE')
                .map((p) => ({ ...p, childName: child.fullName }))
            : [];

        return { results, evalItems, quranItems, plansItems };
      })
    );

    if (signal.aborted) return;

    const allInnerResults = perChildResults.flatMap((c) => c.results);
    const nonCanceledFailures = allInnerResults.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    const anyFulfilled = allInnerResults.some((r) => r.status === 'fulfilled');

    if (!anyFulfilled && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل التقييمات والسجل القرآني حالياً.'
        )
      );
      setLoading(false);
      return;
    }

    setEvaluations(
      perChildResults
        .flatMap((r) => r.evalItems)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
    setQuranRecords(
      perChildResults
        .flatMap((r) => r.quranItems)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    );
    setActivePlans(perChildResults.flatMap((r) => r.plansItems));
    setLoading(false);
  }, [loadingChildren, visibleChildren]);

  useEffect(() => {
    loadAcademicRecords();
    return () => {
      abortRef.current?.abort();
    };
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
    if (effectiveGroupFilter === 'ALL') return evaluations;
    return evaluations.filter(
      (ev) => String(ev.groupId?._id || ev.groupId) === String(effectiveGroupFilter)
    );
  }, [effectiveGroupFilter, evaluations]);

  const showChildColumn = visibleChildren.length > 1;
  const blockingError = childrenError || loadError;
  const subtitleText = selectedChild
    ? `تقييمات ${selectedChild.fullName} وسجل الحفظ والمراجعة في مكان واحد`
    : 'بطاقات التقييم المعتمدة وسجل الحفظ والمراجعة لجميع الأبناء';

  if (blockingError && !loading && !loadingChildren) {
    return (
      <div className="space-y-6">
        <PageHeader title="التقييمات والسجل القرآني" subtitle={subtitleText} />
        <ErrorState
          message={blockingError}
          onRetry={() => {
            if (childrenError) refreshChildren();
            loadAcademicRecords();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="التقييمات والسجل القرآني" subtitle={subtitleText} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChildSwitcherBar />

        {availableGroups.length > 1 && (
          <FilterPills
            size="sm"
            variant="soft"
            value={effectiveGroupFilter}
            onChange={setGroupFilter}
            options={[
              { value: 'ALL', label: 'كل الحلقات' },
              ...availableGroups.map((g) => ({ value: String(g._id), label: g.name })),
            ]}
          />
        )}
      </div>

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
                <ParentEvaluationCard
                  key={ev._id}
                  evaluation={ev}
                  showChildName={showChildColumn}
                  memorizationAvg={memAvg}
                  tajweedAvg={tajAvg}
                />
              );
            })}
          </div>
        )}
      </section>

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
                (a, b) =>
                  (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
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

      <ParentQuranLogTable
        loading={loading || loadingChildren}
        records={quranRecords}
        showChildColumn={showChildColumn}
      />
    </div>
  );
};

export default ParentEvaluationsQuranPage;
