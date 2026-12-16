import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { notificationsApi } from '../../api/notificationsApi';
import { useAuth } from '../../context/AuthContext';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { MasterDetailSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import {
  dispatchNotificationsUpdated,
  resolveArabicApiError,
} from '../../utils/formatters';
import { ChildSwitcherBar, useParentPortal } from '../parent/ParentPortalContext';
import { inferCategory } from './notificationUtils';
import { NotificationListItem } from './NotificationListItem';
import { NotificationDetailPanel } from './NotificationDetailPanel';

export const NotificationsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const parentCtx = useParentPortal();
  const [searchParams, setSearchParams] = useSearchParams();
  const abortRef = useRef(null);

  const isParent = user?.role === 'PARENT';
  const childrenList = useMemo(
    () => parentCtx?.childrenList || [],
    [parentCtx?.childrenList]
  );
  const selectedChild = parentCtx?.selectedChild || null;

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [selectedNotifId, setSelectedNotifId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setLoadError('');

    try {
      const payload = await notificationsApi.listNotifications(
        { limit: 60 },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setNotifications(payload.notifications);
      setUnreadCount(payload.unreadCount);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setLoadError(resolveArabicApiError(err, 'تعذّر تحميل قائمة التنبيهات حالياً.'));
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    return () => {
      abortRef.current?.abort();
    };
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
      return mentionsSelected || !n.matchedChildName;
    });
  }, [enrichedNotifications, isParent, selectedChild]);

  const filteredNotifications = useMemo(
    () =>
      childScopedNotifications.filter((n) => {
        if (statusFilter === 'UNREAD' && n.isRead) return false;
        if (categoryFilter !== 'ALL' && n.category.key !== categoryFilter) return false;
        return true;
      }),
    [categoryFilter, childScopedNotifications, statusFilter]
  );

  const scopedUnreadCount = useMemo(
    () => childScopedNotifications.filter((n) => !n.isRead).length,
    [childScopedNotifications]
  );

  const markSingleRead = useCallback(async (notif) => {
    if (!notif || notif.isRead) return;
    try {
      await notificationsApi.markAsRead(notif._id);
      setNotifications((prev) =>
        prev.map((item) => (item._id === notif._id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      dispatchNotificationsUpdated();
    } catch {
      // Non-fatal if background read update fails
    }
  }, []);

  const queryNotifId = searchParams.get('id');

  const selectedNotification = useMemo(() => {
    if (!filteredNotifications.length) return null;
    if (queryNotifId) {
      const fromQuery = filteredNotifications.find(
        (n) => String(n._id) === String(queryNotifId)
      );
      if (fromQuery) return fromQuery;
    }
    if (selectedNotifId) {
      const explicit = filteredNotifications.find(
        (n) => String(n._id) === String(selectedNotifId)
      );
      if (explicit) return explicit;
    }
    return filteredNotifications[0];
  }, [filteredNotifications, queryNotifId, selectedNotifId]);

  useEffect(() => {
    if (!queryNotifId || !filteredNotifications.length) return;
    const fromQuery = filteredNotifications.find(
      (n) => String(n._id) === String(queryNotifId)
    );
    if (fromQuery && !fromQuery.isRead) {
      markSingleRead(fromQuery);
    }
  }, [filteredNotifications, markSingleRead, queryNotifId]);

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
      await notificationsApi.markAllAsRead();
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

  const pageTitle = isParent ? 'تنبيهات الأسرة' : 'مركز الإشعارات';
  const pageSubtitle = isParent
    ? selectedChild
      ? `آخر التحديثات الدراسية لـ ${selectedChild.fullName}`
      : 'آخر التحديثات الدراسية وتنبيهات الخطط والتقييمات لأبنائك'
    : 'متابعة تنبيهات الخطط، التقييمات، وتحديثات الحلقات في مكان واحد';

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader title={pageTitle} subtitle={pageSubtitle} />
        <ErrorState message={loadError} onRetry={loadNotifications} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={pageTitle} subtitle={pageSubtitle} />

      {isParent && <ChildSwitcherBar />}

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

          <div>
            <label htmlFor="notification-category-filter" className="sr-only">
              تصفية حسب نوع التنبيه
            </label>
            <select
              id="notification-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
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
              {filteredNotifications.map((notif) => (
                <NotificationListItem
                  key={notif._id}
                  notification={notif}
                  isSelected={String(selectedNotification?._id) === String(notif._id)}
                  onSelect={handleSelectNotification}
                />
              ))}
            </div>
          </section>

          <NotificationDetailPanel
            notification={selectedNotification}
            userRole={user?.role}
          />
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
