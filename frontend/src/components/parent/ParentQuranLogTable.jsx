import { useMemo, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { FilterPills } from '../ui/FilterPills';
import { TableSkeleton } from '../ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  QURAN_PROGRESS_TYPE_LABELS,
  QURAN_SOURCE_LABELS,
  VERIFICATION_STATUS_META,
  formatArabicDate,
} from '../../utils/formatters';

export const ParentQuranLogTable = ({
  loading,
  records = [],
  showChildColumn = false,
}) => {
  const [typeFilter, setTypeFilter] = useState('ALL');

  const filteredRecords = useMemo(() => {
    if (typeFilter === 'ALL') return records;
    return records.filter((rec) => rec.type === typeFilter);
  }, [records, typeFilter]);

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h2 className="text-base font-bold text-ink">السجل القرآني</h2>

        <FilterPills
          size="sm"
          variant="soft"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: 'ALL', label: 'الكل', count: records.length },
            { value: 'NEW_MEMORIZATION', label: 'حفظ جديد' },
            { value: 'REVISION', label: 'مراجعة' },
          ]}
        />
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : filteredRecords.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="لا توجد سجلات تلاوة مطابقة"
          description="ستظهر هنا جميع جلسات الحفظ والمراجعة المعتمدة من المعلم."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-start border-collapse">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-ink-muted">
                <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                {showChildColumn && (
                  <th className="py-3 px-3 font-semibold text-start">الطالب</th>
                )}
                <th className="py-3 px-3 font-semibold text-start">السورة والآيات</th>
                <th className="py-3 px-3 font-semibold text-start">النوع</th>
                <th className="py-3 px-3 font-semibold text-start">الحفظ</th>
                <th className="py-3 px-3 font-semibold text-start">التجويد</th>
                <th className="py-3 px-3 font-semibold text-start">الأخطاء</th>
                <th className="py-3 px-3 font-semibold text-start">ملاحظات المعلم</th>
                <th className="py-3 px-3 font-semibold text-start rounded-e-xl">
                  المصدر والحالة
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-subtle">
              {filteredRecords.map((rec) => {
                const verifyMeta =
                  VERIFICATION_STATUS_META[rec.verificationStatus] ||
                  VERIFICATION_STATUS_META.VERIFIED;

                return (
                  <tr key={rec._id} className="hover:bg-canvas transition-colors duration-150">
                    <td className="py-3.5 px-3 text-ink-muted whitespace-nowrap">
                      {formatArabicDate(rec.createdAt)}
                    </td>
                    {showChildColumn && (
                      <td className="py-3.5 px-3 font-semibold text-ink whitespace-nowrap">
                        {rec.childName}
                      </td>
                    )}
                    <td className="py-3.5 px-3 font-quran text-base font-bold text-ink whitespace-nowrap">
                      {getSurahArabicName(rec.surah, rec.arabicName)} — الآيات{' '}
                      <span
                        dir="ltr"
                        className="inline-block tabular-nums text-xs font-sans"
                      >
                        {rec.startAyah}–{rec.endAyah}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-semibold text-brand whitespace-nowrap">
                      {QURAN_PROGRESS_TYPE_LABELS[rec.type] || 'تسميع'}
                    </td>
                    <td className="py-3.5 px-3 font-bold text-ink whitespace-nowrap">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {Number(rec.score).toFixed(1)} / 10
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-ink-muted whitespace-nowrap">
                      {rec.tajweedScore != null ? (
                        <span dir="ltr" className="inline-block tabular-nums">
                          {Number(rec.tajweedScore).toFixed(1)} / 10
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-ink-muted">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {rec.mistakeCount ?? 0}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-ink-muted max-w-xs">
                      {rec.notes || '—'}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <span className="text-[11px] text-ink-muted">
                          {QURAN_SOURCE_LABELS[rec.source] || 'تقييم المعلم'}
                        </span>
                        <StatusBadge tone={verifyMeta.tone}>{verifyMeta.label}</StatusBadge>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default ParentQuranLogTable;
