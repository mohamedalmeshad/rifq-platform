import { BarChart3 } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { ProgressBar } from '../ui/ProgressBar';
import { getSurahArabicName } from '../../utils/quranSurahs';

export const StudentSurahMasteryCard = ({ loading, weaknessAnalytics }) => (
  <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
    <div className="flex items-center justify-between gap-2 mb-4">
      <div>
        <h3 className="text-sm font-bold text-ink">مستوى إتقان السور في سجلك</h3>
        <p className="text-xs text-ink-muted mt-0.5">
          مرتبة وفق السور الأكثر احتياجاً للتثبيت والمراجعة بناءً على تقييمات المعلم
        </p>
      </div>
      {weaknessAnalytics?.totalSurahsTracked > 0 && (
        <StatusBadge tone="slate">
          <span dir="ltr" className="inline-block tabular-nums">
            {weaknessAnalytics.totalSurahsTracked}
          </span>{' '}
          سور
        </StatusBadge>
      )}
    </div>

    {loading ? (
      <div className="space-y-3 animate-pulse">
        <div className="h-16 rounded-xl bg-surface-subtle" />
        <div className="h-16 rounded-xl bg-surface-subtle" />
      </div>
    ) : !weaknessAnalytics?.surahs?.length ? (
      <EmptyState
        icon={BarChart3}
        title="لم تُسجّل جلسات تسميع بعد"
        description="ستظهر مؤشرات إتقان السور وتوصيات المراجعة فور تسجيل تقييماتك المعتمدة."
      />
    ) : (
      <div className="divide-y divide-hairline-subtle">
        {weaknessAnalytics.surahs.slice(0, 4).map((item) => {
          const scoreNum = Number(item.averageScore) || 0;
          const tone = scoreNum < 7 ? 'rose' : scoreNum < 8.5 ? 'amber' : 'emerald';
          const daysAgo = Math.round(Number(item.daysSinceLastReview) || 0);

          return (
            <div key={item.surah} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-quran text-base font-bold text-ink">
                    {getSurahArabicName(item.surah, item.arabicName)}
                  </span>
                  <StatusBadge tone={tone}>
                    {scoreNum < 7
                      ? 'تحتاج تثبيتاً'
                      : scoreNum < 8.5
                      ? 'مراجعة قريبة'
                      : 'إتقان مستقر'}
                  </StatusBadge>
                </div>

                <div className="flex items-center gap-3 text-xs text-ink-muted">
                  <span>
                    الحفظ:{' '}
                    <strong className="text-ink">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {item.averageScore} / 10
                      </span>
                    </strong>
                  </span>
                  <span>
                    التجويد:{' '}
                    <strong className="text-ink">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {item.averageTajweedScore} / 10
                      </span>
                    </strong>
                  </span>
                  <span>
                    الأخطاء:{' '}
                    <strong className="text-ink">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {item.totalMistakes}
                      </span>
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <ProgressBar
                  value={scoreNum}
                  max={10}
                  tone={tone}
                  size="sm"
                  className="flex-1"
                />
                <span className="text-[11px] text-ink-muted shrink-0">
                  {daysAgo === 0 ? 'روجعت اليوم' : `آخر مراجعة منذ ${daysAgo} يوم`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </section>
);

export default StudentSurahMasteryCard;
