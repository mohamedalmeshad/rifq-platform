import { Check, Loader2 } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import {
  countAyahsInRange,
  getRpiPriorityMeta,
  getSurahArabicName,
} from '../../utils/quranSurahs';

export const RevisionPlanItemRow = ({
  item,
  index,
  isSelected,
  canToggle,
  isToggling,
  onSelect,
  onToggle,
}) => {
  const priority = getRpiPriorityMeta(item.priorityIndex);
  const ayahCount = countAyahsInRange(item.startAyah, item.endAyah);

  return (
    <div
      className={`rounded-xl border p-4 transition-colors flex flex-wrap items-center justify-between gap-3 ${
        isSelected
          ? 'bg-[#DDF2E9] border-[#0D7A5F]'
          : 'bg-white border-[#E3EAE6] hover:bg-[#F8FAF9]'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(item._id)}
        aria-pressed={isSelected}
        className="flex items-center gap-3.5 min-w-0 flex-1 text-start focus:outline-none"
      >
        <span
          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
            item.isCompleted || isSelected
              ? 'bg-[#0D7A5F] text-white'
              : 'bg-[#EAF7F2] text-[#0D7A5F]'
          }`}
        >
          {item.isCompleted ? (
            <Check className="w-4 h-4" strokeWidth={1.65} />
          ) : (
            <span dir="ltr" className="inline-block tabular-nums">
              {index + 1}
            </span>
          )}
        </span>

        <span className="min-w-0 block">
          <span
            className={`block font-quran text-lg font-bold leading-snug ${
              item.isCompleted ? 'line-through text-[#64748B]' : 'text-[#0F172A]'
            }`}
          >
            {getSurahArabicName(item.surah)}
          </span>
          <span className="block text-xs text-[#64748B] mt-0.5">
            الآيات{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {item.startAyah}–{item.endAyah}
            </span>{' '}
            •{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {ayahCount}
            </span>{' '}
            آية
          </span>
        </span>
      </button>

      <div className="flex items-center gap-2.5 shrink-0">
        <StatusBadge tone={item.isCompleted ? 'emerald' : priority.tone}>
          {item.isCompleted ? 'مكتمل' : priority.label}
        </StatusBadge>

        {canToggle && (
          <button
            type="button"
            onClick={() => onToggle(item._id)}
            disabled={isToggling}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              item.isCompleted
                ? 'bg-white text-[#0D7A5F] border-[#CBEAD9] hover:bg-[#F8FAF9]'
                : 'bg-[#0D7A5F] text-white border-[#0D7A5F] hover:bg-[#0A644E]'
            }`}
          >
            {isToggling ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
            ) : item.isCompleted ? (
              <span>تمت المراجعة</span>
            ) : (
              <span>تحديد كمكتمل</span>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default RevisionPlanItemRow;
