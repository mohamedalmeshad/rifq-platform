import { useEffect, useRef, useState } from 'react';
import { Loader2, Send } from 'lucide-react';
import { studentApi } from '../../api/studentApi';
import { StatusBadge } from '../common/StatusBadge';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';
import { getSurahArabicName } from '../../utils/quranSurahs';
import { formatArabicDateTime, resolveArabicApiError } from '../../utils/formatters';
import {
  markAssignmentAlreadySubmitted,
  saveStudentSessionSubmission,
} from '../../utils/sessionSubmissionsStore';
import { useLiveAudioRecorder } from './useLiveAudioRecorder';
import { LiveVoiceRecorderBox } from './LiveVoiceRecorderBox';

export const AssignmentSubmissionModal = ({
  assignment,
  studentId,
  onClose,
  onSubmitted,
}) => {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [textContent, setTextContent] = useState('');
  const modalOpenedAtRef = useRef(Date.now());

  const recorder = useLiveAudioRecorder(assignment?._id);

  useEffect(() => {
    setTextContent('');
    modalOpenedAtRef.current = Date.now();
  }, [assignment?._id]);

  const handleClose = () => {
    if (isSubmitting) return;
    recorder.resetAll();
    onClose?.();
  };

  const handleSubmit = async () => {
    if (!assignment || isSubmitting) return;

    const isVoiceTask =
      assignment.assignmentType === 'RECITING' || assignment.isLiveRecordingOnly;

    let finalContent = '';
    let isLiveAudio = false;
    let durationSec = Math.max(
      1,
      Math.round((Date.now() - modalOpenedAtRef.current) / 1000)
    );

    if (recorder.draftBlobUrl) {
      finalContent = `https://storage.rifq.app/recitations/live_${assignment._id}_${Date.now()}.${recorder.draftExt}`;
      isLiveAudio = true;
      durationSec = Math.max(1, recorder.recordingSeconds);
    } else if (!assignment.isLiveRecordingOnly && textContent.trim()) {
      finalContent = textContent.trim();
      isLiveAudio = false;
    } else {
      toast.error(
        isVoiceTask
          ? 'يرجى تسجيل تلاوتك الصوتية ومراجعتها قبل إرسال التسليم.'
          : 'يرجى كتابة إجابتك قبل إرسال التسليم.'
      );
      return;
    }

    setIsSubmitting(true);
    const submittedBlobUrl = recorder.draftBlobUrl;

    try {
      const payload = {
        submissionContent: finalContent,
        submissionDurationSeconds: durationSec,
        isLiveAudioVerified: isLiveAudio,
      };

      const createdSubmission = await studentApi.submitAssignment(assignment._id, payload);

      if (submittedBlobUrl) {
        recorder.markBlobHandedOff();
      }

      saveStudentSessionSubmission({
        studentId,
        assignmentId: assignment._id,
        submission: createdSubmission || {
          assignmentId: assignment._id,
          submissionContent: finalContent,
          submissionDate: new Date().toISOString(),
          isLate: new Date() > new Date(assignment.dueDate),
          submissionDurationSeconds: durationSec,
          isLiveAudioVerified: isLiveAudio,
        },
        blobUrl: submittedBlobUrl,
      });

      toast.success('تم إرسال تسليم الواجب إلى معلم الحلقة بنجاح.');
      setIsSubmitting(false);
      onSubmitted?.();
    } catch (err) {
      const status = err?.response?.status;
      const code = err?.response?.data?.error?.code;

      if (status === 409 || code === 'DUPLICATE_RESOURCE') {
        markAssignmentAlreadySubmitted({
          studentId,
          assignmentId: assignment._id,
        });
        toast.info('تم إرسال إجابتك لهذا الواجب مسبقاً وبانتظار مراجعة المعلم.');
        setIsSubmitting(false);
        recorder.resetAll();
        onSubmitted?.();
        return;
      }

      toast.error(resolveArabicApiError(err, 'تعذّر إرسال تسليم الواجب حالياً.'));
      setIsSubmitting(false);
    }
  };

  const isVoiceTask =
    assignment?.assignmentType === 'RECITING' || assignment?.isLiveRecordingOnly;
  const currentStepNumber =
    recorder.recorderPhase === 'READY'
      ? 1
      : recorder.recorderPhase === 'REVIEW'
      ? 3
      : 2;

  return (
    <Modal
      open={Boolean(assignment)}
      onClose={handleClose}
      size="xl"
      isSubmitting={isSubmitting}
      title={isVoiceTask ? 'تسليم واجب التسميع' : 'تسليم إجابة الواجب'}
      subtitle={
        isVoiceTask
          ? 'سجّل تلاوتك داخل المنصة، ثم راجعها قبل إرسالها إلى معلم الحلقة.'
          : 'اكتب إجابتك بوضوح ثم راجعها قبل الإرسال إلى معلم الحلقة.'
      }
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F3F6F5] text-xs font-semibold text-[#475569] disabled:opacity-50"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={
              isSubmitting ||
              recorder.recorderPhase === 'RECORDING' ||
              recorder.recorderPhase === 'PAUSED'
            }
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
            ) : (
              <Send className="w-4 h-4" strokeWidth={1.65} />
            )}
            <span>تأكيد وإرسال التسليم</span>
          </button>
        </>
      }
    >
      {assignment && (
        <div className="space-y-5">
          {isVoiceTask && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { num: 1, title: 'الاستعداد', desc: 'تفاصيل الواجب وتجهيز الصوت' },
                { num: 2, title: 'التسجيل', desc: 'تلاوة الآيات المطلوبة بهدوء' },
                { num: 3, title: 'المراجعة والتسليم', desc: 'استمع ثم أرسل للمعلم' },
              ].map((step) => {
                const isDoneOrActive = currentStepNumber >= step.num;
                return (
                  <div
                    key={step.num}
                    className={`rounded-xl border p-3 flex items-center gap-2.5 ${
                      currentStepNumber === step.num
                        ? 'bg-[#EAF7F2] border-[#0D7A5F]/40'
                        : 'bg-[#F8FAF9] border-[#EBF0EE]'
                    }`}
                  >
                    <span
                      dir="ltr"
                      className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                        isDoneOrActive
                          ? 'bg-[#0D7A5F] text-white'
                          : 'bg-[#E3EAE6] text-[#64748B]'
                      }`}
                    >
                      {step.num}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F172A]">{step.title}</p>
                      <p className="text-[11px] text-[#64748B] truncate">{step.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-[#64748B]">الواجب المطلوب</p>
                <h4 className="text-sm font-bold text-[#0F172A] mt-0.5">
                  {assignment.title}
                </h4>
              </div>
              <StatusBadge tone="amber">
                ينتهي: {formatArabicDateTime(assignment.dueDate)}
              </StatusBadge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#EBF0EE] text-xs">
              <div>
                <span className="text-[#64748B]">نطاق الواجب: </span>
                <strong className="text-[#0F172A]">
                  {assignment.targetSurah
                    ? getSurahArabicName(assignment.targetSurah)
                    : assignment.groupId?.name || 'واجب الحلقة'}
                </strong>
              </div>
              <div>
                <span className="text-[#64748B]">نوع التسليم: </span>
                <strong className="text-[#0F172A]">
                  {isVoiceTask ? 'تسجيل صوتي مباشر داخل المنصة' : 'إجابة نصية مكتوبة'}
                </strong>
              </div>
            </div>

            {assignment.instructions && (
              <p className="text-xs text-[#475569] pt-1 leading-relaxed">
                {assignment.instructions}
              </p>
            )}
          </div>

          {isVoiceTask ? (
            <div className="space-y-4">
              <LiveVoiceRecorderBox
                recorderPhase={recorder.recorderPhase}
                micTestedOk={recorder.micTestedOk}
                micError={recorder.micError}
                recordingSeconds={recorder.recordingSeconds}
                draftBlobUrl={recorder.draftBlobUrl}
                onStartRecording={recorder.startRecording}
                onTestMicrophone={recorder.testMicrophone}
                onFinishForReview={recorder.finishForReview}
                onTogglePauseResume={recorder.togglePauseResume}
                onResetRecording={recorder.resetRecording}
              />

              {!assignment.isLiveRecordingOnly &&
                recorder.micError &&
                !recorder.draftBlobUrl && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fallback-recitation-note"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      بديل نصي عند تعذّر استخدام الميكروفون على هذا الجهاز
                    </label>
                    <textarea
                      id="fallback-recitation-note"
                      rows={3}
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="اكتب ملاحظتك أو رابط التلاوة لإرسالها إلى معلم الحلقة..."
                      className="w-full rounded-xl border border-[#E3EAE6] bg-white px-3.5 py-2.5 text-xs text-[#0F172A] focus:outline-none focus:border-[#0D7A5F]"
                    />
                  </div>
                )}

              <div className="rounded-xl border border-[#F5DEC0] bg-[#FFF8EB] p-3.5 text-xs text-[#78350F] leading-relaxed">
                <p className="font-bold text-[#B45309] mb-0.5">
                  تسليم صوتي مباشر داخل المنصة
                </p>
                <p>
                  سجّل صوتك هنا مباشرة؛ لن يُرسل أي تسجيل إلى المعلم قبل استماعك إليه وتأكيد التسليم.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <label
                htmlFor="assignment-written-answer"
                className="block text-xs font-bold text-[#0F172A]"
              >
                إجابة الواجب
              </label>
              <textarea
                id="assignment-written-answer"
                rows={6}
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="اكتب إجابتك الكاملة هنا..."
                className="w-full rounded-xl border border-[#E3EAE6] bg-white px-4 py-3 text-xs sm:text-sm text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#0D7A5F]"
              />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

export default AssignmentSubmissionModal;
