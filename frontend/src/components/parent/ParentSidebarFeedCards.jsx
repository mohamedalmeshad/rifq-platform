import { Link } from 'react-router-dom';
import { ArrowLeft, Bell, Video } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { CardListSkeleton } from '../ui/Skeleton';
import { formatArabicDateTime } from '../../utils/formatters';

export const ParentSidebarFeedCards = ({
  loading,
  notifications = [],
  onlineClasses = [],
  onLaunchClass,
}) => (
  <div className="lg:col-span-5 space-y-5">
    <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <h2 className="text-base font-bold text-[#0F172A]">أحدث تنبيهات الأسرة</h2>
        <Link
          to="/parent/notifications"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
        >
          <span>عرض الكل</span>
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
        </Link>
      </div>

      {loading ? (
        <CardListSkeleton rows={2} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="لا توجد تنبيهات جديدة"
          description="ستصلك هنا تنبيهات خطط المراجعة والتقييمات الدورية لأبنائك."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.slice(0, 3).map((notif) => (
            <Link
              key={notif._id}
              to={`/parent/notifications?id=${notif._id}`}
              className={`block rounded-xl border p-3.5 transition-colors ${
                !notif.isRead
                  ? 'bg-[#EAF7F2]/35 border-[#CBEAD9] hover:bg-[#EAF7F2]/60'
                  : 'bg-[#F8FAF9] border-[#EBF0EE] hover:bg-white'
              }`}
            >
              <p className="text-xs font-bold text-[#0F172A] leading-snug">{notif.title}</p>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed line-clamp-2">
                {notif.message}
              </p>
              <p className="text-[11px] text-[#64748B] mt-1.5">
                {formatArabicDateTime(notif.createdAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </section>

    <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <Video className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
          <h2 className="text-base font-bold text-[#0F172A]">الحصص المباشرة القادمة</h2>
        </div>
        <Link
          to="/parent/online-classes"
          className="text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
        >
          كل المواعيد
        </Link>
      </div>

      {loading ? (
        <CardListSkeleton rows={2} />
      ) : onlineClasses.length === 0 ? (
        <EmptyState
          icon={Video}
          title="لا توجد حصص مرئية قادمة"
          description="ستظهر هنا مواعيد الحصص المباشرة المجدولة لحلقات الأبناء."
        />
      ) : (
        <div className="space-y-2.5">
          {onlineClasses.slice(0, 3).map((cls) => (
            <div
              key={cls._id}
              className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#0F172A] truncate">{cls.title}</p>
                <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                  {cls.groupId?.name || 'حلقة'} • {formatArabicDateTime(cls.scheduledAt)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onLaunchClass(cls)}
                className="px-3 py-1.5 rounded-xl border border-[#CBEAD9] bg-[#EAF7F2] hover:bg-[#DDF2E9] text-xs font-semibold text-[#0D7A5F] shrink-0 transition-colors"
              >
                فتح الرابط
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  </div>
);

export default ParentSidebarFeedCards;
