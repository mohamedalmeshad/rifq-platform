import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, Video } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { parentApi } from '../../api/parentApi';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  OnlineClassRoomModal,
  getDeliveryModeLabel,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import {
  TRACK_TYPE_LABELS,
  formatArabicDateTime,
  formatArabicTime,
  getUserDisplayName,
  resolveArabicApiError,
} from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

export const ParentOnlineClassesPage = () => {
  const { user } = useAuth();
  const userDisplayName = getUserDisplayName(user);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();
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
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [groupFilter, setGroupFilter] = useState('ALL');

  const enrolledGroups = useMemo(() => {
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
    return enrolledGroups.some((g) => String(g._id) === String(groupFilter))
      ? groupFilter
      : 'ALL';
  }, [enrolledGroups, groupFilter]);

  const loadClasses = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setLoadError('');

    try {
      const list = await parentApi.listOnlineClasses(
        { limit: 50 },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setOnlineClasses(list);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setLoadError(
        resolveArabicApiError(err, 'تعذّر تحميل مواعيد الحصص المباشرة حالياً.')
      );
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadClasses();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadClasses]);

  const scopedClasses = useMemo(() => {
    const allowedGroupIds = new Set(
      visibleChildren.flatMap((c) => [
        ...(c.primaryGroupId ? [String(c.primaryGroupId)] : []),
        ...(c.enrolledGroups || []).map((g) => String(g._id)),
      ])
    );

    return onlineClasses.filter((cls) => {
      const gid = String(cls.groupId?._id || cls.groupId);
      if (allowedGroupIds.size > 0 && !allowedGroupIds.has(gid)) return false;
      if (effectiveGroupFilter !== 'ALL' && gid !== String(effectiveGroupFilter)) {
        return false;
      }
      return true;
    });
  }, [effectiveGroupFilter, onlineClasses, visibleChildren]);

  const { nextFeaturedClass, laterUpcomingClasses, pastClasses } = useMemo(() => {
    const now = Date.now();
    const upcoming = scopedClasses
      .filter((c) => new Date(c.scheduledAt).getTime() >= now)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    const past = scopedClasses
      .filter((c) => new Date(c.scheduledAt).getTime() < now)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

    return {
      nextFeaturedClass: upcoming[0] || null,
      laterUpcomingClasses: upcoming.slice(1),
      pastClasses: past,
    };
  }, [scopedClasses]);

  const filteredInPersonGroups = useMemo(() => {
    if (effectiveGroupFilter === 'ALL') return enrolledGroups;
    return enrolledGroups.filter((g) => String(g._id) === String(effectiveGroupFilter));
  }, [effectiveGroupFilter, enrolledGroups]);

  const blockingError = childrenError || loadError;
  const subtitleText = selectedChild
    ? `مواعيد حصص ${selectedChild.fullName} وروابط اللقاءات المباشرة في مكان واحد`
    : 'مواعيد الحصص وروابط اللقاءات المباشرة لحلقات الأبناء في مكان واحد';

  if (blockingError && !loading && !loadingChildren) {
    return (
      <div className="space-y-6">
        <PageHeader title="الحصص المباشرة" subtitle={subtitleText} />
        <ErrorState
          message={blockingError}
          onRetry={() => {
            if (childrenError) refreshChildren();
            loadClasses();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="الحصص المباشرة" subtitle={subtitleText} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <ChildSwitcherBar />

        {enrolledGroups.length > 0 && (
          <FilterPills
            size="sm"
            variant="soft"
            value={effectiveGroupFilter}
            onChange={setGroupFilter}
            options={[
              { value: 'ALL', label: 'كل الحلقات' },
              ...enrolledGroups.map((g) => ({ value: String(g._id), label: g.name })),
            ]}
          />
        )}
      </div>

      <section className="bg-surface border border-hairline rounded-2xl p-6">
        {loading || loadingChildren ? (
          <CardListSkeleton rows={1} />
        ) : !nextFeaturedClass ? (
          <EmptyState
            icon={Video}
            title="لا توجد حصة مرئية قادمة حالياً"
            description="ستظهر هنا تفاصيل الحصة المباشرة القادمة ورابط حضورها فور جدولتها من المعلم."
          />
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center flex-wrap gap-2">
                <span className="text-xs font-bold text-ink">الحصة القادمة</span>
                <StatusBadge tone="emerald">
                  {formatArabicDateTime(nextFeaturedClass.scheduledAt)}
                </StatusBadge>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-ink">
                {nextFeaturedClass.title}
              </h2>

              <p className="text-xs text-ink-muted">
                {nextFeaturedClass.groupId?.name || 'حلقة قرآنية'} —{' '}
                {getDeliveryModeLabel({ meetingUrl: nextFeaturedClass.meetingUrl })}
              </p>

              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-brand pt-1">
                <Video className="w-4 h-4" strokeWidth={1.65} />
                <span>{formatArabicTime(nextFeaturedClass.scheduledAt)}</span>
              </div>
            </div>

            <div className="shrink-0">
              <button
                type="button"
                onClick={() => launchOnlineClass(nextFeaturedClass)}
                className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
              >
                فتح رابط الحصة
              </button>
            </div>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">المواعيد والحلقات المجدولة</h2>
            <span className="text-xs text-ink-muted">
              <span dir="ltr" className="inline-block tabular-nums">
                {laterUpcomingClasses.length + filteredInPersonGroups.length}
              </span>{' '}
              عناصر
            </span>
          </div>

          {loading || loadingChildren ? (
            <CardListSkeleton rows={2} />
          ) : laterUpcomingClasses.length === 0 && filteredInPersonGroups.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="لا توجد مواعيد إضافية مجدولة"
              description="ستظهر المواعيد القادمة هنا تباعاً."
            />
          ) : (
            <div className="divide-y divide-hairline-subtle">
              {laterUpcomingClasses.map((cls) => (
                <div
                  key={cls._id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-bold text-ink">{cls.title}</p>
                    <p className="text-xs text-ink-muted">{cls.groupId?.name || 'حلقة'}</p>
                    <p className="text-xs text-ink-muted">
                      {formatArabicDateTime(cls.scheduledAt)}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <StatusBadge tone="emerald">
                      {getDeliveryModeLabel({ meetingUrl: cls.meetingUrl })}
                    </StatusBadge>
                    <button
                      type="button"
                      onClick={() => launchOnlineClass(cls)}
                      className="px-3.5 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-brand transition-colors duration-150"
                    >
                      رابط الحصة
                    </button>
                  </div>
                </div>
              ))}

              {filteredInPersonGroups.map((grp) => {
                const track =
                  TRACK_TYPE_LABELS[grp.trackType] ||
                  TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
                return (
                  <div
                    key={grp._id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-ink">{grp.name}</p>
                      <p className="text-xs text-ink-muted">المسار: {track.label}</p>
                    </div>

                    <StatusBadge tone="slate">حضوري</StatusBadge>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">الحصص السابقة</h2>
            <span className="text-xs text-ink-muted">
              <span dir="ltr" className="inline-block tabular-nums">
                {pastClasses.length}
              </span>{' '}
              حصص
            </span>
          </div>

          {loading || loadingChildren ? (
            <CardListSkeleton rows={3} />
          ) : pastClasses.length === 0 ? (
            <EmptyState
              icon={Video}
              title="لا توجد حصص مرئية سابقة"
              description="تُحفظ هنا سجلات اللقاءات المباشرة المنعقدة سابقاً."
            />
          ) : (
            <div className="divide-y divide-hairline-subtle">
              {pastClasses.map((cls) => (
                <div
                  key={cls._id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-ink">{cls.title}</p>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {formatArabicDateTime(cls.scheduledAt)}
                    </p>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {cls.groupId?.name || 'حلقة'}
                    </p>
                  </div>

                  <span className="text-xs font-medium text-ink-muted shrink-0">انتهت</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={userDisplayName}
      />
    </div>
  );
};

export default ParentOnlineClassesPage;
