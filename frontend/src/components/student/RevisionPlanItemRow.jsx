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
      className={`rounded-xl border p-4 transition-colors duration-150 flex flex-wrap items-center justify-between gap-3 ${
        isSelected
          ? 'bg-brand-soft border-brand-border'
          : 'bg-surface border-hairline hover:bg-canvas'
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
              ? 'bg-brand text-ivory'
              : 'bg-brand-soft text-brand'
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
              item.isCompleted ? 'line-through text-ink-muted' : 'text-ink'
            }`}
          >
            {getSurahArabicName(item.surah)}
          </span>
          <span className="block text-xs text-ink-muted mt-0.5">
            الآيات{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {item.startAyah}–{item.endAyah}
            </span>{' '}
            —{' '}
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors duration-150 ${
              item.isCompleted
                ? 'bg-surface text-brand border-brand-border hover:bg-canvas'
                : 'bg-surface text-brand border-brand-border hover:bg-brand hover:text-ivory'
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
