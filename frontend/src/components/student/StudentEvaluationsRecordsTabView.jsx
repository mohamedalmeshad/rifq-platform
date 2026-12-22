import { useMemo, useState } from 'react';
import { Award, BookOpen, CheckCircle2, Clock, Users } from 'lucide-react';
import { StatCard } from '../common/StatCard';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { FilterPills } from '../ui/FilterPills';
import { CardListSkeleton, KpiRowSkeleton, TableSkeleton } from '../ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  EVALUATION_TYPE_LABELS,
  QURAN_PROGRESS_TYPE_LABELS,
  QURAN_SOURCE_LABELS,
  VERIFICATION_STATUS_META,
  formatArabicDate,
} from '../../utils/formatters';

export const StudentEvaluationsRecordsTabView = ({
  loading,
  attendance,
  evaluations,
  quranProgress,
}) => {
  const [quranTypeFilter, setQuranTypeFilter] = useState('ALL');

  const filteredQuranRecords = useMemo(() => {
    if (quranTypeFilter === 'ALL') return quranProgress;
    return quranProgress.filter((r) => r.type === quranTypeFilter);
  }, [quranProgress, quranTypeFilter]);

  return (
    <div className="space-y-6">
      {loading ? (
        <KpiRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            title="نسبة الحضور العامة"
            value={
              attendance?.attendancePercentage != null
                ? `${attendance.attendancePercentage}%`
                : '—'
            }
            ltrValue
            subtitle={`إجمالي ${attendance?.totalSessions ?? 0} جلسات`}
            subtitleTone="emerald"
            icon={CheckCircle2}
            tone="emerald"
          />
          <StatCard
            title="مرات الحضور المنتظم"
            value={attendance?.counts?.PRESENT ?? 0}
            subtitle={`بالإضافة إلى ${attendance?.counts?.EXCUSED ?? 0} بعذر مقبول`}
            icon={Users}
            tone="emerald"
          />
          <StatCard
            title="تأخر أو غياب"
            value={(attendance?.counts?.LATE ?? 0) + (attendance?.counts?.ABSENT ?? 0)}
            subtitle={`${attendance?.counts?.LATE ?? 0} تأخر، ${
              attendance?.counts?.ABSENT ?? 0
            } غياب`}
            icon={Clock}
            tone={(attendance?.counts?.ABSENT ?? 0) > 0 ? 'rose' : 'slate'}
          />
          <StatCard
            title="بطاقات التقييم الصادرة"
            value={evaluations.length}
            subtitle="تقييمات دورية ونهائية معتمدة"
            icon={Award}
            tone="blue"
          />
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-base font-bold text-ink">بطاقات التقييم</h2>

        {loading ? (
          <CardListSkeleton rows={2} />
        ) : evaluations.length === 0 ? (
          <EmptyState
            icon={Award}
            title="لم تصدر بطاقات تقييم بعد"
            description="ستظهر التقييمات الدورية والنهائية هنا فور إصدارها من معلم الحلقة."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {evaluations.map((ev) => (
              <article
                key={ev._id}
                className="bg-surface border border-hairline rounded-2xl p-5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-ink">
                      {EVALUATION_TYPE_LABELS[ev.type] || 'تقييم'} —{' '}
                      {ev.groupId?.name || 'الحلقة'}
                    </h3>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {ev.teacherId?.fullName ? `المعلم: ${ev.teacherId.fullName} — ` : ''}
                      {formatArabicDate(ev.createdAt)}
                    </p>
                  </div>
                  <StatusBadge tone={ev.type === 'FINAL' ? 'blue' : 'emerald'}>
                    {ev.type === 'FINAL' ? 'نهائي' : 'دوري'}
                  </StatusBadge>
                </div>

                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-hairline-subtle rounded-xl border border-hairline-subtle bg-canvas text-center">
                  <div className="p-3">
                    <p className="text-[11px] text-ink-muted">التقييم العام</p>
                    <p className="text-sm font-bold text-brand mt-0.5">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {Number(ev.overallScore).toFixed(1)} / 10
                      </span>
                    </p>
                  </div>
                  <div className="p-3">
                    <p className="text-[11px] text-ink-muted">نسبة الحضور</p>
                    <p className="text-sm font-bold text-ink mt-0.5">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {ev.attendancePercentage != null ? `${ev.attendancePercentage}%` : '—'}
                      </span>
                    </p>
                  </div>
                </div>

                {ev.comments && (
                  <p className="text-xs text-ink-muted leading-relaxed">{ev.comments}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-ink">السجل القرآني</h2>
          <FilterPills
            size="sm"
            variant="soft"
            value={quranTypeFilter}
            onChange={setQuranTypeFilter}
            options={[
              { value: 'ALL', label: 'الكل', count: quranProgress.length },
              { value: 'NEW_MEMORIZATION', label: 'حفظ جديد' },
              { value: 'REVISION', label: 'مراجعة' },
            ]}
          />
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : filteredQuranRecords.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد سجلات تلاوة مطابقة"
            description="ستظهر سجلات الحفظ الجديد والمراجعة هنا فور رصدها."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-ink-muted">
                  <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                  <th className="py-3 px-3 font-semibold text-start">السورة والآيات</th>
                  <th className="py-3 px-3 font-semibold text-start">النوع</th>
                  <th className="py-3 px-3 font-semibold text-start">الحفظ</th>
                  <th className="py-3 px-3 font-semibold text-start">التجويد</th>
                  <th className="py-3 px-3 font-semibold text-start">الأخطاء</th>
                  <th className="py-3 px-3 font-semibold text-start">ملاحظات المعلم</th>
                  <th className="py-3 px-3 font-semibold text-start rounded-e-xl">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle">
                {filteredQuranRecords.map((rec) => {
                  const verifyMeta =
                    VERIFICATION_STATUS_META[rec.verificationStatus] ||
                    VERIFICATION_STATUS_META.VERIFIED;

                  return (
                    <tr key={rec._id} className="hover:bg-canvas transition-colors duration-150">
                      <td className="py-3.5 px-3 text-ink-muted whitespace-nowrap">
                        {formatArabicDate(rec.createdAt)}
                      </td>
                      <td className="py-3.5 px-3 font-quran text-base font-bold text-ink whitespace-nowrap">
                        {getSurahArabicName(rec.surah, rec.arabicName)} — الآيات{' '}
                        <span dir="ltr" className="inline-block tabular-nums text-xs font-sans">
                          {rec.startAyah}–{rec.endAyah}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-brand">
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
    </div>
  );
};

export default StudentEvaluationsRecordsTabView;
