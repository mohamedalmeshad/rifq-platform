import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Award, Bell, CheckCircle2, Heart } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { parentApi } from '../../api/parentApi';
import { notificationsApi } from '../../api/notificationsApi';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import {
  OnlineClassRoomModal,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import { ParentChildSummaryCard } from '../../components/parent/ParentChildSummaryCard';
import { ParentSidebarFeedCards } from '../../components/parent/ParentSidebarFeedCards';
import { getUserDisplayName, resolveArabicApiError } from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

export const ParentDashboard = () => {
  const { user } = useAuth();
  const userDisplayName = getUserDisplayName(user);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();
  const {
    loadingChildren,
    childrenError,
    childrenList,
    visibleChildren,
    selectedChild,
    setSelectedChildId,
    refreshChildren,
  } = useParentPortal();

  const extrasAbortRef = useRef(null);
  const [loadingExtras, setLoadingExtras] = useState(true);
  const [extrasError, setExtrasError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [plansByChild, setPlansByChild] = useState({});

  const loadDashboardExtras = useCallback(async () => {
    extrasAbortRef.current?.abort();
    const controller = new AbortController();
    extrasAbortRef.current = controller;
    const { signal } = controller;

    setLoadingExtras(true);
    setExtrasError('');

    const results = await Promise.allSettled([
      notificationsApi.listNotifications({ limit: 5 }, { signal }),
      parentApi.listOnlineClasses({ upcoming: true, limit: 6 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    const anyFulfilled = results.some((r) => r.status === 'fulfilled');

    if (!anyFulfilled && nonCanceledFailures.length > 0) {
      setExtrasError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات لوحة متابعة الأبناء.'
        )
      );
      setLoadingExtras(false);
      return;
    }

    const [notifRes, onlineRes] = results;

    if (notifRes.status === 'fulfilled') {
      setNotifications(notifRes.value.notifications);
      setUnreadCount(notifRes.value.unreadCount);
    }

    if (onlineRes.status === 'fulfilled') {
      setOnlineClasses(onlineRes.value);
    }

    setLoadingExtras(false);
  }, []);

  useEffect(() => {
    loadDashboardExtras();
    return () => {
      extrasAbortRef.current?.abort();
    };
  }, [loadDashboardExtras]);

  useEffect(() => {
    if (!childrenList.length) return undefined;
    const controller = new AbortController();
    const { signal } = controller;

    const loadActivePlans = async () => {
      const results = await Promise.allSettled(
        childrenList.map((child) =>
          parentApi.listChildRevisionPlans(
            child.studentId,
            { status: 'ACTIVE' },
            { signal }
          )
        )
      );
      if (signal.aborted) return;
      const map = {};
      results.forEach((res, index) => {
        const cid = String(childrenList[index].studentId);
        if (res.status === 'fulfilled') {
          map[cid] = res.value.find((p) => p.status === 'ACTIVE') || null;
        }
      });
      setPlansByChild(map);
    };

    loadActivePlans();
    return () => {
      controller.abort();
    };
  }, [childrenList]);

  const loading = loadingChildren || loadingExtras;
  const blockingError = childrenError || extrasError;

  const summaryStats = useMemo(() => {
    const scope = visibleChildren;
    const withAtt = scope.filter((c) => c.attendanceRate != null);
    const avgAtt =
      withAtt.length > 0
        ? (
            withAtt.reduce((sum, c) => sum + Number(c.attendanceRate), 0) / withAtt.length
          ).toFixed(1)
        : null;

    const withScore = scope.filter((c) => c.averageQuranScore != null);
    const avgScore =
      withScore.length > 0
        ? (
            withScore.reduce((sum, c) => sum + Number(c.averageQuranScore), 0) /
            withScore.length
          ).toFixed(1)
        : null;

    return { avgAtt, avgScore };
  }, [visibleChildren]);

  const scopedOnlineClasses = useMemo(() => {
    if (!selectedChild) return onlineClasses;
    const childGroupIds = new Set(
      (selectedChild.enrolledGroups || []).map((g) => String(g._id))
    );
    if (selectedChild.primaryGroupId) {
      childGroupIds.add(String(selectedChild.primaryGroupId));
    }
    return onlineClasses.filter((cls) =>
      childGroupIds.has(String(cls.groupId?._id || cls.groupId))
    );
  }, [onlineClasses, selectedChild]);

  const scopedNotifications = useMemo(() => {
    if (!selectedChild) return notifications;
    const firstName = selectedChild.fullName?.split(/\s+/)[0] || '';
    const matched = notifications.filter(
      (n) =>
        n.title?.includes(selectedChild.fullName) ||
        n.message?.includes(selectedChild.fullName) ||
        (firstName && (n.title?.includes(firstName) || n.message?.includes(firstName)))
    );
    return matched.length > 0 ? matched : notifications;
  }, [notifications, selectedChild]);

  const headerSubtitle = selectedChild
    ? `متابعة انتظام الحضور ومستوى الحفظ وخطة المراجعة المعتمدة لـ ${selectedChild.fullName}`
    : 'متابعة هادئة لانتظام الحضور، ومستوى الحفظ، وخطط المراجعة المعتمدة لأبنائك';

  if (blockingError && !loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="متابعة الأبناء والتقارير الدورية" subtitle={headerSubtitle} />
        <ErrorState
          message={blockingError}
          onRetry={() => {
            if (childrenError) refreshChildren();
            loadDashboardExtras();
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="متابعة الأبناء والتقارير الدورية" subtitle={headerSubtitle} />

      <ChildSwitcherBar />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="الأبناء المرتبطون بالحساب"
          value={childrenList.length}
          subtitle={
            selectedChild
              ? `المعروض حالياً: ${selectedChild.fullName}`
              : 'متابعة أسرية لحسابات الأبناء'
          }
          subtitleTone="emerald"
          icon={Heart}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="متوسط نسبة الحضور"
          value={summaryStats.avgAtt != null ? `${summaryStats.avgAtt}%` : '—'}
          ltrValue
          subtitle="حضور منتظم عبر الحلقات"
          icon={CheckCircle2}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="متوسط تقييم القرآن"
          value={summaryStats.avgScore != null ? `${summaryStats.avgScore} / 10` : '—'}
          ltrValue
          subtitle="تقييمات معتمدة من المعلم"
          icon={Award}
          tone="blue"
        />

        <StatCard
          loading={loading}
          title="التنبيهات غير المقروءة"
          value={unreadCount}
          subtitle="إشعارات الخطط والتقييمات"
          subtitleTone={unreadCount > 0 ? 'amber' : 'muted'}
          icon={Bell}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-ink">بطاقات متابعة الأبناء</h2>
            <Link
              to="/parent/evaluations"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
            >
              <span>التقييمات والسجل القرآني</span>
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
            </Link>
          </div>

          {loadingChildren ? (
            <CardListSkeleton rows={2} />
          ) : visibleChildren.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="لا يوجد أبناء مرتبطون بهذا الحساب حالياً"
              description="يرجى مراجعة إدارة الفرع لربط ملفات الأبناء بحسابك."
            />
          ) : (
            <div className="space-y-4">
              {visibleChildren.map((child) => (
                <ParentChildSummaryCard
                  key={child.studentId}
                  child={child}
                  detailedPlan={plansByChild[String(child.studentId)] || null}
                  onFocusChild={setSelectedChildId}
                />
              ))}
            </div>
          )}
        </section>

        <ParentSidebarFeedCards
          loading={loadingExtras}
          notifications={scopedNotifications}
          onlineClasses={scopedOnlineClasses}
          onLaunchClass={launchOnlineClass}
        />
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

export default ParentDashboard;
