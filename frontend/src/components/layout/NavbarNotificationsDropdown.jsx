import { Link } from 'react-router-dom';
import { ArrowLeft, Bell, CheckCheck } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatArabicDateTime } from '../../utils/formatters';

export const NavbarNotificationsDropdown = ({
  notifRef,
  open,
  onToggle,
  notifications = [],
  unreadCount = 0,
  markingAll = false,
  onMarkAllRead,
  onSelectNotification,
  allNotificationsPath,
  onClose,
}) => (
  <div className="relative" ref={notifRef}>
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-haspopup="menu"
      className="relative w-10 h-10 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] flex items-center justify-center text-[#475569] transition-colors"
      aria-label={`الإشعارات (${unreadCount} غير مقروءة)`}
    >
      <Bell className="w-[18px] h-[18px]" strokeWidth={1.65} />
      {unreadCount > 0 && (
        <span
          dir="ltr"
          className="absolute -top-1 -start-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>

    {open && (
      <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-[#E3EAE6] z-40 overflow-hidden">
        <div className="px-4 py-3 border-b border-[#E3EAE6] flex items-center justify-between bg-[#F8FAF9]">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-[#0F172A]">الإشعارات</span>
            {unreadCount > 0 && (
              <StatusBadge tone="amber">
                <span dir="ltr" className="inline-block tabular-nums">
                  {unreadCount}
                </span>{' '}
                غير مقروء
              </StatusBadge>
            )}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              disabled={markingAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E] disabled:opacity-50"
            >
              <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[#EBF0EE]">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#64748B]">
              لا توجد إشعارات جديدة حالياً.
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif._id}
                type="button"
                onClick={() => onSelectNotification(notif)}
                className={`w-full text-start px-4 py-3 hover:bg-[#F8FAF9] transition-colors flex items-start gap-3 ${
                  !notif.isRead ? 'bg-[#EAF7F2]/40' : 'bg-white'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                    !notif.isRead ? 'bg-[#0D7A5F]' : 'bg-[#CBD7D2]'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#0F172A] leading-snug">
                    {notif.title}
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5 leading-relaxed line-clamp-2">
                    {notif.message}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-1">
                    {formatArabicDateTime(notif.createdAt)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-[#E3EAE6] bg-[#F8FAF9]">
          <Link
            to={allNotificationsPath}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
          >
            <span>عرض جميع الإشعارات</span>
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
          </Link>
        </div>
      </div>
    )}
  </div>
);

export default NavbarNotificationsDropdown;
