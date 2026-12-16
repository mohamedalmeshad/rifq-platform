import { formatArabicDateTime } from '../../utils/formatters';

export const NotificationListItem = ({ notification, isSelected, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(notification)}
    aria-pressed={isSelected}
    className={`w-full text-start rounded-xl border p-4 transition-colors flex items-start justify-between gap-3 ${
      isSelected
        ? 'bg-[#DDF2E9] border-[#0D7A5F]'
        : 'bg-white border-[#E3EAE6] hover:bg-[#F8FAF9]'
    }`}
  >
    <div className="min-w-0 flex-1">
      <p className="text-xs sm:text-sm font-bold text-[#0F172A] leading-snug">
        {notification.title}
      </p>
      <p className="text-xs text-[#64748B] mt-1">
        {notification.matchedChildName
          ? `${notification.matchedChildName} • ${notification.category.label}`
          : notification.category.label}
      </p>
    </div>

    <div className="text-end shrink-0">
      <p
        className={`text-xs font-bold ${
          notification.isRead ? 'text-[#64748B]' : 'text-[#B45309]'
        }`}
      >
        {notification.isRead ? 'مقروء' : 'غير مقروء'}
      </p>
      <p className="text-[11px] text-[#64748B] mt-1">
        {formatArabicDateTime(notification.createdAt)}
      </p>
    </div>
  </button>
);

export default NotificationListItem;
