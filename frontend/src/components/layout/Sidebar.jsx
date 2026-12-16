import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { notificationsApi } from '../../api/notificationsApi';
import { useAuth } from '../../context/AuthContext';
import { PORTAL_CONFIG } from '../../config/navigationConfig';
import { NOTIFICATIONS_UPDATED_EVENT } from '../../utils/formatters';
import rifqLogo from '../../assets/rifq_logo.svg';

export const Sidebar = ({ mobileOpen, onCloseMobile }) => {
  const { user } = useAuth();
  const roleConfig = PORTAL_CONFIG[user?.role] || PORTAL_CONFIG.STUDENT;
  const [unreadCount, setUnreadCount] = useState(0);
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
    return () => {
      abortRef.current?.abort();
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, loadUnreadCount);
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
    <div className="h-full flex flex-col justify-between bg-white border-e border-[#E3EAE6] w-[268px] select-none relative overflow-hidden">
      <div className="relative z-10">
        <div className="h-[76px] px-5 flex items-center justify-between border-b border-[#E3EAE6]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#EAF7F2] border border-[#CBEAD9] p-1.5 flex items-center justify-center shrink-0">
              <img src={rifqLogo} alt="شعار منصة رفق" className="w-full h-full object-contain" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#0F172A] leading-tight">منصة رفق</h1>
              <p className="text-xs text-[#64748B] mt-0.5">
                {roleConfig.brandSubtitle || 'نور الوحي'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-2 rounded-xl text-[#64748B] hover:text-[#0F172A] hover:bg-[#F3F6F5]"
            aria-label="إغلاق القائمة الجانبية"
          >
            <X className="w-5 h-5" strokeWidth={1.65} />
          </button>
        </div>

        <div className="px-5 pt-5 pb-2">
          <p className="text-xs font-semibold text-[#64748B]">{roleConfig.portalLabel}</p>
        </div>

        <nav className="px-3.5 space-y-1" aria-label={roleConfig.portalLabel}>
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
                  `group relative flex items-center justify-between gap-2.5 px-3.5 py-3 rounded-xl text-sm transition-colors ${
                    isActive
                      ? 'bg-[#EAF7F2] text-[#0D7A5F] font-semibold before:content-[""] before:absolute before:inset-y-2 before:start-0 before:w-1 before:rounded-full before:bg-[#0D7A5F]'
                      : 'text-[#475569] hover:bg-[#F8FAF9] hover:text-[#0F172A] font-medium'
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
                    className="inline-block tabular-nums px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FFF8EB] text-[#B45309] border border-[#F5DEC0] shrink-0"
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="relative z-10 p-5 pointer-events-none select-none">
        <img
          src={rifqLogo}
          alt=""
          aria-hidden="true"
          className="w-28 h-28 object-contain opacity-[0.035] mx-auto"
        />
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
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
