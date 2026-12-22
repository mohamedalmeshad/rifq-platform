import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { notificationsApi } from '../../api/notificationsApi';
import { getCachedQueryData, subscribeQueryCache } from '../../cache/queryCache';
import { useAuth } from '../../context/AuthContext';
import { PORTAL_CONFIG } from '../../config/navigationConfig';
import { NOTIFICATIONS_UPDATED_EVENT } from '../../utils/formatters';
import rifqLogo from '../../assets/rifq_logo.svg';

const readCachedUnreadCount = () => {
  const cached = getCachedQueryData('/notifications', { limit: 1 });
  return Number(cached?.data?.unreadCount) || 0;
};

export const Sidebar = ({ mobileOpen, onCloseMobile }) => {
  const { user } = useAuth();
  const roleConfig = PORTAL_CONFIG[user?.role] || PORTAL_CONFIG.STUDENT;
  const [unreadCount, setUnreadCount] = useState(() => readCachedUnreadCount());
  const abortRef = useRef(null);

  const loadUnreadCount = useCallback(async () => {
    abortRef.current?.abort();
    if (!user) return;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const payload = await notificationsApi.listNotifications(
        { limit: 1 },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setUnreadCount(payload.unreadCount);
    } catch (err) {
      if (isRequestCanceled(err)) return;
    }
  }, [user]);

  useEffect(() => {
    loadUnreadCount();
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, loadUnreadCount);

    const unsubscribe = subscribeQueryCache((event) => {
      if (event.type === 'revalidate' && event.path === '/notifications') {
        const nextUnread = Number(event.data?.data?.unreadCount);
        if (Number.isFinite(nextUnread)) {
          setUnreadCount(nextUnread);
        }
      }
    });

    return () => {
      abortRef.current?.abort();
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, loadUnreadCount);
      unsubscribe();
    };
  }, [loadUnreadCount]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape') onCloseMobile?.();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [mobileOpen, onCloseMobile]);

  const sidebarContent = (
    <div className="h-full flex flex-col bg-surface border-e border-hairline w-[272px] select-none">
      <div className="h-[72px] px-5 flex items-center justify-between border-b border-hairline shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-surface border border-hairline p-1.5 flex items-center justify-center shrink-0">
            <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0 flex flex-col justify-center">
            <h1 className="text-xl font-bold text-brand leading-tight truncate">
              رفق
            </h1>
            <p className="text-[11px] text-ink-muted leading-snug mt-0.5 truncate">
              منصة الحلقات القرآنية
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors duration-150"
          aria-label="إغلاق القائمة الجانبية"
        >
          <X className="w-5 h-5" strokeWidth={1.65} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-5">
        <div className="px-5 pb-2.5 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rotate-45 bg-brass shrink-0" aria-hidden="true" />
          <p className="text-xs font-medium text-ink-muted">{roleConfig.portalLabel}</p>
        </div>

        <nav className="px-3 space-y-1" aria-label={roleConfig.portalLabel}>
          {roleConfig.items.map((item) => {
            const Icon = item.icon;
            const showUnreadBadge = item.isNotificationLink && unreadCount > 0;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={Boolean(item.exact)}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group relative flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm transition-colors duration-150 ${
                    isActive
                      ? 'bg-brand-soft text-brand font-semibold before:content-[""] before:absolute before:inset-y-2 before:start-0 before:w-[3px] before:rounded-full before:bg-brand'
                      : 'text-ink-muted hover:bg-canvas hover:text-ink font-medium'
                  }`
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={1.65} />
                  <span className="truncate">{item.label}</span>
                </div>

                {showUnreadBadge && (
                  <span
                    dir="ltr"
                    className="inline-block tabular-nums px-2 py-0.5 rounded-full text-[11px] font-semibold bg-status-warning-bg text-status-warning border border-status-warning-border shrink-0"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-ink/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
