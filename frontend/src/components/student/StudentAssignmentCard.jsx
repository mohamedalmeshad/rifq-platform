import { FileText, Mic } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { SubmissionAttachmentCard } from '../ui/SubmissionAttachmentCard';
import { getSurahArabicName } from '../../utils/quranSurahs';
import { ASSIGNMENT_TYPE_LABELS, formatArabicDateTime } from '../../utils/formatters';

export const StudentAssignmentCard = ({ assignment, submission, onOpenSubmit }) => {
  const isPastDue = new Date(assignment.dueDate).getTime() < Date.now();
  const isVoice =
    assignment.assignmentType === 'RECITING' || assignment.isLiveRecordingOnly;

  return (
    <article className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4 hover:border-[#CBD7D2] transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h2 className="text-base font-bold text-[#0F172A]">{assignment.title}</h2>
            <StatusBadge tone={isVoice ? 'emerald' : 'blue'}>
              {ASSIGNMENT_TYPE_LABELS[assignment.assignmentType] || 'واجب'}
            </StatusBadge>
            {assignment.targetSurah && (
              <StatusBadge tone="slate">
                <span className="font-quran">
                  {getSurahArabicName(assignment.targetSurah)}
                </span>
              </StatusBadge>
            )}
            {isVoice && (
              <StatusBadge tone="amber">تسليم صوتي مباشر داخل المنصة</StatusBadge>
            )}
          </div>

          <p className="text-xs text-[#64748B]">
            {assignment.groupId?.name ? `الحلقة: ${assignment.groupId.name}` : 'واجب فردي مخصص'}
            {assignment.createdBy?.fullName
              ? ` • المعلم: ${assignment.createdBy.fullName}`
              : ''}
            {' • الدرجة القصوى: '}
            <span
              dir="ltr"
              className="inline-block tabular-nums font-semibold text-[#0F172A]"
            >
              {assignment.maxScore ?? 10}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {submission ? (
            <StatusBadge tone={submission.isLate ? 'amber' : 'emerald'}>
              {submission.alreadySubmittedPrior
                ? 'تم التسليم مسبقاً'
                : submission.isLate
                ? 'تم التسليم بعد الموعد'
                : 'تم التسليم في الموعد'}
            </StatusBadge>
          ) : (
            <StatusBadge tone={isPastDue ? 'rose' : 'amber'}>
              {isPastDue ? 'انتهى الموعد المحدد' : 'بانتظار التسليم'}
            </StatusBadge>
          )}
        </div>
      </div>

      {assignment.instructions && (
        <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 text-xs text-[#475569] leading-relaxed">
          {assignment.instructions}
        </div>
      )}

      {submission && !submission.alreadySubmittedPrior && (
        <div className="space-y-2.5 pt-1">
          <SubmissionAttachmentCard
            assignmentId={assignment._id}
            submissionContent={submission.submissionContent}
            durationSeconds={submission.submissionDurationSeconds}
            isLiveVerified={submission.isLiveAudioVerified}
          />

          {submission.score != null && (
            <div className="rounded-xl border border-[#CBEAD9] bg-[#EAF7F2]/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#0D7A5F]">
                درجة المعلم:{' '}
                <span dir="ltr" className="inline-block tabular-nums font-bold">
                  {submission.score} / {assignment.maxScore ?? 10}
                </span>
              </span>
              {submission.feedback && (
                <span className="text-[#0F172A]">{submission.feedback}</span>
              )}
            </div>
          )}
        </div>
      )}

      <div className="pt-2 border-t border-[#EBF0EE] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-3 text-xs text-[#64748B]">
          <span>
            موعد التسليم:{' '}
            <strong className={isPastDue && !submission ? 'text-[#DC2626]' : 'text-[#0F172A]'}>
              {formatArabicDateTime(assignment.dueDate)}
            </strong>
          </span>
          {assignment.timeLimitMinutes && (
            <span>
              المدة المحددة:{' '}
              <strong className="text-[#0F172A]">
                <span dir="ltr" className="inline-block tabular-nums">
                  {assignment.timeLimitMinutes}
                </span>{' '}
                دقيقة
              </strong>
            </span>
          )}
        </div>

        {!submission && (
          <button
            type="button"
            onClick={() => onOpenSubmit(assignment)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
          >
            {isVoice ? (
              <Mic className="w-4 h-4" strokeWidth={1.65} />
            ) : (
              <FileText className="w-4 h-4" strokeWidth={1.65} />
            )}
            <span>تسليم الواجب</span>
          </button>
        )}
      </div>
    </article>
  );
};

export default StudentAssignmentCard;
