import { Link } from 'react-router-dom';
import { BookOpen, Check, Loader2, Mic } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
} from '../../utils/quranSurahs';

export const RevisionFocusSidebarCard = ({
  activePlan,
  focusedItem,
  focusedSurahContext,
  togglingItemId,
  onToggleItem,
}) => (
  <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
    <div>
      <p className="text-xs font-semibold text-[#0D7A5F]">مراجعتك التالية</p>
      <h3 className="text-lg font-bold text-[#0F172A] mt-1">
        ابدأ بالأكثر احتياجاً للتثبيت
      </h3>
    </div>

    {!focusedItem ? (
      <EmptyState
        icon={BookOpen}
        title="اختر مقطعاً للمراجعة"
        description="ستظهر تفاصيل المقطع المختار وملاحظات المعلم هنا."
      />
    ) : (
      <>
        <div className="pt-1">
          <StatusBadge
            tone={
              focusedItem.isCompleted
                ? 'emerald'
                : getRpiPriorityMeta(focusedItem.priorityIndex).tone
            }
          >
            {focusedItem.isCompleted
              ? 'تمت مراجعة المقطع'
              : getRpiPriorityMeta(focusedItem.priorityIndex).label}
          </StatusBadge>

          <h4 className="font-quran text-2xl font-bold text-[#0F172A] mt-3">
            {getSurahArabicName(focusedItem.surah)}
          </h4>
          <p className="text-xs text-[#64748B] mt-1">
            الآيات{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {focusedItem.startAyah}–{focusedItem.endAyah}
            </span>{' '}
            •{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {countAyahsInRange(focusedItem.startAyah, focusedItem.endAyah)}
            </span>{' '}
            آية
          </p>
        </div>

        {focusedSurahContext?.analytics && (
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EBF0EE]">
            <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
              <p className="text-[11px] text-[#64748B]">متوسط الحفظ</p>
              <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                <span dir="ltr" className="inline-block tabular-nums">
                  {focusedSurahContext.analytics.averageScore} / 10
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3">
              <p className="text-[11px] text-[#64748B]">متوسط التجويد</p>
              <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                <span dir="ltr" className="inline-block tabular-nums">
                  {focusedSurahContext.analytics.averageTajweedScore} / 10
                </span>
              </p>
            </div>
          </div>
        )}

        <div className="rounded-xl border border-[#F5DEC0] bg-[#FFF8EB] p-4 space-y-1.5">
          <p className="text-xs font-bold text-[#B45309]">مراجعة متأنية، تثبيت أعمق</p>
          <p className="text-xs text-[#78350F] leading-relaxed">
            {focusedSurahContext?.latestRecord?.notes?.trim()
              ? focusedSurahContext.latestRecord.notes
              : 'اقرأ المقطع نظراً بتأنٍّ، ثم سمّعه من حفظك وركّز على ضبط أواخر الآيات وأحكام التجويد.'}
          </p>
        </div>

        {activePlan?.status === 'ACTIVE' && (
          <button
            type="button"
            onClick={() => onToggleItem(focusedItem._id)}
            disabled={togglingItemId === focusedItem._id}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            {togglingItemId === focusedItem._id ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
            ) : (
              <Check className="w-4 h-4" strokeWidth={1.65} />
            )}
            <span>
              {focusedItem.isCompleted
                ? 'إعادة فتح المقطع للمراجعة'
                : `إتمام مراجعة ${getSurahArabicName(focusedItem.surah)}`}
            </span>
          </button>
        )}

        <Link
          to="/student/ai-studio"
          className="w-full py-2.5 px-4 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-[#0F172A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <Mic className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
          <span>فتح استوديو التسميع الذكي</span>
        </Link>
      </>
    )}
  </aside>
);

export default RevisionFocusSidebarCard;
