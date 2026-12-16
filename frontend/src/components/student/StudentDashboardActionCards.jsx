import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Video } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { getDeliveryModeLabel } from '../ui/OnlineClassRoomModal';
import { ASSIGNMENT_TYPE_LABELS, formatArabicDateTime } from '../../utils/formatters';

export const StudentUpcomingClassesCard = ({
  loading,
  onlineClasses = [],
  onLaunchClass,
}) => (
  <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
    <div className="flex items-center justify-between gap-2 mb-3.5">
      <h3 className="text-sm font-bold text-[#0F172A]">الحصص المباشرة القادمة</h3>
      <span className="text-xs text-[#64748B]">
        {onlineClasses.length > 0 ? `${onlineClasses.length} مجدولة` : 'لا توجد حصص قريبة'}
      </span>
    </div>

    {loading ? (
      <div className="h-20 rounded-xl bg-[#F3F6F5] animate-pulse" />
    ) : onlineClasses.length === 0 ? (
      <EmptyState
        icon={Video}
        title="لا توجد حصص مرئية مجدولة حالياً"
        description="يمكنك متابعة جدول حلقاتك وسجل الجلسات من صفحة الحصص المباشرة."
      />
    ) : (
      <div className="space-y-3">
        {onlineClasses.slice(0, 2).map((cls) => (
          <div
            key={cls._id}
            className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 flex items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F172A] truncate">{cls.title}</p>
              <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                {cls.groupId?.name || 'حلقة قرآنية'} •{' '}
                {getDeliveryModeLabel({ meetingUrl: cls.meetingUrl })}
              </p>
              <p className="text-[11px] font-medium text-[#0D7A5F] mt-1">
                {formatArabicDateTime(cls.scheduledAt)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onLaunchClass(cls)}
              className="px-3.5 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold shrink-0 transition-colors"
            >
              انضمام
            </button>
          </div>
        ))}
      </div>
    )}

    <div className="mt-3.5 pt-3 border-t border-[#EBF0EE] flex justify-end">
      <Link
        to="/student/classes-evaluations"
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D7A5F] hover:text-[#0A644E]"
      >
        <span>تفاصيل الحلقات والحصص</span>
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
      </Link>
    </div>
  </section>
);

export const StudentRequiredAssignmentsCard = ({
  loading,
  assignments = [],
  pendingAssignments = [],
  sessionSubmissions = {},
}) => (
  <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5">
    <div className="flex items-center justify-between gap-2 mb-3.5">
      <h3 className="text-sm font-bold text-[#0F172A]">الواجبات المطلوبة</h3>
      <StatusBadge tone={pendingAssignments.length > 0 ? 'amber' : 'slate'}>
        {pendingAssignments.length > 0
          ? `${pendingAssignments.length} متاحة للتسليم`
          : 'لا توجد واجبات معلّقة'}
      </StatusBadge>
    </div>

    {loading ? (
      <div className="h-24 rounded-xl bg-[#F3F6F5] animate-pulse" />
    ) : assignments.length === 0 ? (
      <EmptyState
        icon={BookOpen}
        title="لا توجد واجبات مقررة حالياً"
        description="ستظهر الواجبات الموجهة لحلقتك أو حسابك هنا."
      />
    ) : (
      <div className="space-y-3">
        {(pendingAssignments.length > 0 ? pendingAssignments : assignments)
          .slice(0, 2)
          .map((assign) => {
            const isReciting =
              assign.assignmentType === 'RECITING' || assign.isLiveRecordingOnly;
            const isSubmitted = Boolean(sessionSubmissions[String(assign._id)]);

            return (
              <div
                key={assign._id}
                className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-[#0F172A] leading-snug">
                    {assign.title}
                  </p>
                  <StatusBadge tone={isSubmitted ? 'emerald' : 'slate'}>
                    {isSubmitted
                      ? 'تم التسليم'
                      : ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || 'واجب'}
                  </StatusBadge>
                </div>

                {isReciting && (
                  <div>
                    <span className="inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#FFF8EB] text-[#B45309] border border-[#F5DEC0]">
                      تسليم صوتي مباشر داخل المنصة
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-medium text-[#B45309]">
                    الموعد النهائي: {formatArabicDateTime(assign.dueDate)}
                  </span>

                  <Link
                    to={
                      isSubmitted
                        ? '/student/assignments'
                        : `/student/assignments?submit=${assign._id}`
                    }
                    className="px-3 py-1.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#EAF7F2] hover:text-[#0D7A5F] hover:border-[#CBEAD9] text-xs font-semibold text-[#0F172A] transition-colors"
                  >
                    {isSubmitted ? 'عرض التسليم' : 'بدء التسليم'}
                  </Link>
                </div>
              </div>
            );
          })}
      </div>
    )}
  </section>
);
