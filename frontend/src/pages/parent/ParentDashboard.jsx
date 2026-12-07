import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  HeartHandshake,
  CheckCircle2,
  Award,
  Bell,
  Video,
  ExternalLink,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { formatArabicDateTime } from '../../utils/formatters';

export const ParentDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [onlineClasses, setOnlineClasses] = useState([]);

  const loadParentDashboard = useCallback(async () => {
    setLoading(true);
    const [childrenRes, notifRes, onlineRes] = await Promise.allSettled([
      axiosClient.get('/parents/me/children'),
      axiosClient.get('/notifications?limit=6'),
      axiosClient.get('/online-classes?upcoming=true&limit=4'),
    ]);

    if (childrenRes.status === 'fulfilled') {
      const list = Array.isArray(childrenRes.value.data?.data)
        ? childrenRes.value.data.data
        : [];
      setChildren(list);
      if (list.length > 0) {
        setSelectedChildId(list[0].studentId);
      }
    }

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

    setLoading(false);
  }, []);

  useEffect(() => {
    loadParentDashboard();
  }, [loadParentDashboard]);

  const summaryStats = useMemo(() => {
    const withAtt = children.filter((c) => c.attendanceRate != null);
    const avgAtt =
      withAtt.length > 0
        ? (
            withAtt.reduce((sum, c) => sum + Number(c.attendanceRate), 0) / withAtt.length
          ).toFixed(1)
        : null;

    const withScore = children.filter((c) => c.averageQuranScore != null);
    const avgScore =
      withScore.length > 0
        ? (
            withScore.reduce((sum, c) => sum + Number(c.averageQuranScore), 0) /
            withScore.length
          ).toFixed(1)
        : null;

    return { avgAtt, avgScore };
  }, [children]);

  const selectedChild =
    children.find((c) => c.studentId === selectedChildId) || children[0] || null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          متابعة الأبناء والتقارير الدورية
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          متابعة هادئة وموثقة لانتظام الحضور، ومستوى الحفظ، وخطط المراجعة الذكية لأبنائك
        </p>
      </div>

      {/* Multi-Child Switcher Strip */}
      {children.length > 1 && (
        <div className="flex items-center flex-wrap gap-2">
          {children.map((child) => {
            const active = child.studentId === selectedChild?.studentId;
            return (
              <button
                key={child.studentId}
                type="button"
                onClick={() => setSelectedChildId(child.studentId)}
                className={`px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all ${
                  active
                    ? 'bg-[#0D7A5F] text-white border-[#0D7A5F] shadow-2xs'
                    : 'bg-white text-slate-700 border-[#E6ECEA] hover:bg-[#EAF7F2]'
                }`}
              >
                {child.fullName}
              </button>
            );
          })}
        </div>
      )}

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="الأبناء المرتبطون بالحساب"
          value={children.length}
          subtitle="ارتباط موثق وفق نظام الولاية (<18)"
          subtitleTone="emerald"
          icon={HeartHandshake}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="متوسط نسبة الحضور"
          value={summaryStats.avgAtt != null ? `${summaryStats.avgAtt}%` : '—'}
          subtitle="حضور منتظم عبر الحلقات"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="متوسط تقييم القرآن المعتمد"
          value={summaryStats.avgScore != null ? `${summaryStats.avgScore} / 10` : '—'}
          subtitle="تقييمات معتمدة من المعلم"
          icon={Award}
          tone="blue"
        />
        <StatCard
          loading={loading}
          title="تنبيهات المتابعة غير المقروءة"
          value={unreadCount}
          subtitle="إشعارات الخطط والتقييمات"
          subtitleTone={unreadCount > 0 ? 'amber' : 'muted'}
          icon={Bell}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Linked Children Cards */}
        <section className="lg:col-span-7 bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              بطاقات متابعة الأبناء
            </h2>
            <StatusBadge tone="emerald">قراءة موثقة</StatusBadge>
          </div>

          {loading ? (
            <div className="h-44 rounded-xl bg-slate-100 animate-pulse" />
          ) : children.length === 0 ? (
            <EmptyState
              icon={HeartHandshake}
              title="لا يوجد أبناء مرتبطون بهذا الحساب حالياً"
              description="يرجى التواصل مع إدارة الفرع لربط ملف الطالب بحساب ولي الأمر."
            />
          ) : (
            <div className="space-y-4">
              {children.map((child) => {
                const plan = child.activeRevisionPlan;
                const planPct =
                  plan && plan.totalItems > 0
                    ? Math.round((plan.completedItems / plan.totalItems) * 100)
                    : 0;

                return (
                  <div
                    key={child.studentId}
                    className="rounded-2xl border border-[#E6ECEA] p-5 space-y-4 bg-[#F7F9F8]/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-[#0F172A]">{child.fullName}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          الحلقة الأساسية: {child.primaryGroup || 'غير مسكن بعد'}
                        </p>
                      </div>
                      <StatusBadge tone={child.isIndependent ? 'blue' : 'amber'}>
                        {child.isIndependent ? 'طالب مستقل (+18)' : 'تحت رعاية ولي الأمر (<18)'}
                      </StatusBadge>
                    </div>

                    <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-200/70">
                      <div className="rounded-xl bg-white border border-[#E6ECEA] p-3 text-center">
                        <p className="text-[11px] text-slate-500">نسبة الحضور</p>
                        <p className="text-base font-bold text-[#0D7A5F] tabular-nums mt-0.5">
                          {child.attendanceRate != null ? `${child.attendanceRate}%` : '—'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white border border-[#E6ECEA] p-3 text-center">
                        <p className="text-[11px] text-slate-500">متوسط الدرجات</p>
                        <p className="text-base font-bold text-[#0F172A] tabular-nums mt-0.5">
                          {child.averageQuranScore != null
                            ? `${child.averageQuranScore}/10`
                            : '—'}
                        </p>
                      </div>

                      <div className="rounded-xl bg-white border border-[#E6ECEA] p-3 text-center">
                        <p className="text-[11px] text-slate-500">خطة المراجعة</p>
                        <p className="text-base font-bold text-[#1D4ED8] tabular-nums mt-0.5">
                          {plan ? `${plan.completedItems}/${plan.totalItems}` : 'لا توجد'}
                        </p>
                      </div>
                    </div>

                    {plan && (
                      <div>
                        <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                          <span>تقدم خطة المراجعة الذكية النشطة</span>
                          <span className="font-bold text-[#0D7A5F] tabular-nums">
                            {planPct}%
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-200/70 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0D7A5F] rounded-full transition-all"
                            style={{ width: `${planPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Latest Family Notifications & Online Classes */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <h2 className="text-base font-bold text-[#0F172A] mb-4">أحدث تنبيهات الأسرة</h2>
            {loading ? (
              <div className="h-32 rounded-xl bg-slate-100 animate-pulse" />
            ) : notifications.length === 0 ? (
              <EmptyState icon={Bell} title="لا توجد تنبيهات مسجلة حالياً" />
            ) : (
              <div className="space-y-3">
                {notifications.slice(0, 4).map((n) => (
                  <div
                    key={n._id}
                    className="rounded-xl border border-[#E6ECEA] p-3.5 bg-[#F7F9F8]/50"
                  >
                    <p className="text-xs font-bold text-[#0F172A]">{n.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1.5">
                      {formatArabicDateTime(n.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {onlineClasses.length > 0 && (
            <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-bold text-[#0F172A]">الحصص المباشرة القادمة</h2>
                <Video className="w-4 h-4 text-[#0D7A5F]" />
              </div>
              <div className="space-y-2.5">
                {onlineClasses.map((cls) => (
                  <div
                    key={cls._id}
                    className="rounded-xl border border-[#E6ECEA] p-3.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F172A] truncate">{cls.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {formatArabicDateTime(cls.scheduledAt)}
                      </p>
                    </div>
                    <a
                      href={cls.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EAF7F2] text-[#0D7A5F] text-xs font-semibold shrink-0"
                    >
                      <span>الرابط</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default ParentDashboard;
