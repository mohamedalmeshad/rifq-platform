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
      className="relative w-10 h-10 rounded-xl border border-hairline bg-surface hover:bg-canvas flex items-center justify-center text-ink-muted hover:text-ink transition-colors duration-150"
      aria-label={`الإشعارات (${unreadCount} غير مقروءة)`}
    >
      <Bell className="w-[18px] h-[18px]" strokeWidth={1.65} />
      {unreadCount > 0 && (
        <span
          dir="ltr"
          className="absolute -top-1 -start-1 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-ivory text-[10px] font-semibold flex items-center justify-center tabular-nums"
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </span>
      )}
    </button>

    {open && (
      <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-xl bg-surface border border-hairline z-40 overflow-hidden animate-fade-slide">
        <div className="px-4 py-3 border-b border-hairline flex items-center justify-between bg-canvas">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-ink">الإشعارات</span>
            {unreadCount > 0 && (
              <StatusBadge tone="warning">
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
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover disabled:opacity-50 transition-colors duration-150"
            >
              <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-hairline-subtle">
          {notifications.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-muted">
              لا توجد إشعارات جديدة حالياً.
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif._id}
                type="button"
                onClick={() => onSelectNotification(notif)}
                className={`w-full text-start px-4 py-3 hover:bg-canvas transition-colors duration-150 flex items-start gap-3 ${!notif.isRead ? 'bg-brand-soft/60' : 'bg-surface'
                  }`}
              >
                <span
                  className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!notif.isRead ? 'bg-brand' : 'bg-hairline'
                    }`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-ink leading-snug">{notif.title}</p>
                  <p className="text-xs text-ink-muted mt-0.5 leading-relaxed line-clamp-2">
                    {notif.message}
                  </p>
                  <p className="text-[11px] text-ink-muted mt-1">
                    {formatArabicDateTime(notif.createdAt)}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-hairline bg-canvas">
          <Link
            to={allNotificationsPath}
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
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
