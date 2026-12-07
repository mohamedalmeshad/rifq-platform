import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Menu,
  Bell,
  Volume2,
  LogOut,
  CheckCheck,
  ChevronDown,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { useAccessibility } from '../../context/AccessibilityContext';
import { StatusBadge } from '../common/StatusBadge';
import {
  ROLE_ARABIC_LABELS,
  formatArabicDateTime,
  getUserDisplayName,
  getUserInitials,
} from '../../utils/formatters';

export const Navbar = ({ onOpenMobileMenu }) => {
  const navigate = useNavigate();
  const { user, studentMeta, branchMeta, logout } = useAuth();
  const { isLargeFont, toggleFontScale } = useAccessibility();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [audioHintOpen, setAudioHintOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await axiosClient.get('/notifications?limit=5');
      const payload = res.data?.data;
      setNotifications(Array.isArray(payload?.notifications) ? payload.notifications : []);
      setUnreadCount(Number(payload?.unreadCount) || 0);
    } catch {
      // Keep UI resilient if notifications fail silently
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await axiosClient.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Non-fatal
    } finally {
      setMarkingAll(false);
    }
  };

  const handleMarkOneRead = async (notif) => {
    if (notif.isRead) return;
    try {
      await axiosClient.patch(`/notifications/${notif._id}/read`);
      setNotifications((prev) =>
        prev.map((item) => (item._id === notif._id ? { ...item, isRead: true } : item))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch {
      // Non-fatal
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const displayName = getUserDisplayName(user);
  const initials = getUserInitials(user);

  const getRolePill = () => {
    if (user?.role === 'STUDENT') {
      if (studentMeta && studentMeta.isIndependent === false) {
        return { text: 'بمتابعة ولي الأمر (<18)', tone: 'amber' };
      }
      return { text: 'طالب مستقل (+18)', tone: 'blue' };
    }
    if (user?.role === 'TEACHER') {
      return { text: 'معلم ومُراجع الحلقات', tone: 'emerald' };
    }
    if (user?.role === 'MANAGER') {
      return {
        text: branchMeta?.name ? `مدير ${branchMeta.name}` : 'مدير الفرع',
        tone: 'emerald',
      };
    }
    if (user?.role === 'PARENT') {
      return { text: 'ولي أمر معتمد', tone: 'blue' };
    }
    return { text: ROLE_ARABIC_LABELS[user?.role] || 'مستخدم', tone: 'emerald' };
  };

  const getContextualSubtitle = () => {
    if (user?.role === 'STUDENT') {
      const primaryGroupName = studentMeta?.primaryGroupId?.name;
      const secondaryCount = studentMeta?.secondaryGroupIds?.length || 0;
      if (primaryGroupName) {
        return secondaryCount > 0
          ? `${primaryGroupName} • +${secondaryCount} مسار إضافي`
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
    <header className="min-h-[76px] bg-white border-b border-[#E6ECEA] px-4 sm:px-7 py-3 flex items-center justify-between gap-4 sticky top-0 z-30">
      {/* Start (Right in RTL): Mobile Menu + Greeting + Role/Status Pill */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2.5 rounded-xl border border-[#E6ECEA] text-slate-600 hover:bg-slate-50"
          aria-label="فتح القائمة الجانبية"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center flex-wrap gap-2.5">
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A] truncate">
              مرحباً، {displayName}
            </h2>
            <StatusBadge tone={rolePill.tone}>{rolePill.text}</StatusBadge>
          </div>
          <p className="text-xs text-slate-500 truncate mt-0.5">{getContextualSubtitle()}</p>
        </div>
      </div>

      {/* End (Left in RTL): Accessibility Pill + Notification Bell + User Avatar */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Accessibility Pill (إتاحة الوصول) */}
        <div className="relative hidden sm:flex items-center gap-2 rounded-2xl border border-[#E6ECEA] bg-white px-3 py-1.5 shadow-2xs">
          <span className="text-xs font-semibold text-slate-700 pe-1">إتاحة الوصول</span>
          <button
            type="button"
            onClick={toggleFontScale}
            title={isLargeFont ? 'إرجاع حجم الخط للوضع القياسي' : 'تكبير حجم النصوص القرآنية والواجهة'}
            aria-pressed={isLargeFont}
            className={`px-2 py-1 rounded-lg text-xs font-bold transition-colors ${
              isLargeFont
                ? 'bg-[#0D7A5F] text-white'
                : 'bg-[#EAF7F2] text-[#0D7A5F] hover:bg-[#d5efe5]'
            }`}
          >
            Aa
          </button>
          <button
            type="button"
            onClick={() => setAudioHintOpen((prev) => !prev)}
            title="النطق باللمس والتوجيه الصوتي (قريباً في المرحلة 3)"
            className="p-1.5 rounded-lg text-[#0D7A5F] hover:bg-[#EAF7F2] transition-colors"
            aria-label="ميزة النطق باللمس"
          >
            <Volume2 className="w-4 h-4" />
          </button>

          {audioHintOpen && (
            <div className="absolute top-full end-0 mt-2 w-64 rounded-xl bg-white border border-[#E6ECEA] shadow-lg p-3 text-xs text-slate-600 z-40 animate-fade-slide">
              <p className="font-bold text-[#0D7A5F] mb-1">النطق باللمس (Tap-to-Listen)</p>
              <p className="leading-relaxed">
                سيتوفر الاستماع الفوري للآيات والتوجيه الصوتي لذوي البصيرة في المرحلة ٣ (Tilawa AI).
              </p>
            </div>
          )}
        </div>

        {/* Live Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              if (!notifOpen) fetchNotifications();
            }}
            className="relative w-10 h-10 rounded-xl border border-[#E6ECEA] bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
            aria-label={`الإشعارات (${unreadCount} غير مقروءة)`}
          >
            <Bell className="w-[18px] h-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -start-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount > 9 ? '+9' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-[#E6ECEA] shadow-xl z-40 overflow-hidden animate-fade-slide">
              <div className="px-4 py-3 border-b border-[#E6ECEA] flex items-center justify-between bg-[#F7F9F8]">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#0F172A]">الإشعارات</span>
                  {unreadCount > 0 && (
                    <StatusBadge tone="emerald">{unreadCount} جديد</StatusBadge>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    disabled={markingAll}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#064E3B] disabled:opacity-50"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>تحديد الكل كمقروء</span>
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    لا توجد إشعارات جديدة حالياً.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <button
                      key={notif._id}
                      type="button"
                      onClick={() => handleMarkOneRead(notif)}
                      className={`w-full text-start px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-3 ${
                        !notif.isRead ? 'bg-[#EAF7F2]/35' : 'bg-white'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          !notif.isRead ? 'bg-[#0D7A5F]' : 'bg-slate-200'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#0F172A] leading-snug">
                          {notif.title}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                          {notif.message}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">
                          {formatArabicDateTime(notif.createdAt)}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Avatar Menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setUserMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 p-1 pe-2.5 rounded-2xl border border-[#E6ECEA] bg-white hover:bg-slate-50 transition-colors"
            aria-label="قائمة الحساب الشخصي"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0D7A5F] to-[#064E3B] text-white text-xs font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
          </button>

          {userMenuOpen && (
            <div className="absolute end-0 mt-2 w-64 rounded-2xl bg-white border border-[#E6ECEA] shadow-xl p-2 z-40 animate-fade-slide">
              <div className="px-3 py-2.5 border-b border-slate-100">
                <p className="text-sm font-bold text-[#0F172A] truncate">{displayName}</p>
                <p dir="ltr" className="text-xs text-slate-500 truncate mt-0.5 text-start">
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
                <LogOut className="w-4 h-4 rtl:rotate-180" />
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
