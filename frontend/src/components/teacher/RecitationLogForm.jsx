import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, CheckCircle2, Loader2, Minus, Plus } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { TableSkeleton } from '../ui/Skeleton';
import {
  SURAH_OPTIONS,
  getSurahArabicName,
  getSurahTotalAyahs,
} from '../../utils/quranSurahs';
import {
  QURAN_PROGRESS_TYPE_LABELS,
  formatArabicDate,
  resolveArabicApiError,
} from '../../utils/formatters';

const SCORE_PRESETS = [10, 9.5, 9, 8.5, 8, 7];

export const RecitationLogForm = ({
  student,
  sessions = [],
  recentRecords = [],
  loadingHistory = false,
  hasNextStudent = false,
  onLogged,
}) => {
  const [type, setType] = useState('NEW_MEMORIZATION');
  const [sessionId, setSessionId] = useState('');
  const [surah, setSurah] = useState(67);
  const [startAyah, setStartAyah] = useState(1);
  const [endAyah, setEndAyah] = useState(10);
  const [score, setScore] = useState('9');
  const [tajweedScore, setTajweedScore] = useState('8.5');
  const [mistakeCount, setMistakeCount] = useState(0);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalAyahs = useMemo(() => getSurahTotalAyahs(surah), [surah]);

  useEffect(() => {
    setError('');
    setNotes('');
    setMistakeCount(0);
  }, [student?._id]);

  const handleSurahChange = (nextSurahNum) => {
    const parsed = Number(nextSurahNum) || 1;
    const maxAyah = getSurahTotalAyahs(parsed);
    setSurah(parsed);
    setStartAyah(1);
    setEndAyah(Math.min(10, maxAyah));
    if (error) setError('');
  };

  const submitRecord = async (advanceToNext = false) => {
    if (!student || isSubmitting) return;

    const startNum = Number(startAyah);
    const endNum = Number(endAyah);
    const scoreNum = Number(score);
    const tajweedNum = Number(tajweedScore);
    const mistakesNum = Math.max(0, Math.floor(Number(mistakeCount) || 0));

    if (
      !Number.isInteger(startNum) ||
      !Number.isInteger(endNum) ||
      startNum < 1 ||
      endNum < startNum ||
      endNum > totalAyahs
    ) {
      setError(`يرجى إدخال نطاق آيات صحيح بين 1 و ${totalAyahs} لهذه السورة.`);
      return;
    }

    if (Number.isNaN(scoreNum) || scoreNum < 1 || scoreNum > 10) {
      setError('يجب أن تكون درجة الحفظ بين 1 و 10.');
      return;
    }

    if (Number.isNaN(tajweedNum) || tajweedNum < 1 || tajweedNum > 10) {
      setError('يجب أن تكون درجة التجويد بين 1 و 10.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const saved = await teacherApi.logQuranProgress({
        studentId: student._id,
        sessionId: sessionId || null,
        surah: Number(surah),
        startAyah: startNum,
        endAyah: endNum,
        type,
        score: scoreNum,
        tajweedScore: tajweedNum,
        mistakeCount: mistakesNum,
        notes: notes.trim(),
      });
      setNotes('');
      setMistakeCount(0);
      onLogged?.(saved, advanceToNext);
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر حفظ سجل التسميع حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!student) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-6">
        <EmptyState
          icon={BookOpen}
          title="اختر طالباً لتسجيل تسميعه"
          description="حدد طالباً من القائمة لتوثيق مقدار الحفظ أو المراجعة ورصد درجات التلاوة والتجويد."
        />
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline-subtle">
          <div>
            <h2 className="text-base font-bold text-ink">تسجيل التسميع — {student.fullName}</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              يُحفظ السجل معتمداً فوراً ويُحدّث أولويات المراجعة تلقائياً
            </p>
          </div>
          <StatusBadge tone="success">معتمد من المعلم</StatusBadge>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitRecord(false);
          }}
          noValidate
          className="space-y-5"
        >
          {/* Memorization vs Revision Switch */}
          <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="نوع التسميع">
            {[
              { value: 'NEW_MEMORIZATION', label: 'حفظ جديد' },
              { value: 'REVISION', label: 'مراجعة' },
            ].map((opt) => {
              const active = type === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setType(opt.value)}
                  className={`py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? 'bg-brand-soft text-brand border-brand-border'
                      : 'bg-surface text-ink-muted border-hairline hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Surah & Ayah Range */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label htmlFor="log-surah-select" className="block text-xs font-semibold text-ink mb-2">
                السورة القرآنية
              </label>
              <select
                id="log-surah-select"
                value={surah}
                onChange={(e) => handleSurahChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
              >
                {SURAH_OPTIONS.map((item) => (
                  <option key={item.number} value={item.number}>
                    {item.number}. {item.label} ({item.totalAyahs} آية)
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="log-start-ayah" className="block text-xs font-semibold text-ink mb-2">
                من آية
              </label>
              <input
                id="log-start-ayah"
                type="number"
                min={1}
                max={totalAyahs}
                dir="ltr"
                value={startAyah}
                onChange={(e) => {
                  setStartAyah(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="log-end-ayah" className="block text-xs font-semibold text-ink mb-2">
                إلى آية
              </label>
              <input
                id="log-end-ayah"
                type="number"
                min={1}
                max={totalAyahs}
                dir="ltr"
                value={endAyah}
                onChange={(e) => {
                  setEndAyah(e.target.value);
                  if (error) setError('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
              />
            </div>
          </div>

          <div className="rounded-xl bg-canvas border border-hairline-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="font-quran text-lg font-bold text-ink">
              {getSurahArabicName(surah)}
            </span>
            <span className="text-xs text-ink-muted">
              النطاق المتاح:{' '}
              <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                1 – {totalAyahs}
              </span>{' '}
              آية
            </span>
          </div>

          {/* Scores & Mistakes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-hairline-subtle bg-canvas p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="log-score-input" className="text-xs font-semibold text-ink">
                  درجة الحفظ (1–10)
                </label>
                <span dir="ltr" className="inline-block tabular-nums text-xs font-bold text-brand">
                  {score || '—'} / 10
                </span>
              </div>
              <input
                id="log-score-input"
                type="number"
                step="0.5"
                min="1"
                max="10"
                dir="ltr"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
              />
              <div className="flex flex-wrap gap-1">
                {SCORE_PRESETS.map((preset) => (
                  <button
                    key={`hifz-${preset}`}
                    type="button"
                    onClick={() => setScore(String(preset))}
                    className={`px-2 py-1 rounded-lg text-[11px] border transition-colors duration-150 ${
                      Number(score) === preset
                        ? 'bg-brand text-ivory border-brand font-semibold'
                        : 'bg-surface text-ink-muted border-hairline hover:text-ink'
                    }`}
                  >
                    <span dir="ltr" className="inline-block tabular-nums">
                      {preset}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-hairline-subtle bg-canvas p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="log-tajweed-input" className="text-xs font-semibold text-ink">
                  درجة التجويد (1–10)
                </label>
                <span dir="ltr" className="inline-block tabular-nums text-xs font-bold text-brand">
                  {tajweedScore || '—'} / 10
                </span>
              </div>
              <input
                id="log-tajweed-input"
                type="number"
                step="0.5"
                min="1"
                max="10"
                dir="ltr"
                value={tajweedScore}
                onChange={(e) => setTajweedScore(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
              />
              <div className="flex flex-wrap gap-1">
                {SCORE_PRESETS.map((preset) => (
                  <button
                    key={`tajweed-${preset}`}
                    type="button"
                    onClick={() => setTajweedScore(String(preset))}
                    className={`px-2 py-1 rounded-lg text-[11px] border transition-colors duration-150 ${
                      Number(tajweedScore) === preset
                        ? 'bg-brand text-ivory border-brand font-semibold'
                        : 'bg-surface text-ink-muted border-hairline hover:text-ink'
                    }`}
                  >
                    <span dir="ltr" className="inline-block tabular-nums">
                      {preset}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-hairline-subtle bg-canvas p-3.5 flex flex-col justify-between space-y-2.5">
              <label htmlFor="log-mistakes-input" className="text-xs font-semibold text-ink">
                عدد الأخطاء والتنبيهات
              </label>
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMistakeCount((prev) => Math.max(0, Number(prev) - 1))}
                  aria-label="تقليل عدد الأخطاء"
                  className="w-9 h-9 rounded-lg border border-hairline bg-surface hover:bg-surface-subtle text-ink flex items-center justify-center transition-colors duration-150"
                >
                  <Minus className="w-4 h-4" strokeWidth={1.65} />
                </button>
                <input
                  id="log-mistakes-input"
                  type="number"
                  min={0}
                  dir="ltr"
                  value={mistakeCount}
                  onChange={(e) => setMistakeCount(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-20 text-center py-2 rounded-lg bg-surface border border-hairline text-sm font-bold text-ink tabular-nums outline-none focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => setMistakeCount((prev) => Number(prev) + 1)}
                  aria-label="زيادة عدد الأخطاء"
                  className="w-9 h-9 rounded-lg border border-hairline bg-surface hover:bg-surface-subtle text-ink flex items-center justify-center transition-colors duration-150"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.65} />
                </button>
              </div>
              <p className="text-[11px] text-ink-muted">
                تؤثر الأخطاء مباشرة في ترتيب أولويات المراجعة
              </p>
            </div>
          </div>

          {sessions.length > 0 && (
            <div>
              <label htmlFor="log-session-select" className="block text-xs font-semibold text-ink mb-2">
                ربط بجلسة حلقة (اختياري)
              </label>
              <select
                id="log-session-select"
                value={sessionId}
                onChange={(e) => setSessionId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
              >
                <option value="">بدون ربط بجلسة محددة</option>
                {sessions.slice(0, 12).map((sess) => (
                  <option key={sess._id} value={sess._id}>
                    {sess.notes || sess.groupId?.name || 'جلسة'} — {formatArabicDate(sess.date)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="log-notes-input" className="block text-xs font-semibold text-ink mb-2">
              ملاحظات المعلم (اختياري)
            </label>
            <textarea
              id="log-notes-input"
              rows={2}
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: أداء متقن مع تنبيه خفيف في المد المتصل"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-status-danger">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
              ) : (
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.65} />
              )}
              <span>حفظ وتوثيق التسميع</span>
            </button>

            {hasNextStudent && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => submitRecord(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-ink text-xs font-semibold transition-colors duration-150 disabled:opacity-60"
              >
                <span>حفظ والانتقال للطالب التالي</span>
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Recent Progress History for Selected Student */}
      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
        <h3 className="text-sm font-bold text-ink">أحدث سجلات التسميع للطالب</h3>

        {loadingHistory ? (
          <TableSkeleton rows={3} />
        ) : recentRecords.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد سجلات تسميع سابقة لهذا الطالب"
            description="ستظهر جميع سجلات الحفظ والمراجعة الموثقة هنا فور إضافتها."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline text-xs font-semibold text-ink-muted">
                  <th className="py-2.5 px-2 text-start">السورة والنطاق</th>
                  <th className="py-2.5 px-2 text-start">النوع</th>
                  <th className="py-2.5 px-2 text-start">الحفظ</th>
                  <th className="py-2.5 px-2 text-start">التجويد</th>
                  <th className="py-2.5 px-2 text-start">الأخطاء</th>
                  <th className="py-2.5 px-2 text-start">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle text-xs">
                {recentRecords.slice(0, 8).map((rec) => (
                  <tr key={rec._id}>
                    <td className="py-3 px-2">
                      <p className="font-quran text-base font-bold text-ink leading-snug">
                        {getSurahArabicName(rec.surah, rec.arabicName)}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        الآيات{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {rec.startAyah} – {rec.endAyah}
                        </span>
                      </p>
                    </td>
                    <td className="py-3 px-2">
                      <StatusBadge tone={rec.type === 'NEW_MEMORIZATION' ? 'success' : 'neutral'}>
                        {QURAN_PROGRESS_TYPE_LABELS[rec.type] || rec.type}
                      </StatusBadge>
                    </td>
                    <td className="py-3 px-2 font-semibold text-ink">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {rec.score} / 10
                      </span>
                    </td>
                    <td className="py-3 px-2 text-ink-muted">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {rec.tajweedScore != null ? `${rec.tajweedScore} / 10` : '—'}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-ink-muted">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {rec.mistakeCount ?? 0}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-ink-muted">{formatArabicDate(rec.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};

export default RecitationLogForm;
