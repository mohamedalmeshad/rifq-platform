import { AlertCircle, Clock, FileCheck2 } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { CardListSkeleton } from '../ui/Skeleton';
import { SubmissionAttachmentCard } from '../ui/SubmissionAttachmentCard';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  ASSIGNMENT_TYPE_LABELS,
  formatArabicDateTime,
} from '../../utils/formatters';

export const AssignmentSubmissionsPanel = ({
  assignment,
  submissions = [],
  loading = false,
  onGradeSubmission,
}) => {
  if (!assignment) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-6">
        <EmptyState
          icon={FileCheck2}
          title="اختر واجباً لعرض تسليمات الطلاب"
          description="حدد أحد الواجبات من القائمة لاستعراض إجابات الطلاب والاستماع للتلاوات المسجلة ورصد الدرجات."
        />
      </section>
    );
  }

  const gradedCount = submissions.filter((s) => s.score != null).length;

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="space-y-2.5 pb-4 border-b border-hairline-subtle">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-bold text-ink">{assignment.title}</h2>
          <StatusBadge tone={assignment.studentId ? 'blue' : 'neutral'}>
            {assignment.studentId
              ? `فردي: ${assignment.studentId?.fullName || 'طالب'}`
              : assignment.groupId?.name || 'واجب جماعي'}
          </StatusBadge>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
          <StatusBadge tone="neutral">
            {ASSIGNMENT_TYPE_LABELS[assignment.assignmentType] || assignment.assignmentType}
          </StatusBadge>
          {assignment.targetSurah && (
            <StatusBadge tone="success">
              {getSurahArabicName(assignment.targetSurah)}
            </StatusBadge>
          )}
          {assignment.isLiveRecordingOnly && (
            <StatusBadge tone="blue">تسجيل صوتي مباشر</StatusBadge>
          )}
          {assignment.timeLimitMinutes && (
            <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
              <Clock className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span dir="ltr" className="inline-block tabular-nums">
                {assignment.timeLimitMinutes}
              </span>{' '}
              دقيقة
            </span>
          )}
        </div>

        {assignment.instructions && (
          <p className="text-xs text-ink-muted leading-relaxed">{assignment.instructions}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-ink-muted">
          <span>موعد التسليم: {formatArabicDateTime(assignment.dueDate)}</span>
          <span>
            التصحيح:{' '}
            <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
              {gradedCount} / {submissions.length}
            </span>{' '}
            — الدرجة العظمى:{' '}
            <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
              {assignment.maxScore}
            </span>
          </span>
        </div>
      </div>

      {loading ? (
        <CardListSkeleton rows={3} />
      ) : submissions.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="لا توجد تسليمات لهذا الواجب حتى الآن"
          description="ستظهر تسليمات الطلاب الصوتية والكتابية هنا فور إرسالها."
        />
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <article
              key={sub._id}
              className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <p className="text-sm font-bold text-ink">
                      {sub.studentId?.fullName || 'طالب'}
                    </p>
                    <StatusBadge tone={sub.isLate ? 'danger' : 'success'}>
                      {sub.isLate ? 'تسليم متأخر' : 'في الموعد'}
                    </StatusBadge>
                    {sub.score != null ? (
                      <StatusBadge tone="blue">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {sub.score} / {assignment.maxScore}
                        </span>
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone="warning">بانتظار التصحيح</StatusBadge>
                    )}
                  </div>
                  <p className="text-[11px] text-ink-muted">
                    وقت التسليم: {formatArabicDateTime(sub.submissionDate)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onGradeSubmission?.(sub, assignment)}
                  className="self-start sm:self-auto px-3.5 py-2 rounded-xl border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150 shrink-0"
                >
                  {sub.score != null ? 'تعديل الدرجة' : 'رصد الدرجة'}
                </button>
              </div>

              {sub.integrityFlag === 'REVIEW_REQUIRED' && (
                <div className="rounded-lg bg-status-warning-bg border border-status-warning-border px-3 py-2 flex items-center gap-2 text-xs text-status-warning">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.65} />
                  <span>يُوصى بمراجعة هذا التسليم قبل اعتماد الدرجة النهائية.</span>
                </div>
              )}

              <SubmissionAttachmentCard
                submissionContent={sub.submissionContent}
                assignmentId={assignment._id}
                durationSeconds={sub.submissionDurationSeconds}
                isLiveVerified={Boolean(sub.isLiveAudioVerified)}
              />

              {sub.feedback && (
                <div className="rounded-lg bg-surface border border-hairline-subtle px-3.5 py-2.5 text-xs">
                  <p className="font-semibold text-ink-muted mb-1">ملاحظة المعلم المسجلة</p>
                  <p className="text-ink leading-relaxed">{sub.feedback}</p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};

export default AssignmentSubmissionsPanel;
