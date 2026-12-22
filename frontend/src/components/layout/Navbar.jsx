import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Volume2 } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { notificationsApi } from '../../api/notificationsApi';
import { getCachedQueryData, subscribeQueryCache } from '../../cache/queryCache';
import { useAuth } from '../../context/AuthContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import { StatusBadge } from '../common/StatusBadge';
import { NavbarNotificationsDropdown } from './NavbarNotificationsDropdown';
import {
  NOTIFICATIONS_UPDATED_EVENT,
  ROLE_ARABIC_LABELS,
  ROLE_NOTIFICATION_PATHS,
  dispatchNotificationsUpdated,
  getUserDisplayName,
  getUserInitials,
} from '../../utils/formatters';

const readCachedNavbarNotifications = () => {
  const cached = getCachedQueryData('/notifications', { limit: 5 });
  const payload = cached?.data;
  return {
    notifications: Array.isArray(payload?.notifications) ? payload.notifications : [],
    unreadCount: Number(payload?.unreadCount) || 0,
  };
};

export const Navbar = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { user, studentMeta, branchMeta, logout } = useAuth();
  const { isLargeFont, toggleFontScale } = useAccessibility();
  const abortRef = useRef(null);

  const [notifications, setNotifications] = useState(
    () => readCachedNavbarNotifications().notifications
  );
  const [unreadCount, setUnreadCount] = useState(
    () => readCachedNavbarNotifications().unreadCount
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [audioHintOpen, setAudioHintOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);
  const audioHintRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    abortRef.current?.abort();
    if (!user) return;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const payload = await notificationsApi.listNotifications(
        { limit: 5 },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setNotifications(payload.notifications);
      setUnreadCount(payload.unreadCount);
    } catch (err) {
      if (isRequestCanceled(err)) return;
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, fetchNotifications);

    const unsubscribe = subscribeQueryCache((event) => {
      if (event.type === 'revalidate' && event.path === '/notifications') {
        const payload = event.data?.data;
        if (Array.isArray(payload?.notifications)) {
          setNotifications(payload.notifications.slice(0, 5));
        }
        if (Number.isFinite(Number(payload?.unreadCount))) {
          setUnreadCount(Number(payload.unreadCount));
        }
      }
    });

    return () => {
      abortRef.current?.abort();
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, fetchNotifications);
      unsubscribe();
    };
  }, [fetchNotifications]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
      if (audioHintRef.current && !audioHintRef.current.contains(event.target)) {
        setAudioHintOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setNotifOpen(false);
        setUserMenuOpen(false);
        setAudioHintOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await notificationsApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      dispatchNotificationsUpdated();
    } catch {
      // Non-fatal
    } finally {
      setMarkingAll(false);
    }
  };

  const handleSelectNotification = async (notif) => {
    if (!notif.isRead) {
      try {
        await notificationsApi.markAsRead(notif._id);
        setNotifications((prev) =>
          prev.map((item) => (item._id === notif._id ? { ...item, isRead: true } : item))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
        dispatchNotificationsUpdated();
      } catch {
        // Non-fatal
      }
    }
    setNotifOpen(false);
    const notifPath = ROLE_NOTIFICATION_PATHS[user?.role] || '/student/notifications';
    navigate(`${notifPath}?id=${notif._id}`);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);
  const allNotificationsPath =
    ROLE_NOTIFICATION_PATHS[user?.role] || '/student/notifications';

  const getRolePill = () => {
    if (user?.role === 'STUDENT') {
      if (studentMeta && studentMeta.isIndependent === false) {
        return { text: 'بمتابعة ولي الأمر', tone: 'warning' };
      }
      return { text: 'طالب مستقل', tone: 'neutral' };
    }
    if (user?.role === 'TEACHER') {
      return { text: 'معلم الحلقات', tone: 'success' };
    }
    if (user?.role === 'MANAGER') {
      return {
        text: branchMeta?.name ? `مدير ${branchMeta.name}` : 'مدير الفرع',
        tone: 'success',
      };
    }
    if (user?.role === 'PARENT') {
      return { text: 'ولي أمر', tone: 'success' };
    }
    return { text: ROLE_ARABIC_LABELS[user?.role] || 'مستخدم', tone: 'neutral' };
  };

  const getContextualSubtitle = () => {
    if (user?.role === 'STUDENT') {
      const primaryGroupName = studentMeta?.primaryGroupId?.name;
      const secondaryNames = (studentMeta?.secondaryGroupIds || [])
        .map((g) => g?.name)
        .filter(Boolean);
      if (primaryGroupName) {
        return secondaryNames.length > 0
          ? `${primaryGroupName}، ${secondaryNames[0]}`
          : primaryGroupName;
      }
      return 'حفظ القرآن الكريم والتجويد التطبيقي';
    }
    if (user?.role === 'MANAGER' && branchMeta?.name) {
      return `${branchMeta.name} — إدارة الحلقات والطلاب`;
    }
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  };

  const rolePill = getRolePill();

  return (
    <header className="min-h-[72px] bg-surface border-b border-hairline px-4 sm:px-8 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-hairline text-ink-muted hover:text-ink hover:bg-canvas transition-colors duration-150"
          aria-label="فتح القائمة الجانبية"
        >
          <Menu className="w-5 h-5" strokeWidth={1.65} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2.5">
            <h2 className="text-base sm:text-lg font-bold text-ink truncate">
              مرحباً، {displayName}
            </h2>
            <StatusBadge tone={rolePill.tone}>{rolePill.text}</StatusBadge>
          </div>
          <p className="text-xs text-ink-muted truncate mt-0.5">{getContextualSubtitle()}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <div
          ref={audioHintRef}
          className="relative hidden sm:flex items-center gap-1 rounded-xl border border-hairline bg-surface px-2.5 py-1"
        >
          <span className="text-xs font-medium text-ink-muted pe-1.5">إتاحة الوصول</span>
          <button
            type="button"
            onClick={toggleFontScale}
            title={
              isLargeFont
                ? 'إرجاع حجم الخط للوضع القياسي'
                : 'تكبير حجم النصوص القرآنية والواجهة'
            }
            aria-label={
              isLargeFont
                ? 'إرجاع حجم الخط للوضع القياسي'
                : 'تكبير حجم النصوص القرآنية والواجهة'
            }
            aria-pressed={isLargeFont}
            className={`px-2 py-1 rounded-lg text-xs font-semibold transition-colors duration-150 ${isLargeFont
              ? 'bg-brand text-ivory'
              : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
              }`}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setAudioHintOpen((prev) => !prev)}
            title="التوجيه الصوتي والنطق باللمس"
            aria-expanded={audioHintOpen}
            className="p-1.5 rounded-lg text-ink-muted hover:text-brand hover:bg-brand-soft transition-colors duration-150"
            aria-label="التوجيه الصوتي والنطق باللمس"
          >
            <Volume2 className="w-4 h-4" strokeWidth={1.65} />
          </button>

          {audioHintOpen && (
            <div className="absolute top-full end-0 mt-2 w-64 rounded-xl bg-surface border border-hairline p-3.5 text-xs text-ink-muted z-40 animate-fade-slide">
              <p className="font-semibold text-ink mb-1">التوجيه الصوتي والنطق باللمس</p>
              <p className="leading-relaxed">
                ستتوفر ميزة الاستماع الفوري لتلاوة الآيات والتوجيه الصوتي الميسّر قريباً لدعم التعلّم السمعي.
              </p>
            </div>
          )}
        </div>

        <NavbarNotificationsDropdown
          notifRef={notifRef}
          open={notifOpen}
          onToggle={() => {
            setNotifOpen((prev) => !prev);
            if (!notifOpen) fetchNotifications();
          }}
          notifications={notifications}
          unreadCount={unreadCount}
          markingAll={markingAll}
          onMarkAllRead={handleMarkAllRead}
          onSelectNotification={handleSelectNotification}
          allNotificationsPath={allNotificationsPath}
          onClose={() => setNotifOpen(false)}
        />

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            aria-expanded={userMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 p-1 pe-2.5 rounded-xl border border-hairline bg-surface hover:bg-canvas transition-colors duration-150"
            aria-label="قائمة الحساب الشخصي"
          >
            <div className="w-8 h-8 rounded-lg bg-brand-soft border border-brand-border text-brand text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <ChevronDown
              className="w-3.5 h-3.5 text-ink-muted hidden sm:block"
              strokeWidth={1.65}
            />
          </button>

          {userMenuOpen && (
            <div className="absolute end-0 mt-2 w-64 rounded-xl bg-surface border border-hairline p-2 z-40 animate-fade-slide">
              <div className="px-3 py-2.5 border-b border-hairline-subtle">
                <p className="text-sm font-bold text-ink truncate">{displayName}</p>
                <p dir="ltr" className="text-xs text-ink-muted truncate mt-0.5 text-start">
                  {user?.email}
                </p>
                <div className="mt-2">
                  <StatusBadge tone="neutral">
                    {ROLE_ARABIC_LABELS[user?.role] || user?.role}
                  </StatusBadge>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full mt-1 px-3 py-2 rounded-lg text-xs font-semibold text-status-danger hover:bg-status-danger-bg flex items-center gap-2 transition-colors duration-150"
              >
                <LogOut className="w-4 h-4 rtl:rotate-180" strokeWidth={1.65} />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
