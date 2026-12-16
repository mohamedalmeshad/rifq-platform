import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { MasterDetailSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import {
  ROLE_HOME_PATHS,
  dispatchNotificationsUpdated,
  formatArabicDateTime,
  resolveArabicApiError,
} from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from '../parent/ParentPortalContext';

const inferCategory = (notif) => {
  const text = `${notif?.title || ''} ${notif?.message || ''}`;
  if (/خطة|مراجعة/.test(text)) {
    return { key: 'REVISION', label: 'خطة مراجعة' };
  }
  if (/تقييم|تلاوة|حفظ|تسميع|درجة/.test(text)) {
    return { key: 'EVALUATION', label: 'تقييم وسجل قرآني' };
  }
  if (/واجب|اختبار|تسليم/.test(text)) {
    return { key: 'ASSIGNMENT', label: 'واجبات' };
  }
  if (/حضور|غياب|تأخر/.test(text)) {
    return { key: 'ATTENDANCE', label: 'حضور' };
  }
  if (/حصّة|حصة|لقاء|مباشر/.test(text)) {
    return { key: 'ONLINE_CLASS', label: 'حصة مباشرة' };
  }
  return { key: 'GENERAL', label: 'تنبيه عام' };
};

const extractNotificationMetadata = (notif, matchedChildName = null) => {
  if (!notif) return [];
  const text = `${notif.title || ''} ${notif.message || ''}`;
  const items = [];

  if (matchedChildName) {
    items.push({ label: 'الطالب', value: matchedChildName, ltr: false });
  }

  const scoreMatch = text.match(/(\d+(?:\.\d+)?)\s*\/\s*10/);
  if (scoreMatch) {
    items.push({ label: 'الدرجة المسجلة', value: `${scoreMatch[1]} / 10`, ltr: true });
  }

  const percentMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  if (percentMatch) {
    items.push({ label: 'نسبة الحضور', value: `${percentMatch[1]}%`, ltr: true });
  }

  const surahCountMatch = text.match(/([٠-٩\d]+)\s*سور/);
  if (surahCountMatch) {
    items.push({ label: 'نطاق الخطة', value: `${surahCountMatch[1]} سور`, ltr: false });
  }

  const channels = Array.isArray(notif.deliveryChannels) ? notif.deliveryChannels : [];
  items.push({
    label: 'قناة الإشعار',
    value: channels.includes('PUSH') ? 'داخل المنصة وتنبيه فوري' : 'تنبيه داخل المنصة',
    ltr: false,
  });

  return items;
};

const resolveRoleCta = (categoryKey, role) => {
  if (role === 'STUDENT') {
    if (categoryKey === 'REVISION') {
      return { label: 'عرض خطة المراجعة النشطة', to: '/student/revision-plan' };
    }
    if (categoryKey === 'EVALUATION') {
      return {
        label: 'عرض التقييمات والسجل القرآني',
        to: '/student/classes-evaluations?tab=records',
      };
    }
    if (categoryKey === 'ASSIGNMENT') {
      return { label: 'عرض الواجبات والاختبارات', to: '/student/assignments' };
    }
    if (categoryKey === 'ATTENDANCE' || categoryKey === 'ONLINE_CLASS') {
      return { label: 'عرض الحصص وسجل الحضور', to: '/student/classes-evaluations' };
    }
    return { label: 'العودة إلى الرئيسية', to: '/student' };
  }

  if (role === 'PARENT') {
    if (categoryKey === 'REVISION' || categoryKey === 'EVALUATION') {
      return { label: 'عرض السجل القرآني والتقييمات', to: '/parent/evaluations' };
    }
    if (categoryKey === 'ASSIGNMENT' || categoryKey === 'ATTENDANCE') {
      return { label: 'عرض الحضور والواجبات', to: '/parent/attendance-assignments' };
    }
    if (categoryKey === 'ONLINE_CLASS') {
      return { label: 'عرض الحصص المباشرة', to: '/parent/online-classes' };
    }
    return { label: 'عرض متابعة الأبناء', to: '/parent' };
  }

  return {
    label: 'العودة إلى اللوحة الرئيسية',
    to: ROLE_HOME_PATHS[role] || '/',
  };
};

export const NotificationsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const parentCtx = useParentPortal();
  const [searchParams, setSearchParams] = useSearchParams();

  const isParent = user?.role === 'PARENT';
  const childrenList = useMemo(() => parentCtx?.childrenList || [], [parentCtx?.childrenList]);
  const selectedChild = parentCtx?.selectedChild || null;

  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL | UNREAD
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedNotifId, setSelectedNotifId] = useState(() => searchParams.get('id') || null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/notifications?limit=60');
      const payload = res.data?.data;
      const list = Array.isArray(payload?.notifications) ? payload.notifications : [];
      setNotifications(list);
      setUnreadCount(Number(payload?.unreadCount) || 0);
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر تحميل قائمة التنبيهات.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const findMatchedChildName = useCallback(
    (notif) => {
      if (!isParent || !childrenList.length) return null;
      const text = `${notif?.title || ''} ${notif?.message || ''}`;
      for (const child of childrenList) {
        const firstName = child.fullName?.split(/\s+/)[0] || '';
        if (
          (child.fullName && text.includes(child.fullName)) ||
          (firstName.length >= 3 && text.includes(firstName))
        ) {
          return child.fullName;
        }
      }
      return null;
    },
    [childrenList, isParent]
  );

  const enrichedNotifications = useMemo(
    () =>
      notifications.map((notif) => ({
        ...notif,
        category: inferCategory(notif),
        matchedChildName: findMatchedChildName(notif),
      })),
    [findMatchedChildName, notifications]
  );

  const childScopedNotifications = useMemo(() => {
    if (!isParent || !selectedChild) return enrichedNotifications;
    const firstName = selectedChild.fullName?.split(/\s+/)[0] || '';
    return enrichedNotifications.filter((n) => {
      const text = `${n.title || ''} ${n.message || ''}`;
      const mentionsSelected =
        text.includes(selectedChild.fullName) ||
        (firstName.length >= 3 && text.includes(firstName));
      const mentionsNoSpecificChild = !n.matchedChildName;
      return mentionsSelected || mentionsNoSpecificChild;
    });
  }, [enrichedNotifications, isParent, selectedChild]);

  const filteredNotifications = useMemo(() => {
    return childScopedNotifications.filter((n) => {
      if (statusFilter === 'UNREAD' && n.isRead) return false;
      if (categoryFilter !== 'ALL' && n.category.key !== categoryFilter) return false;
      return true;
    });
  }, [categoryFilter, childScopedNotifications, statusFilter]);

  const scopedUnreadCount = useMemo(
    () => childScopedNotifications.filter((n) => !n.isRead).length,
    [childScopedNotifications]
  );

  const markSingleRead = useCallback(async (notif) => {
    if (!notif || notif.isRead) return;
    try {
      await axiosClient.patch(`/notifications/${notif._id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item._id === notif._id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      dispatchNotificationsUpdated();
    } catch {
      // Keep selection smooth even if read request fails
    }
  }, []);

  useEffect(() => {
    if (!filteredNotifications.length) {
      setSelectedNotifId(null);
      return;
    }

    const queryId = searchParams.get('id');
    if (queryId) {
      const fromQuery = filteredNotifications.find((n) => String(n._id) === String(queryId));
      if (fromQuery) {
        setSelectedNotifId(fromQuery._id);
        if (!fromQuery.isRead) {
          markSingleRead(fromQuery);
        }
        return;
      }
    }

    const exists = filteredNotifications.some(
      (n) => String(n._id) === String(selectedNotifId)
    );
    if (!exists) {
      setSelectedNotifId(filteredNotifications[0]._id);
    }
  }, [filteredNotifications, markSingleRead, searchParams, selectedNotifId]);

  const selectedNotification = useMemo(
    () =>
      filteredNotifications.find((n) => String(n._id) === String(selectedNotifId)) ||
      filteredNotifications[0] ||
      null,
    [filteredNotifications, selectedNotifId]
  );

  const handleSelectNotification = (notif) => {
    setSelectedNotifId(notif._id);
    if (searchParams.has('id')) {
      const next = new URLSearchParams(searchParams);
      next.delete('id');
      setSearchParams(next, { replace: true });
    }
    if (!notif.isRead) {
      markSingleRead(notif);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await axiosClient.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      dispatchNotificationsUpdated();
      toast.success('تم تحديد جميع التنبيهات كمقروءة.');
    } catch (err) {
      toast.error(resolveArabicApiError(err));
    } finally {
      setMarkingAll(false);
    }
  };

  const selectedMetadata = useMemo(
    () =>
      extractNotificationMetadata(
        selectedNotification,
        selectedNotification?.matchedChildName
      ),
    [selectedNotification]
  );

  const selectedCta = useMemo(
    () => resolveRoleCta(selectedNotification?.category?.key, user?.role),
    [selectedNotification?.category?.key, user?.role]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={isParent ? 'تنبيهات الأسرة' : 'مركز الإشعارات'}
        subtitle={
          isParent
            ? selectedChild
              ? `آخر التحديثات الدراسية لـ ${selectedChild.fullName}`
              : 'آخر التحديثات الدراسية وتنبيهات الخطط والتقييمات لأبنائك'
            : 'متابعة تنبيهات الخطط، التقييمات، وتحديثات الحلقات في مكان واحد'
        }
      />

      {isParent && <ChildSwitcherBar />}

      {/* Filter & Mark-All Action Bar matched to 171931.png */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2.5">
          <FilterPills
            variant="soft"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'ALL', label: 'الكل', count: childScopedNotifications.length },
              { value: 'UNREAD', label: 'غير المقروءة', count: scopedUnreadCount },
            ]}
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="تصفية حسب نوع التنبيه"
            className="px-3.5 py-2 rounded-xl border border-[#E3EAE6] bg-white text-xs font-medium text-[#475569] focus:outline-none focus:border-[#0D7A5F]"
          >
            <option value="ALL">كل الأنواع</option>
            <option value="REVISION">خطط المراجعة</option>
            <option value="EVALUATION">التقييمات والسجل القرآني</option>
            <option value="ASSIGNMENT">الواجبات</option>
            <option value="ATTENDANCE">الحضور</option>
            <option value="ONLINE_CLASS">الحصص المباشرة</option>
            <option value="GENERAL">تنبيهات عامة</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleMarkAllRead}
          disabled={markingAll || unreadCount === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#0F172A] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          {markingAll ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
          ) : (
            <CheckCheck className="w-3.5 h-3.5 text-[#0D7A5F]" strokeWidth={1.65} />
          )}
          <span>تحديد الكل كمقروء</span>
        </button>
      </div>

      {/* Master-Detail Split matched to 171931.png */}
      {loading ? (
        <MasterDetailSkeleton />
      ) : filteredNotifications.length === 0 ? (
        <div className="bg-white border border-[#E3EAE6] rounded-2xl p-8">
          <EmptyState
            icon={Bell}
            title="لا توجد تنبيهات مطابقة حالياً"
            description="جرّب تغيير خيارات التصفية لعرض بقية التنبيهات المسجلة."
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Right Column (7 cols): Master Notifications List */}
          <section className="lg:col-span-7 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F172A]">آخر التنبيهات</h2>
              <span className="text-xs font-semibold text-[#B45309]">
                <span dir="ltr" className="inline-block tabular-nums">
                  {scopedUnreadCount}
                </span>{' '}
                غير مقروءة
              </span>
            </div>

            <div className="space-y-2.5">
              {filteredNotifications.map((notif) => {
                const isSelected = String(selectedNotification?._id) === String(notif._id);

                return (
                  <button
                    key={notif._id}
                    type="button"
                    onClick={() => handleSelectNotification(notif)}
                    className={`w-full text-start rounded-xl border p-4 transition-colors flex items-start justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#DDF2E9] border-[#0D7A5F]'
                        : 'bg-white border-[#E3EAE6] hover:bg-[#F8FAF9]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug">
                        {notif.title}
                      </p>
                      <p className="text-xs text-[#64748B] mt-1">
                        {notif.matchedChildName
                          ? `${notif.matchedChildName} • ${notif.category.label}`
                          : notif.category.label}
                      </p>
                    </div>

                    <div className="text-end shrink-0">
                      <p
                        className={`text-xs font-bold ${
                          notif.isRead ? 'text-[#64748B]' : 'text-[#B45309]'
                        }`}
                      >
                        {notif.isRead ? 'مقروء' : 'غير مقروء'}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        {formatArabicDateTime(notif.createdAt)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Left Column (5 cols): Sticky Notification Detail Panel matched to 171931.png */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F172A]">تفاصيل التنبيه</h2>
              {selectedNotification && (
                <StatusBadge tone={selectedNotification.isRead ? 'slate' : 'amber'}>
                  {selectedNotification.isRead ? 'مقروء' : 'غير مقروء'}
                </StatusBadge>
              )}
            </div>

            {selectedNotification && (
              <>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
                    {selectedNotification.title}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-1">
                    {selectedNotification.matchedChildName
                      ? `${selectedNotification.matchedChildName} • `
                      : ''}
                    {formatArabicDateTime(selectedNotification.createdAt)}
                  </p>
                </div>

                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  {selectedNotification.message}
                </p>

                {selectedMetadata.length > 0 && (
                  <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F172A]">
                        {selectedNotification.category.label}
                      </span>
                      <span className="text-[11px] font-semibold text-[#0D7A5F]">ملخص التنبيه</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#E3EAE6]">
                      {selectedMetadata.map((meta, idx) => (
                        <div key={idx}>
                          <p className="text-[11px] text-[#64748B]">{meta.label}</p>
                          <p className="text-xs font-bold text-[#0F172A] mt-0.5">
                            {meta.ltr ? (
                              <span dir="ltr" className="inline-block tabular-nums text-[#0D7A5F]">
                                {meta.value}
                              </span>
                            ) : (
                              meta.value
                            )}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Link
                  to={selectedCta.to}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold flex items-center justify-center transition-colors"
                >
                  {selectedCta.label}
                </Link>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
