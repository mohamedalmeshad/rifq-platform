import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { Modal } from '../ui/Modal';
import { EVALUATION_TYPE_LABELS, resolveArabicApiError } from '../../utils/formatters';

export const CreateEvaluationModal = ({
  open,
  onClose,
  students = [],
  groups = [],
  defaultStudentId = '',
  onCreated,
}) => {
  const [studentId, setStudentId] = useState('');
  const [groupId, setGroupId] = useState('');
  const [type, setType] = useState('REGULAR');
  const [overallScore, setOverallScore] = useState('9');
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s._id) === String(studentId)) || null,
    [studentId, students]
  );

  // Strictly match groups that this student is actually enrolled in (prevents 400 validation errors)
  const eligibleGroups = useMemo(() => {
    if (!selectedStudent) return groups;
    const sid = String(selectedStudent._id);
    const primaryId = String(
      selectedStudent.primaryGroupId?._id || selectedStudent.primaryGroupId || ''
    );
    const secondaryIds = new Set(
      (selectedStudent.secondaryGroupIds || []).map((g) => String(g?._id || g))
    );

    return groups.filter((g) => {
      const gid = String(g._id);
      const listed = (g.studentIds || []).some((id) => String(id?._id || id) === sid);
      return gid === primaryId || secondaryIds.has(gid) || listed;
    });
  }, [groups, selectedStudent]);

  useEffect(() => {
    if (!open) return;
    const initialStudent = defaultStudentId || students[0]?._id || '';
    setStudentId(String(initialStudent));
    setType('REGULAR');
    setOverallScore('9');
    setComments('');
    setError('');
  }, [defaultStudentId, open, students]);

  useEffect(() => {
    if (!open) return;
    setGroupId((prev) => {
      if (prev && eligibleGroups.some((g) => String(g._id) === String(prev))) {
        return prev;
      }
      return String(eligibleGroups[0]?._id || '');
    });
  }, [eligibleGroups, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!studentId) {
      setError('يرجى اختيار الطالب.');
      return;
    }
    if (!groupId) {
      setError('لا توجد حلقة مسجل بها هذا الطالب ضمن حلقاتك.');
      return;
    }

    const numericScore = Number(overallScore);
    if (Number.isNaN(numericScore) || numericScore < 1 || numericScore > 10) {
      setError('يجب أن يكون التقدير العام بين 1 و 10.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const created = await teacherApi.createEvaluation({
        studentId,
        groupId,
        type,
        overallScore: numericScore,
        comments: comments.trim(),
      });
      onCreated?.(created, studentId);
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إصدار التقييم حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="إصدار بطاقة تقييم جديدة"
      subtitle="تُحتسب نسبة الحضور تلقائياً من سجل جلسات الحلقة ويُرسل إشعار فوري للطالب أو ولي الأمر"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="eval-student-select" className="block text-xs font-semibold text-ink mb-2">
            الطالب
          </label>
          <select
            id="eval-student-select"
            value={studentId}
            onChange={(e) => {
              setStudentId(e.target.value);
              if (error) setError('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
          >
            {students.map((st) => (
              <option key={st._id} value={st._id}>
                {st.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="eval-group-select" className="block text-xs font-semibold text-ink mb-2">
              الحلقة
            </label>
            <select
              id="eval-group-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              disabled={eligibleGroups.length === 0}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand disabled:opacity-50"
            >
              {eligibleGroups.length === 0 ? (
                <option value="">لا توجد حلقة مطابقة</option>
              ) : (
                eligibleGroups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label htmlFor="eval-type-select" className="block text-xs font-semibold text-ink mb-2">
              نوع التقييم
            </label>
            <select
              id="eval-type-select"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              {Object.entries(EVALUATION_TYPE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="eval-score-input" className="block text-xs font-semibold text-ink mb-2">
            التقدير العام (من{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              1
            </span>{' '}
            إلى{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              10
            </span>
            )
          </label>
          <input
            id="eval-score-input"
            type="number"
            step="0.5"
            min="1"
            max="10"
            dir="ltr"
            value={overallScore}
            onChange={(e) => {
              setOverallScore(e.target.value);
              if (error) setError('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
          />
        </div>

        <div>
          <label htmlFor="eval-comments-input" className="block text-xs font-semibold text-ink mb-2">
            توصية وملاحظات المعلم (اختياري)
          </label>
          <textarea
            id="eval-comments-input"
            rows={3}
            maxLength={2000}
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="ملخص مستوى الحفظ والانضباط والتوصية للمرحلة القادمة..."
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
            disabled={isSubmitting || eligibleGroups.length === 0}
            className="px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold inline-flex items-center gap-2 transition-colors duration-150 disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />}
            <span>اعتماد وإصدار التقييم</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateEvaluationModal;
