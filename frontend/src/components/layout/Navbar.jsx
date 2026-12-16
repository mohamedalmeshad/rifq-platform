import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, LogOut, Menu, Volume2 } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { notificationsApi } from '../../api/notificationsApi';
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

export const Navbar = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { user, studentMeta, branchMeta, logout } = useAuth();
  const { isLargeFont, toggleFontScale } = useAccessibility();
  const abortRef = useRef(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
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
    return () => {
      abortRef.current?.abort();
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, fetchNotifications);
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
        return { text: 'بمتابعة ولي الأمر', tone: 'amber' };
      }
      return { text: 'طالب مستقل', tone: 'blue' };
    }
    if (user?.role === 'TEACHER') {
      return { text: 'معلم الحلقات', tone: 'emerald' };
    }
    if (user?.role === 'MANAGER') {
      return {
        text: branchMeta?.name ? `مدير ${branchMeta.name}` : 'مدير الفرع',
        tone: 'emerald',
      };
    }
    if (user?.role === 'PARENT') {
      return { text: 'ولي أمر', tone: 'emerald' };
    }
    return { text: ROLE_ARABIC_LABELS[user?.role] || 'مستخدم', tone: 'emerald' };
  };

  const getContextualSubtitle = () => {
    if (user?.role === 'STUDENT') {
      const primaryGroupName = studentMeta?.primaryGroupId?.name;
      const secondaryNames = (studentMeta?.secondaryGroupIds || [])
        .map((g) => g?.name)
        .filter(Boolean);
      if (primaryGroupName) {
        return secondaryNames.length > 0
          ? `${primaryGroupName} • ${secondaryNames[0]}`
          : primaryGroupName;
      }
      return 'حفظ القرآن الكريم • التجويد التطبيقي';
    }
    if (user?.role === 'MANAGER' && branchMeta?.name) {
      return `${branchMeta.name} • إدارة الحلقات والطلاب`;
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
    <header className="min-h-[76px] bg-white border-b border-[#E3EAE6] px-4 sm:px-7 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2.5 rounded-xl border border-[#E3EAE6] text-[#475569] hover:bg-[#F8FAF9]"
          aria-label="فتح القائمة الجانبية"
        >
          <Menu className="w-5 h-5" strokeWidth={1.65} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2.5">
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] truncate">
              مرحباً، {displayName}
            </h2>
            <StatusBadge tone={rolePill.tone}>{rolePill.text}</StatusBadge>
          </div>
          <p className="text-xs text-[#64748B] truncate mt-0.5">{getContextualSubtitle()}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div
          ref={audioHintRef}
          className="relative hidden sm:flex items-center gap-2 rounded-2xl border border-[#E3EAE6] bg-white px-3 py-1.5"
        >
          <span className="text-xs font-semibold text-[#475569] pe-1">إتاحة الوصول</span>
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
            className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors ${
              isLargeFont
                ? 'bg-[#0D7A5F] text-white'
                : 'bg-[#EAF7F2] text-[#0D7A5F] hover:bg-[#DDF2E9]'
            }`}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setAudioHintOpen((prev) => !prev)}
            title="التوجيه الصوتي والنطق باللمس"
            aria-expanded={audioHintOpen}
            className="p-1.5 rounded-lg text-[#0D7A5F] hover:bg-[#EAF7F2] transition-colors"
            aria-label="التوجيه الصوتي والنطق باللمس"
          >
            <Volume2 className="w-4 h-4" strokeWidth={1.65} />
          </button>

          {audioHintOpen && (
            <div className="absolute top-full end-0 mt-2 w-64 rounded-xl bg-white border border-[#E3EAE6] p-3 text-xs text-[#475569] z-40">
              <p className="font-bold text-[#0D7A5F] mb-1">التوجيه الصوتي والنطق باللمس</p>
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
            className="flex items-center gap-2 p-1 pe-2.5 rounded-2xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] transition-colors"
            aria-label="قائمة الحساب الشخصي"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EAF7F2] border border-[#CBEAD9] text-[#0D7A5F] text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <ChevronDown
              className="w-3.5 h-3.5 text-[#64748B] hidden sm:block"
              strokeWidth={1.65}
            />
          </button>

          {userMenuOpen && (
            <div className="absolute end-0 mt-2 w-64 rounded-2xl bg-white border border-[#E3EAE6] p-2 z-40">
              <div className="px-3 py-2.5 border-b border-[#EBF0EE]">
                <p className="text-sm font-bold text-[#0F172A] truncate">{displayName}</p>
                <p dir="ltr" className="text-xs text-[#64748B] truncate mt-0.5 text-start">
                  {user?.email}
                </p>
                <div className="mt-2">
                  <StatusBadge tone="emerald">
                    {ROLE_ARABIC_LABELS[user?.role] || user?.role}
                  </StatusBadge>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full mt-1 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-2 transition-colors"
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
