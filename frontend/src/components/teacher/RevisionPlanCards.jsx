import { useState } from 'react';
import { CheckCircle2, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import {
  SURAH_OPTIONS,
  getRpiPriorityMeta,
  getSurahArabicName,
  getSurahTotalAyahs,
} from '../../utils/quranSurahs';
import { REVISION_PLAN_STATUS_LABELS } from '../../utils/formatters';

export const DraftPlanEditorCard = ({
  draftPlan,
  draftItems = [],
  draftError = '',
  busyAction = '',
  onAddItem,
  onRemoveItem,
  onSaveDraft,
  onActivateDraft,
  onCancelDraft,
}) => {
  const [newSurah, setNewSurah] = useState(67);
  const [newStartAyah, setNewStartAyah] = useState(1);
  const [newEndAyah, setNewEndAyah] = useState(15);

  const handleInsert = () => {
    onAddItem?.({
      surah: Number(newSurah),
      startAyah: Number(newStartAyah),
      endAyah: Number(newEndAyah),
    });
  };

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline-subtle">
        <div className="flex items-center flex-wrap gap-2.5">
          <h3 className="text-sm font-bold text-ink">مسودة خطة قيد الإعداد</h3>
          <StatusBadge tone="warning">
            {REVISION_PLAN_STATUS_LABELS.DRAFT} — مخفية عن الطالب حتى التفعيل
          </StatusBadge>
        </div>
        <button
          type="button"
          disabled={Boolean(busyAction)}
          onClick={() => onCancelDraft?.(draftPlan._id)}
          className="text-xs font-semibold text-status-danger hover:underline disabled:opacity-50"
        >
          إلغاء المسودة
        </button>
      </div>

      {draftItems.length === 0 ? (
        <div className="rounded-xl bg-canvas border border-hairline-subtle p-4 text-xs text-ink-muted">
          لم تتوفر سجلات تسميع سابقة كافية لتوليد مقاطع تلقائياً. يمكنك إضافة مقاطع مراجعة مخصصة أدناه ثم حفظ المسودة وتفعيلها.
        </div>
      ) : (
        <div className="space-y-2.5">
          {draftItems.map((item, idx) => {
            const priorityMeta = getRpiPriorityMeta(item.priorityIndex);
            return (
              <div
                key={`${item.surah}-${item.startAyah}-${item.endAyah}-${idx}`}
                className="rounded-xl border border-hairline-subtle bg-canvas px-4 py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center flex-wrap gap-2.5">
                  <span className="font-quran text-base font-bold text-ink">
                    {getSurahArabicName(item.surah)}
                  </span>
                  <span className="text-xs text-ink-muted">
                    الآيات{' '}
                    <span dir="ltr" className="inline-block tabular-nums font-medium text-ink">
                      {item.startAyah} – {item.endAyah}
                    </span>
                  </span>
                  <StatusBadge tone={priorityMeta.tone}>{priorityMeta.label}</StatusBadge>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem?.(idx)}
                  aria-label={`حذف ${getSurahArabicName(item.surah)} من المسودة`}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-status-danger hover:bg-status-danger-bg transition-colors duration-150"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.65} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3">
        <p className="text-xs font-semibold text-ink">إضافة مقطع مراجعة مخصص للمسودة</p>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-5">
            <label htmlFor="draft-surah-select" className="block text-[11px] font-medium text-ink-muted mb-1">
              السورة
            </label>
            <select
              id="draft-surah-select"
              value={newSurah}
              onChange={(e) => {
                const next = Number(e.target.value);
                const total = getSurahTotalAyahs(next);
                setNewSurah(next);
                setNewStartAyah(1);
                setNewEndAyah(Math.min(15, total));
              }}
              className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-xs text-ink outline-none focus:border-brand"
            >
              {SURAH_OPTIONS.map((opt) => (
                <option key={opt.number} value={opt.number}>
                  {opt.number}. {opt.label} ({opt.totalAyahs} آية)
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="draft-start-ayah" className="block text-[11px] font-medium text-ink-muted mb-1">
              من آية
            </label>
            <input
              id="draft-start-ayah"
              type="number"
              min={1}
              max={getSurahTotalAyahs(newSurah)}
              dir="ltr"
              value={newStartAyah}
              onChange={(e) => setNewStartAyah(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-xs text-ink tabular-nums outline-none focus:border-brand"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="draft-end-ayah" className="block text-[11px] font-medium text-ink-muted mb-1">
              إلى آية
            </label>
            <input
              id="draft-end-ayah"
              type="number"
              min={1}
              max={getSurahTotalAyahs(newSurah)}
              dir="ltr"
              value={newEndAyah}
              onChange={(e) => setNewEndAyah(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-xs text-ink tabular-nums outline-none focus:border-brand"
            />
          </div>
          <div className="sm:col-span-3">
            <button
              type="button"
              onClick={handleInsert}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>إدراج بالمسودة</span>
            </button>
          </div>
        </div>
      </div>

      {draftError && (
        <p role="alert" className="text-xs font-medium text-status-danger">
          {draftError}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          disabled={Boolean(busyAction)}
          onClick={onSaveDraft}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink transition-colors duration-150 disabled:opacity-50"
        >
          {busyAction === 'save-draft' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
          ) : (
            <Save className="w-3.5 h-3.5" strokeWidth={1.65} />
          )}
          <span>حفظ المسودة</span>
        </button>

        <button
          type="button"
          disabled={Boolean(busyAction)}
          onClick={onActivateDraft}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand text-xs font-semibold transition-colors duration-150 disabled:opacity-50"
        >
          {busyAction === 'activate-draft' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
          ) : (
            <CheckCircle2 className="w-4 h-4" strokeWidth={1.65} />
          )}
          <span>اعتماد وتفعيل الخطة</span>
        </button>
      </div>
    </section>
  );
};

export const SurahPriorityAnalyticsCard = ({ surahs = [] }) => {
  if (surahs.length === 0) return null;

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="text-sm font-bold text-ink">تحليل السور حسب أولوية المراجعة</h3>
        <p className="text-xs text-ink-muted mt-0.5">
          مبني مباشرة على سجلات التسميع المعتمدة للطالب
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
              <th className="py-3 px-3 text-start rounded-s-xl">السورة</th>
              <th className="py-3 px-3 text-start">متوسط الحفظ</th>
              <th className="py-3 px-3 text-start">متوسط التجويد</th>
              <th className="py-3 px-3 text-start">الأخطاء</th>
              <th className="py-3 px-3 text-start">منذ آخر مراجعة</th>
              <th className="py-3 px-3 text-start rounded-e-xl">الأولوية</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-subtle text-xs">
            {surahs.slice(0, 8).map((row) => {
              const priorityMeta = getRpiPriorityMeta(row.weaknessScore);
              return (
                <tr key={row.surah} className="hover:bg-canvas transition-colors duration-150">
                  <td className="py-3 px-3 font-quran text-base font-bold text-ink">
                    {getSurahArabicName(row.surah, row.arabicName)}
                  </td>
                  <td className="py-3 px-3 font-semibold text-ink">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {row.averageScore} / 10
                    </span>
                  </td>
                  <td className="py-3 px-3 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {row.averageTajweedScore} / 10
                    </span>
                  </td>
                  <td className="py-3 px-3 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {row.totalMistakes}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {Math.round(Number(row.daysSinceLastReview) || 0)}
                    </span>{' '}
                    يوم
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge tone={priorityMeta.tone}>{priorityMeta.label}</StatusBadge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
};
