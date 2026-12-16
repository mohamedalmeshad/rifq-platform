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
    <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-[#0F172A]">تفاصيل التنبيه</h2>
        {notification && (
          <StatusBadge tone={notification.isRead ? 'slate' : 'amber'}>
            {notification.isRead ? 'مقروء' : 'غير مقروء'}
          </StatusBadge>
        )}
      </div>

      {notification && (
        <>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#0F172A] leading-snug">
              {notification.title}
            </h3>
            <p className="text-xs text-[#64748B] mt-1">
              {notification.matchedChildName ? `${notification.matchedChildName} • ` : ''}
              {formatArabicDateTime(notification.createdAt)}
            </p>
          </div>

          <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
            {notification.message}
          </p>

          {metadata.length > 0 && (
            <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#0F172A]">
                  {notification.category.label}
                </span>
                <span className="text-[11px] font-semibold text-[#0D7A5F]">
                  ملخص التنبيه
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#E3EAE6]">
                {metadata.map((meta, idx) => (
                  <div key={idx}>
                    <p className="text-[11px] text-[#64748B]">{meta.label}</p>
                    <p className="text-xs font-bold text-[#0F172A] mt-0.5">
                      {meta.ltr ? (
                        <span
                          dir="ltr"
                          className="inline-block tabular-nums text-[#0D7A5F]"
                        >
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
            className="w-full py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold flex items-center justify-center transition-colors"
          >
            {cta.label}
          </Link>
        </>
      )}
    </aside>
  );
};

export default NotificationDetailPanel;
