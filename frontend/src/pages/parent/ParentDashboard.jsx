import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Heart,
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
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import { getRpiPriorityMeta, getSurahArabicName } from '../../utils/quranSurahs';
import { formatArabicDateTime, getUserDisplayName } from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from './ParentPortalContext';

export const ParentDashboard = () => {
  const { user } = useAuth();
  const userDisplayName = getUserDisplayName(user);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();
  const {
    loadingChildren,
    childrenList,
    visibleChildren,
    selectedChild,
    setSelectedChildId,
  } = useParentPortal();

  const [loadingExtras, setLoadingExtras] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [plansByChild, setPlansByChild] = useState({});

  const loadDashboardExtras = useCallback(async () => {
    setLoadingExtras(true);
    const [notifRes, onlineRes] = await Promise.allSettled([
      axiosClient.get('/notifications?limit=5'),
      axiosClient.get('/online-classes?upcoming=true&limit=6'),
    ]);

    if (notifRes.status === 'fulfilled') {
      const payload = notifRes.value.data?.data;
      setNotifications(Array.isArray(payload?.notifications) ? payload.notifications : []);
      setUnreadCount(Number(payload?.unreadCount) || 0);
    }

    if (onlineRes.status === 'fulfilled') {
      setOnlineClasses(
        Array.isArray(onlineRes.value.data?.data) ? onlineRes.value.data.data : []
      );
    }

    setLoadingExtras(false);
  }, []);

  useEffect(() => {
    loadDashboardExtras();
  }, [loadDashboardExtras]);

  useEffect(() => {
    if (!childrenList.length) return;
    let active = true;

    const loadActivePlans = async () => {
      const results = await Promise.allSettled(
        childrenList.map((child) =>
          axiosClient.get(`/students/${child.studentId}/revision-plans?status=ACTIVE`)
        )
      );
      if (!active) return;
      const map = {};
      results.forEach((res, index) => {
        const cid = String(childrenList[index].studentId);
        if (res.status === 'fulfilled') {
          const list = Array.isArray(res.value.data?.data) ? res.value.data.data : [];
          map[cid] = list.find((p) => p.status === 'ACTIVE') || null;
        }
      });
      setPlansByChild(map);
    };

    loadActivePlans();
    return () => {
      active = false;
    };
  }, [childrenList]);

  const loading = loadingChildren || loadingExtras;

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

  return (
    <div className="space-y-6">
      <PageHeader
        title="متابعة الأبناء والتقارير الدورية"
        subtitle={
          selectedChild
            ? `متابعة انتظام الحضور ومستوى الحفظ وخطة المراجعة المعتمدة لـ ${selectedChild.fullName}`
            : 'متابعة هادئة لانتظام الحضور، ومستوى الحفظ، وخطط المراجعة المعتمدة لأبنائك'
        }
      />

      <ChildSwitcherBar />

      {/* Top 4 KPI Cards matched to 171819.png */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="الأبناء المرتبطون بالحساب"
          value={childrenList.length}
          subtitle={
            selectedChild ? `المعروض حالياً: ${selectedChild.fullName}` : 'متابعة أسرية لحسابات الأبناء'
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

      {/* Main 2-Column Split matched to 171819.png */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column (7 cols): Linked Children Cards + Read-Only Active Plan Preview */}
        <section className="lg:col-span-7 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">بطاقات متابعة الأبناء</h2>
            <Link
              to="/parent/evaluations"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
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
              {visibleChildren.map((child) => {
                const plan = child.activeRevisionPlan;
                const detailedPlan = plansByChild[String(child.studentId)] || null;
                const planPercent =
                  plan && plan.totalItems > 0
                    ? Math.round((plan.completedItems / plan.totalItems) * 100)
                    : 0;

                return (
                  <article
                    key={child.studentId}
                    className="rounded-2xl border border-[#E3EAE6] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div>
                        <h3 className="text-base font-bold text-[#0F172A]">{child.fullName}</h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {child.primaryGroup
                            ? `الحلقة الأساسية: ${child.primaryGroup}`
                            : 'بانتظار الإدراج في حلقة أساسية'}
                        </p>
                      </div>

                      <StatusBadge tone={child.isIndependent ? 'blue' : 'amber'}>
                        {child.isIndependent ? 'طالب مستقل' : 'بمتابعة ولي الأمر'}
                      </StatusBadge>
                    </div>

                    {/* 3 Inner Stat Boxes matched to 171819.png */}
                    <div className="grid grid-cols-3 gap-2.5 text-center">
                      <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
                        <p className="text-[11px] text-[#64748B]">نسبة الحضور</p>
                        <p className="text-sm font-bold text-[#0D7A5F] mt-1">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {child.attendanceRate != null ? `${child.attendanceRate}%` : '—'}
                          </span>
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
                        <p className="text-[11px] text-[#64748B]">متوسط الدرجات</p>
                        <p className="text-sm font-bold text-[#0F172A] mt-1">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {child.averageQuranScore != null
                              ? `${child.averageQuranScore} / 10`
                              : '—'}
                          </span>
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
                        <p className="text-[11px] text-[#64748B]">خطة المراجعة</p>
                        <p className="text-sm font-bold text-[#1D4ED8] mt-1">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {plan ? `${plan.completedItems} / ${plan.totalItems}` : '—'}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Active Plan Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#64748B]">تقدم خطة المراجعة النشطة</span>
                        <span className="font-bold text-[#0D7A5F]">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {plan ? `${planPercent}%` : 'لا توجد خطة نشطة'}
                          </span>
                        </span>
                      </div>
                      <ProgressBar value={plan ? planPercent : 0} max={100} size="md" />
                    </div>

                    {/* Strictly Read-Only Active Plan Items Preview */}
                    {detailedPlan?.items?.length > 0 && (
                      <div className="pt-2 border-t border-[#EBF0EE] space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                          <ClipboardCheck className="w-3.5 h-3.5 text-[#0D7A5F]" strokeWidth={1.65} />
                          <span>مقاطع الخطة النشطة الحالية</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {[...detailedPlan.items]
                            .sort(
                              (a, b) =>
                                (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
                            )
                            .slice(0, 4)
                            .map((item) => {
                              const prio = getRpiPriorityMeta(item.priorityIndex);
                              return (
                                <div
                                  key={item._id}
                                  className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] px-3 py-2 flex items-center justify-between gap-2"
                                >
                                  <span className="font-quran text-sm font-bold text-[#0F172A] truncate">
                                    {getSurahArabicName(item.surah)} (
                                    <span dir="ltr" className="inline-block tabular-nums font-sans text-xs">
                                      {item.startAyah}–{item.endAyah}
                                    </span>
                                    )
                                  </span>
                                  <StatusBadge tone={item.isCompleted ? 'emerald' : prio.tone}>
                                    {item.isCompleted ? 'مكتمل' : prio.label}
                                  </StatusBadge>
                                </div>
                              );
                            })}
                        </div>
                      </div>
                    )}

                    {/* Quick Child Action Links */}
                    <div className="pt-2 border-t border-[#EBF0EE] flex flex-wrap items-center justify-end gap-2">
                      <Link
                        to="/parent/attendance-assignments"
                        onClick={() => setSelectedChildId(String(child.studentId))}
                        className="px-3 py-1.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#475569] transition-colors"
                      >
                        الحضور والواجبات
                      </Link>
                      <Link
                        to="/parent/evaluations"
                        onClick={() => setSelectedChildId(String(child.studentId))}
                        className="px-3 py-1.5 rounded-xl bg-[#EAF7F2] hover:bg-[#DDF2E9] text-xs font-semibold text-[#0D7A5F] transition-colors"
                      >
                        التقييمات والسجل القرآني
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Left Column (5 cols): Latest Family Alerts + Upcoming Online Classes */}
        <div className="lg:col-span-5 space-y-5">
          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="text-base font-bold text-[#0F172A]">أحدث تنبيهات الأسرة</h2>
              <Link
                to="/parent/notifications"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
              >
                <span>عرض الكل</span>
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
              </Link>
            </div>

            {loadingExtras ? (
              <CardListSkeleton rows={2} />
            ) : scopedNotifications.length === 0 ? (
              <EmptyState
                icon={Bell}
                title="لا توجد تنبيهات جديدة"
                description="ستصلك هنا تنبيهات خطط المراجعة والتقييمات الدورية لأبنائك."
              />
            ) : (
              <div className="space-y-2.5">
                {scopedNotifications.slice(0, 3).map((notif) => (
                  <Link
                    key={notif._id}
                    to={`/parent/notifications?id=${notif._id}`}
                    className={`block rounded-xl border p-3.5 transition-colors ${
                      !notif.isRead
                        ? 'bg-[#EAF7F2]/35 border-[#CBEAD9] hover:bg-[#EAF7F2]/60'
                        : 'bg-[#F8FAF9] border-[#EBF0EE] hover:bg-white'
                    }`}
                  >
                    <p className="text-xs font-bold text-[#0F172A] leading-snug">{notif.title}</p>
                    <p className="text-xs text-[#475569] mt-1 leading-relaxed line-clamp-2">
                      {notif.message}
                    </p>
                    <p className="text-[11px] text-[#64748B] mt-1.5">
                      {formatArabicDateTime(notif.createdAt)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
                <h2 className="text-base font-bold text-[#0F172A]">الحصص المباشرة القادمة</h2>
              </div>
              <Link
                to="/parent/online-classes"
                className="text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
              >
                كل المواعيد
              </Link>
            </div>

            {loadingExtras ? (
              <CardListSkeleton rows={2} />
            ) : scopedOnlineClasses.length === 0 ? (
              <EmptyState
                icon={Video}
                title="لا توجد حصص مرئية قادمة"
                description="ستظهر هنا مواعيد الحصص المباشرة المجدولة لحلقات الأبناء."
              />
            ) : (
              <div className="space-y-2.5">
                {scopedOnlineClasses.slice(0, 3).map((cls) => (
                  <div
                    key={cls._id}
                    className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{cls.title}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                        {cls.groupId?.name || 'حلقة'} • {formatArabicDateTime(cls.scheduledAt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => launchOnlineClass(cls)}
                      className="px-3 py-1.5 rounded-xl border border-[#CBEAD9] bg-[#EAF7F2] hover:bg-[#DDF2E9] text-xs font-semibold text-[#0D7A5F] shrink-0 transition-colors"
                    >
                      فتح الرابط
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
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
