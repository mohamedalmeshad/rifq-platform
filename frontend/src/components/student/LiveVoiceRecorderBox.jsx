import { AlertCircle, Mic, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { SubmissionAttachmentCard } from '../ui/SubmissionAttachmentCard';
import { formatDurationClock } from '../../utils/formatters';

export const LiveVoiceRecorderBox = ({
  recorderPhase,
  micTestedOk,
  micError,
  recordingSeconds,
  draftBlobUrl,
  onStartRecording,
  onTestMicrophone,
  onFinishForReview,
  onTogglePauseResume,
  onResetRecording,
}) => (
  <div className="rounded-2xl border border-hairline bg-surface p-5 sm:p-6 text-center space-y-4">
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold text-ink">تسجيل التلاوة</span>
      {recorderPhase === 'RECORDING' ? (
        <StatusBadge tone="rose" dot>
          جارٍ التسجيل
        </StatusBadge>
      ) : recorderPhase === 'PAUSED' ? (
        <StatusBadge tone="amber">متوقف مؤقتاً</StatusBadge>
      ) : recorderPhase === 'REVIEW' ? (
        <StatusBadge tone="emerald">التسجيل جاهز للمراجعة</StatusBadge>
      ) : micTestedOk ? (
        <StatusBadge tone="emerald">الميكروفون متصل وجاهز</StatusBadge>
      ) : (
        <StatusBadge tone="slate">لم يبدأ التسجيل بعد</StatusBadge>
      )}
    </div>

    {recorderPhase !== 'REVIEW' && (
      <>
        <div
          className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${
            recorderPhase === 'RECORDING'
              ? 'bg-status-danger-bg text-status-danger'
              : 'bg-brand-soft text-brand'
          }`}
        >
          <Mic className="w-6 h-6" strokeWidth={1.65} />
        </div>

        <div>
          <p className="text-base font-bold text-ink">
            {recorderPhase === 'RECORDING'
              ? 'تلاوتك قيد التسجيل'
              : recorderPhase === 'PAUSED'
              ? 'تم إيقاف التسجيل مؤقتاً'
              : 'جاهز لتسميع واجبك؟'}
          </p>
          <p className="text-xs text-ink-muted mt-1">
            {recorderPhase === 'RECORDING' || recorderPhase === 'PAUSED'
              ? 'واصل تلاوتك بهدوء، ثم أنهِ التسجيل للاستماع إليه قبل الإرسال.'
              : 'اسمح بالوصول إلى الميكروفون عند الطلب، ثم ابدأ تلاوتك.'}
          </p>
        </div>

        <div className="text-2xl font-bold text-ink">
          <span dir="ltr" className="inline-block tabular-nums">
            {formatDurationClock(recordingSeconds)}
          </span>
        </div>

        {recorderPhase === 'READY' ? (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onStartRecording}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Mic className="w-4 h-4" strokeWidth={1.65} />
              <span>ابدأ التسجيل</span>
            </button>

            <button
              type="button"
              onClick={onTestMicrophone}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink transition-colors duration-150"
            >
              <span>اختبار الميكروفون</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onFinishForReview}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Square className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>إنهاء التسجيل ومراجعته</span>
            </button>

            <button
              type="button"
              onClick={onTogglePauseResume}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink transition-colors duration-150"
            >
              {recorderPhase === 'PAUSED' ? (
                <>
                  <Play className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>استئناف التسجيل</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" strokeWidth={1.65} />
                  <span>إيقاف مؤقت</span>
                </>
              )}
            </button>
          </div>
        )}
      </>
    )}

    {recorderPhase === 'REVIEW' && draftBlobUrl && (
      <div className="text-start space-y-3 pt-1">
        <SubmissionAttachmentCard
          blobUrlOverride={draftBlobUrl}
          durationSeconds={recordingSeconds}
          isLiveVerified
        />

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onResetRecording}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink-muted hover:text-ink transition-colors duration-150"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.65} />
            <span>إعادة التسجيل</span>
          </button>
        </div>
      </div>
    )}

    {micError && (
      <div className="rounded-xl border border-status-danger-border bg-status-danger-bg p-3 text-start flex items-start gap-2.5">
        <AlertCircle
          className="w-4 h-4 text-status-danger shrink-0 mt-0.5"
          strokeWidth={1.65}
        />
        <div className="text-xs text-status-danger leading-relaxed">
          <p className="font-semibold">{micError}</p>
        </div>
      </div>
    )}
  </div>
);

export default LiveVoiceRecorderBox;
