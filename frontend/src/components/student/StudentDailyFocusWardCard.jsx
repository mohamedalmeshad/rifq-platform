import { Link } from 'react-router-dom';
import { BookOpen, Check, Loader2, Mic } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
} from '../../utils/quranSurahs';

export const StudentDailyFocusWardCard = ({
  loading,
  activePlan,
  nextFocusItem,
  focusSurahNote,
  togglingItemId,
  onToggleItem,
}) => (
  <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EBF0EE]">
      <div>
        <p className="text-xs font-semibold text-[#0D7A5F]">ورد التركيز المقترح اليوم</p>
        <h3 className="font-quran text-2xl font-bold text-[#0F172A] mt-1">
          {nextFocusItem
            ? `${getSurahArabicName(nextFocusItem.surah)} — الآيات (${nextFocusItem.startAyah} إلى ${nextFocusItem.endAyah})`
            : 'استعراض مستوى الإتقان والمراجعة'}
        </h3>
      </div>

      {nextFocusItem && (
        <StatusBadge
          tone={
            nextFocusItem.isCompleted
              ? 'emerald'
              : getRpiPriorityMeta(nextFocusItem.priorityIndex).tone
          }
        >
          {nextFocusItem.isCompleted
            ? 'تمت مراجعة الورد'
            : getRpiPriorityMeta(nextFocusItem.priorityIndex).label}
        </StatusBadge>
      )}
    </div>

    {loading ? (
      <div className="py-8 space-y-3 animate-pulse">
        <div className="h-16 rounded-xl bg-[#F3F6F5]" />
        <div className="h-12 rounded-xl bg-[#F3F6F5]" />
      </div>
    ) : nextFocusItem ? (
      <div className="pt-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
            <p className="text-[11px] text-[#64748B]">نطاق المراجعة</p>
            <p className="text-sm font-bold text-[#0F172A] mt-1">
              الآيات{' '}
              <span dir="ltr" className="inline-block tabular-nums">
                {nextFocusItem.startAyah} – {nextFocusItem.endAyah}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
            <p className="text-[11px] text-[#64748B]">عدد الآيات</p>
            <p className="text-sm font-bold text-[#0F172A] mt-1">
              <span dir="ltr" className="inline-block tabular-nums">
                {countAyahsInRange(nextFocusItem.startAyah, nextFocusItem.endAyah)}
              </span>{' '}
              آية
            </p>
          </div>

          <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
            <p className="text-[11px] text-[#64748B]">حالة المقطع</p>
            <p className="text-sm font-bold text-[#0D7A5F] mt-1">
              {nextFocusItem.isCompleted ? 'مكتمل' : 'جاهز للمراجعة'}
            </p>
          </div>
        </div>

        {focusSurahNote && (
          <div className="rounded-xl border border-[#F5DEC0] bg-[#FFF8EB] p-4">
            <p className="text-xs font-bold text-[#B45309]">
              آخر ملاحظة مسجلة من المعلم على هذه السورة
            </p>
            <p className="text-xs text-[#78350F] mt-1 leading-relaxed">
              {focusSurahNote.notes}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          {activePlan?.status === 'ACTIVE' && (
            <button
              type="button"
              onClick={() => onToggleItem(nextFocusItem._id)}
              disabled={togglingItemId === nextFocusItem._id}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors disabled:opacity-60"
            >
              {togglingItemId === nextFocusItem._id ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
              ) : (
                <Check className="w-4 h-4" strokeWidth={1.65} />
              )}
              <span>
                {nextFocusItem.isCompleted
                  ? 'إلغاء تحديد المقطع كمكتمل'
                  : 'تحديد المقطع كمكتمل بعد المراجعة'}
              </span>
            </button>
          )}

          <Link
            to="/student/ai-studio"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#0F172A] transition-colors"
          >
            <Mic className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
            <span>استوديو التسميع الذكي</span>
          </Link>
        </div>
      </div>
    ) : (
      <div className="pt-4">
        <EmptyState
          icon={BookOpen}
          title="لا يوجد ورد مراجعة محدد حالياً"
          description="فور اعتماد معلم الحلقة لخطة مراجعتك، سيظهر هنا المقطع الأعلى أولوية للبدء به."
        />
      </div>
    )}
  </section>
);

export default StudentDailyFocusWardCard;
