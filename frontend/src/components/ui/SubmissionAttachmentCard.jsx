import { useEffect, useRef, useState } from 'react';
import { FileText, Mic, Pause, Play, Volume2 } from 'lucide-react';
import { formatDurationClock } from '../../utils/formatters';
import { getCachedLiveAudioBlobUrl } from '../../utils/sessionSubmissionsStore';
import { ProgressBar } from './ProgressBar';

const AUDIO_URL_PATTERN = /(\.(m4a|mp3|wav|ogg|webm|aac)(\?.*)?$)|(^blob:)|(\/recitations\/)/i;

export const isAudioSubmissionContent = (content = '') =>
  AUDIO_URL_PATTERN.test(String(content || '').trim());

const extractAudioFormatLabel = (content = '', isLiveBlob = false) => {
  if (isLiveBlob) return 'تسجيل صوتي مباشر';
  const match = String(content).match(/\.(m4a|mp3|wav|ogg|webm|aac)/i);
  return match ? `ملف صوتي (${match[1].toUpperCase()})` : 'تسجيل صوتي مرفق';
};

export const SubmissionAttachmentCard = ({
  submissionContent = '',
  assignmentId = null,
  blobUrlOverride = null,
  durationSeconds = null,
  isLiveVerified = false,
  compact = false,
}) => {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [resolvedDuration, setResolvedDuration] = useState(Number(durationSeconds) || 0);
  const [audioUnavailable, setAudioUnavailable] = useState(false);

  const cachedBlobUrl =
    blobUrlOverride ||
    getCachedLiveAudioBlobUrl({
      assignmentId,
      submissionContent,
    });

  const isAudio = Boolean(cachedBlobUrl) || isAudioSubmissionContent(submissionContent);
  const playableSrc = cachedBlobUrl || (isAudio ? String(submissionContent).trim() : '');

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setAudioUnavailable(false);
    setResolvedDuration(Number(durationSeconds) || 0);
  }, [playableSrc, durationSeconds]);

  useEffect(() => {
    const el = audioRef.current;
    return () => {
      if (el) {
        el.pause();
      }
    };
  }, []);

  if (!submissionContent && !cachedBlobUrl) {
    return null;
  }

  if (!isAudio) {
    return (
      <div className="rounded-xl border border-hairline-subtle bg-surface-subtle p-3.5 flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-surface border border-hairline text-ink-muted flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" strokeWidth={1.65} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-ink-muted mb-1">محتوى الإجابة المرسلة</p>
          <p className="text-xs text-ink leading-relaxed whitespace-pre-wrap break-words">
            {submissionContent}
          </p>
        </div>
      </div>
    );
  }

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || audioUnavailable) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioUnavailable(true);
    }
  };

  const displayDuration =
    resolvedDuration > 0
      ? resolvedDuration
      : Number(durationSeconds) > 0
      ? Number(durationSeconds)
      : 0;

  return (
    <div
      className={`rounded-xl border border-hairline-subtle bg-surface-subtle ${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      }`}
    >
      <audio
        ref={audioRef}
        src={playableSrc}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setResolvedDuration(dur);
          }
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime || 0);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setIsPlaying(false);
          setAudioUnavailable(true);
        }}
      />

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {audioUnavailable ? (
            <div className="w-9 h-9 rounded-xl bg-surface border border-hairline text-ink-muted flex items-center justify-center shrink-0">
              <Mic className="w-4 h-4" strokeWidth={1.65} />
            </div>
          ) : (
            <button
              type="button"
              onClick={handleTogglePlay}
              className="w-9 h-9 rounded-xl bg-brand hover:bg-brand-hover text-ivory flex items-center justify-center shrink-0 transition-colors duration-150"
              aria-label={isPlaying ? 'إيقاف تشغيل التلاوة' : 'تشغيل التلاوة المسجلة'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" strokeWidth={1.65} />
              ) : (
                <Play className="w-4 h-4" strokeWidth={1.65} />
              )}
            </button>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center flex-wrap gap-2">
              <p className="text-xs font-bold text-ink">
                {extractAudioFormatLabel(
                  submissionContent,
                  Boolean(cachedBlobUrl) || isLiveVerified
                )}
              </p>
              {(Boolean(cachedBlobUrl) || isLiveVerified) && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-status-success-bg text-status-success border border-status-success-border">
                  مسجّل داخل المنصة
                </span>
              )}
            </div>

            {audioUnavailable ? (
              <p className="text-[11px] text-ink-muted mt-1 leading-relaxed">
                تم حفظ مرفق التلاوة في سجل التسليم (يتعذّر تشغيل الملف الصوتي الخارجي في البيئة المحلية).
              </p>
            ) : (
              <div className="mt-2 flex items-center gap-2.5">
                <ProgressBar
                  value={currentTime}
                  max={displayDuration > 0 ? displayDuration : 100}
                  size="sm"
                  className="flex-1"
                />
                <span
                  dir="ltr"
                  className="inline-block tabular-nums text-[11px] font-medium text-ink-muted shrink-0"
                >
                  {formatDurationClock(currentTime)}
                  {displayDuration > 0 ? ` / ${formatDurationClock(displayDuration)}` : ''}
                </span>
              </div>
            )}
          </div>
        </div>

        {!audioUnavailable && (
          <Volume2 className="w-4 h-4 text-ink-muted shrink-0 hidden sm:block" strokeWidth={1.65} />
        )}
      </div>
    </div>
  );
};

export default SubmissionAttachmentCard;
