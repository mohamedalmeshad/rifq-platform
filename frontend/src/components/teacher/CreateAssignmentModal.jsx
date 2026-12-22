import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { Modal } from '../ui/Modal';
import { SURAH_OPTIONS } from '../../utils/quranSurahs';
import { ASSIGNMENT_TYPE_LABELS, resolveArabicApiError } from '../../utils/formatters';

const defaultDueDateInput = () => {
  const date = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T20:00`;
};

export const CreateAssignmentModal = ({
  open,
  onClose,
  groups = [],
  students = [],
  onCreated,
}) => {
  const [targetScope, setTargetScope] = useState('GROUP');
  const [groupId, setGroupId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [title, setTitle] = useState('');
  const [assignmentType, setAssignmentType] = useState('RECITING');
  const [targetSurah, setTargetSurah] = useState('');
  const [maxScore, setMaxScore] = useState('10');
  const [dueDate, setDueDate] = useState('');
  const [timeLimitMinutes, setTimeLimitMinutes] = useState('');
  const [isLiveRecordingOnly, setIsLiveRecordingOnly] = useState(true);
  const [randomizeQuestions, setRandomizeQuestions] = useState(false);
  const [instructions, setInstructions] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTargetScope(groups.length > 0 ? 'GROUP' : 'STUDENT');
    setGroupId(String(groups[0]?._id || ''));
    setStudentId(String(students[0]?._id || ''));
    setTitle('');
    setAssignmentType('RECITING');
    setTargetSurah('');
    setMaxScore('10');
    setDueDate(defaultDueDateInput());
    setTimeLimitMinutes('');
    setIsLiveRecordingOnly(true);
    setRandomizeQuestions(false);
    setInstructions('');
    setError('');
  }, [groups, open, students]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setError('يرجى إدخال عنوان واضح للواجب (حرفان على الأقل).');
      return;
    }

    if (targetScope === 'GROUP' && !groupId) {
      setError('يرجى اختيار الحلقة المستهدفة.');
      return;
    }
    if (targetScope === 'STUDENT' && !studentId) {
      setError('يرجى اختيار الطالب المستهدف.');
      return;
    }

    const parsedScore = Number(maxScore);
    if (Number.isNaN(parsedScore) || parsedScore < 1 || parsedScore > 1000) {
      setError('يجب أن تكون الدرجة العظمى بين 1 و 1000.');
      return;
    }

    const parsedDue = new Date(dueDate);
    if (!dueDate || Number.isNaN(parsedDue.getTime())) {
      setError('يرجى تحديد موعد تسليم صالح.');
      return;
    }

    const parsedTimeLimit =
      timeLimitMinutes.trim() === '' ? null : parseInt(timeLimitMinutes, 10);
    if (parsedTimeLimit !== null && (!Number.isInteger(parsedTimeLimit) || parsedTimeLimit < 1)) {
      setError('يجب أن تكون المدة الزمنية عدداً صحيحاً موجباً بالدقائق.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const payload = {
        groupId: targetScope === 'GROUP' ? groupId : null,
        studentId: targetScope === 'STUDENT' ? studentId : null,
        title: cleanTitle,
        instructions: instructions.trim(),
        assignmentType,
        targetSurah: targetSurah ? Number(targetSurah) : null,
        maxScore: parsedScore,
        dueDate: parsedDue.toISOString(),
        timeLimitMinutes: parsedTimeLimit,
        isLiveRecordingOnly: assignmentType === 'RECITING' ? Boolean(isLiveRecordingOnly) : false,
        randomizeQuestions: assignmentType === 'QUIZ' ? Boolean(randomizeQuestions) : false,
      };

      const created = await teacherApi.createAssignment(payload);
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إنشاء الواجب حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="إنشاء واجب جديد"
      subtitle="يمكنك توجيه الواجب إلى حلقة كاملة أو تخصيصه لطالب محدد"
      size="lg"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Dual Targeting Switch */}
        <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="نطاق توجيه الواجب">
          {[
            { value: 'GROUP', label: 'توجيه لحلقة كاملة' },
            { value: 'STUDENT', label: 'توجيه لطالب محدد' },
          ].map((opt) => {
            const active = targetScope === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setTargetScope(opt.value);
                  if (error) setError('');
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors duration-150 ${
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {targetScope === 'GROUP' ? (
            <div>
              <label htmlFor="assign-group-select" className="block text-xs font-semibold text-ink mb-2">
                الحلقة المستهدفة
              </label>
              <select
                id="assign-group-select"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
              >
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label htmlFor="assign-student-select" className="block text-xs font-semibold text-ink mb-2">
                الطالب المستهدف
              </label>
              <select
                id="assign-student-select"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
              >
                {students.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="assign-type-select" className="block text-xs font-semibold text-ink mb-2">
              نوع الواجب
            </label>
            <select
              id="assign-type-select"
              value={assignmentType}
              onChange={(e) => setAssignmentType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              {Object.entries(ASSIGNMENT_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="assign-title-input" className="block text-xs font-semibold text-ink mb-2">
            عنوان الواجب
          </label>
          <input
            id="assign-title-input"
            type="text"
            maxLength={160}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="مثال: تسميع سورة الملك من الآية ١ إلى ١٥"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="assign-surah-select" className="block text-xs font-semibold text-ink mb-2">
              السورة المستهدفة (اختياري)
            </label>
            <select
              id="assign-surah-select"
              value={targetSurah}
              onChange={(e) => setTargetSurah(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-surface border border-hairline text-xs text-ink outline-none focus:border-brand"
            >
              <option value="">غير محددة</option>
              {SURAH_OPTIONS.map((item) => (
                <option key={item.number} value={item.number}>
                  {item.number}. {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-maxscore-input" className="block text-xs font-semibold text-ink mb-2">
              الدرجة العظمى
            </label>
            <input
              id="assign-maxscore-input"
              type="number"
              min="1"
              max="1000"
              dir="ltr"
              value={maxScore}
              onChange={(e) => setMaxScore(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="assign-timelimit-input" className="block text-xs font-semibold text-ink mb-2">
              المدة بالدقائق (اختياري)
            </label>
            <input
              id="assign-timelimit-input"
              type="number"
              min="1"
              dir="ltr"
              value={timeLimitMinutes}
              onChange={(e) => setTimeLimitMinutes(e.target.value)}
              placeholder="مثال: 15"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
            />
          </div>
        </div>

        <div>
          <label htmlFor="assign-duedate-input" className="block text-xs font-semibold text-ink mb-2">
            آخر موعد للتسليم
          </label>
          <input
            id="assign-duedate-input"
            type="datetime-local"
            dir="ltr"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
          />
        </div>

        {assignmentType === 'RECITING' && (
          <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-hairline-subtle bg-canvas px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={isLiveRecordingOnly}
              onChange={(e) => setIsLiveRecordingOnly(e.target.checked)}
              className="w-4 h-4 rounded border-hairline accent-brand"
            />
            <span className="text-xs font-medium text-ink">
              اشتراط التسجيل الصوتي المباشر من داخل المنصة
            </span>
          </label>
        )}

        {assignmentType === 'QUIZ' && (
          <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-hairline-subtle bg-canvas px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={randomizeQuestions}
              onChange={(e) => setRandomizeQuestions(e.target.checked)}
              className="w-4 h-4 rounded border-hairline accent-brand"
            />
            <span className="text-xs font-medium text-ink">توزيع ترتيب الأسئلة تلقائياً</span>
          </label>
        )}

        <div>
          <label htmlFor="assign-instructions-input" className="block text-xs font-semibold text-ink mb-2">
            التعليمات والتوجيهات للطلاب (اختياري)
          </label>
          <textarea
            id="assign-instructions-input"
            rows={3}
            maxLength={2000}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="اذكر مواضع التركيز في التلاوة أو إرشادات الإجابة..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-status-danger">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink-muted hover:text-ink transition-colors duration-150 disabled:opacity-50"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold inline-flex items-center gap-2 transition-colors duration-150 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />}
            <span>نشر الواجب</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateAssignmentModal;
