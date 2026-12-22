import { BarChart3 } from 'lucide-react';
import { EmptyState } from '../common/EmptyState';
import { CardListSkeleton } from '../ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';

export const SurahAnalyticsTable = ({ loading, surahs = [] }) => (
  <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
    <div className="mb-4">
      <h2 className="text-base font-bold text-ink">تحليل مستوى السور المحفوظة</h2>
      <p className="text-xs text-ink-muted mt-0.5">
        متوسط درجات الحفظ والتجويد وعدد الأخطاء المسجلة في الجلسات المعتمدة
      </p>
    </div>

    {loading ? (
      <CardListSkeleton rows={3} />
    ) : surahs.length === 0 ? (
      <EmptyState
        icon={BarChart3}
        title="لا توجد إحصاءات سور بعد"
        description="تُحسب المؤشرات تلقائياً من تقييمات التسميع المعتمدة."
      />
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-start border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-ink-muted">
              <th className="py-3 px-3 font-semibold text-start rounded-s-xl">السورة</th>
              <th className="py-3 px-3 font-semibold text-start">متوسط الحفظ</th>
              <th className="py-3 px-3 font-semibold text-start">متوسط التجويد</th>
              <th className="py-3 px-3 font-semibold text-start">إجمالي الأخطاء</th>
              <th className="py-3 px-3 font-semibold text-start rounded-e-xl">آخر مراجعة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-subtle">
            {surahs.map((surahRow) => {
              const daysAgo = Math.round(Number(surahRow.daysSinceLastReview) || 0);
              return (
                <tr key={surahRow.surah} className="hover:bg-canvas transition-colors duration-150">
                  <td className="py-3 px-3 font-quran text-base font-bold text-ink">
                    {getSurahArabicName(surahRow.surah, surahRow.arabicName)}
                  </td>
                  <td className="py-3 px-3 font-bold text-ink">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {surahRow.averageScore} / 10
                    </span>
                  </td>
                  <td className="py-3 px-3 font-semibold text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {surahRow.averageTajweedScore} / 10
                    </span>
                  </td>
                  <td className="py-3 px-3 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {surahRow.totalMistakes}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-ink-muted">
                    {daysAgo === 0 ? 'اليوم' : `منذ ${daysAgo} يوم`}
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

export default SurahAnalyticsTable;
