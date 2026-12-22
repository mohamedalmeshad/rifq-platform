import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/common/StatusBadge';
import { formatArabicDateTime } from '../../utils/formatters';
import { extractNotificationMetadata, resolveRoleCta } from './notificationUtils';

export const NotificationDetailPanel = ({ notification, userRole }) => {
  const metadata = useMemo(
    () =>
      extractNotificationMetadata(
        notification,
        notification?.matchedChildName || null
      ),
    [notification]
  );

  const cta = useMemo(
    () => resolveRoleCta(notification?.category?.key, userRole),
    [notification?.category?.key, userRole]
  );

  return (
    <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">تفاصيل التنبيه</h2>
        {notification && (
          <StatusBadge tone={notification.isRead ? 'slate' : 'amber'}>
            {notification.isRead ? 'مقروء' : 'غير مقروء'}
          </StatusBadge>
        )}
      </div>

      {notification && (
        <>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-ink leading-snug">
              {notification.title}
            </h3>
            <p className="text-xs text-ink-muted mt-1">
              {notification.matchedChildName ? `${notification.matchedChildName} — ` : ''}
              {formatArabicDateTime(notification.createdAt)}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            {notification.message}
          </p>

          {metadata.length > 0 && (
            <div className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ink">
                  {notification.category.label}
                </span>
                <span className="text-[11px] font-semibold text-brand">ملخص التنبيه</span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-hairline-subtle">
                {metadata.map((meta, idx) => (
                  <div key={idx}>
                    <p className="text-[11px] text-ink-muted">{meta.label}</p>
                    <p className="text-xs font-bold text-ink mt-0.5">
                      {meta.ltr ? (
                        <span dir="ltr" className="inline-block tabular-nums text-brand">
                          {meta.value}
                        </span>
                      ) : (
                        meta.value
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <Link
            to={cta.to}
            className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold flex items-center justify-center transition-colors duration-150"
          >
            {cta.label}
          </Link>
        </>
      )}
    </aside>
  );
};

export default NotificationDetailPanel;
