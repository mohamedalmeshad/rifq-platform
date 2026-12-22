import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { Modal } from '../ui/Modal';
import { SubmissionAttachmentCard } from '../ui/SubmissionAttachmentCard';
import { StatusBadge } from '../common/StatusBadge';
import { formatArabicDateTime, resolveArabicApiError } from '../../utils/formatters';

export const GradeSubmissionModal = ({ open, onClose, submission, assignment, onGraded }) => {
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxScore = Number(assignment?.maxScore) || 10;

  useEffect(() => {
    if (!open || !submission) return;
    setScore(submission.score != null ? String(submission.score) : '');
    setFeedback(submission.feedback || '');
    setError('');
  }, [open, submission]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!submission || isSubmitting) return;

    const numericScore = Number(score);
    if (score === '' || Number.isNaN(numericScore) || numericScore < 0 || numericScore > maxScore) {
      setError(`يرجى إدخال درجة صحيحة بين 0 و ${maxScore}.`);
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const updated = await teacherApi.gradeSubmission(submission._id, {
        score: numericScore,
        feedback: feedback.trim(),
      });
      onGraded?.(updated || { ...submission, score: numericScore, feedback: feedback.trim() });
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر حفظ التقييم حالياً. يرجى المحاولة مرة أخرى.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open && Boolean(submission)}
      onClose={onClose}
      title="رصد درجة التسليم"
      subtitle={
        submission
          ? `${submission.studentId?.fullName || 'طالب'} — ${assignment?.title || 'واجب'}`
          : null
      }
      size="md"
      isSubmitting={isSubmitting}
    >
      {submission && (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div className="flex items-center flex-wrap justify-between gap-2 pb-3 border-b border-hairline-subtle">
            <span className="text-xs text-ink-muted">
              وقت التسليم: {formatArabicDateTime(submission.submissionDate)}
            </span>
            <StatusBadge tone={submission.isLate ? 'danger' : 'success'}>
              {submission.isLate ? 'تسليم متأخر' : 'في الموعد'}
            </StatusBadge>
          </div>

          <SubmissionAttachmentCard
            submissionContent={submission.submissionContent}
            assignmentId={assignment?._id}
            durationSeconds={submission.submissionDurationSeconds}
            isLiveVerified={Boolean(submission.isLiveAudioVerified)}
          />

          <div>
            <label htmlFor="grade-score-input" className="block text-xs font-semibold text-ink mb-2">
              الدرجة المستحقة (من{' '}
              <span dir="ltr" className="inline-block tabular-nums">
                0
              </span>{' '}
              إلى{' '}
              <span dir="ltr" className="inline-block tabular-nums">
                {maxScore}
              </span>
              )
            </label>
            <input
              id="grade-score-input"
              type="number"
              step="0.5"
              min="0"
              max={maxScore}
              dir="ltr"
              value={score}
              onChange={(e) => {
                setScore(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
            />
          </div>

          <div>
            <label
              htmlFor="grade-feedback-input"
              className="block text-xs font-semibold text-ink mb-2"
            >
              ملاحظات المعلم التوجيهية
            </label>
            <textarea
              id="grade-feedback-input"
              rows={3}
              maxLength={2000}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="اكتب ملاحظات التجويد والإتقان للطالب..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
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
              <span>حفظ الدرجة</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default GradeSubmissionModal;
