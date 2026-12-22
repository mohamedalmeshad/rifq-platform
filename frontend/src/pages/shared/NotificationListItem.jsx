import { formatArabicDateTime } from '../../utils/formatters';

export const NotificationListItem = ({ notification, isSelected, onSelect }) => (
  <button
    type="button"
    onClick={() => onSelect(notification)}
    aria-pressed={isSelected}
    className={`w-full text-start rounded-xl border p-4 transition-colors duration-150 flex items-start justify-between gap-3 ${
      isSelected
        ? 'bg-brand-soft border-brand-border'
        : 'bg-surface border-hairline hover:bg-canvas'
    }`}
  >
    <div className="min-w-0 flex-1">
      <p className="text-xs sm:text-sm font-bold text-ink leading-snug">
        {notification.title}
      </p>
      <p className="text-xs text-ink-muted mt-1">
        {notification.matchedChildName
          ? `${notification.matchedChildName} — ${notification.category.label}`
          : notification.category.label}
      </p>
    </div>

    <div className="text-end shrink-0">
      <p
        className={`text-xs font-bold ${
          notification.isRead ? 'text-ink-muted' : 'text-status-warning'
        }`}
      >
        {notification.isRead ? 'مقروء' : 'غير مقروء'}
      </p>
      <p className="text-[11px] text-ink-muted mt-1">
        {formatArabicDateTime(notification.createdAt)}
      </p>
    </div>
  </button>
);

export default NotificationListItem;
