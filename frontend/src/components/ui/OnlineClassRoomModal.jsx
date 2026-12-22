import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Video, X } from 'lucide-react';

export const isJitsiMeetingUrl = (url = '') => /jit\.si/i.test(String(url || '').trim());

export const buildJitsiEmbedUrl = (url = '', displayName = '') => {
  const cleanUrl = String(url || '').trim().split('#')[0];
  if (!cleanUrl) return '';
  const safeName = (displayName || 'مشارك منصة رفق').trim();
  return `${cleanUrl}#userInfo.displayName=${encodeURIComponent(JSON.stringify(safeName))}`;
};

export const getDeliveryModeLabel = ({ meetingUrl = '', sessionType = '' } = {}) => {
  if (meetingUrl || sessionType === 'ONLINE') {
    return isJitsiMeetingUrl(meetingUrl) ? 'غرفة مباشرة داخل المنصة' : 'لقاء مرئي عن بُعد';
  }
  return 'حضوري';
};

export const OnlineClassRoomModal = ({
  open,
  onClose,
  onlineClass,
  userDisplayName = 'طالب منصة رفق',
}) => {
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, open]);

  if (!open || !onlineClass?.meetingUrl) return null;

  const iframeSrc = buildJitsiEmbedUrl(onlineClass.meetingUrl, userDisplayName);
  const groupName = onlineClass.groupId?.name || null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-ink/50"
      role="dialog"
      aria-modal="true"
      aria-label={onlineClass.title || 'غرفة الحصة المباشرة'}
    >
      <div className="w-full max-w-6xl h-[88vh] bg-surface border border-hairline rounded-2xl overflow-hidden flex flex-col animate-fade-slide">
        <div className="px-4 sm:px-5 py-3 border-b border-hairline bg-canvas flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-soft border border-brand-border text-brand flex items-center justify-center shrink-0">
              <Video className="w-4 h-4" strokeWidth={1.65} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-ink truncate">
                {onlineClass.title || 'الحصة المباشرة'}
              </h3>
              {groupName && <p className="text-xs text-ink-muted truncate">{groupName}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={onlineClass.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-surface-subtle text-xs font-semibold text-ink transition-colors duration-150"
            >
              <span>فتح في نافذة مستقلة</span>
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.65} />
            </a>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>إغلاق</span>
            </button>
          </div>
        </div>

        <div className="flex-1 bg-ink relative">
          <iframe
            title={onlineClass.title || 'غرفة اللقاء المباشر'}
            src={iframeSrc}
            allow="camera; microphone; fullscreen; display-capture; autoplay"
            className="w-full h-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

export const useOnlineClassLauncher = () => {
  const [activeJitsiClass, setActiveJitsiClass] = useState(null);

  const launchOnlineClass = useCallback((onlineClass) => {
    const url = String(onlineClass?.meetingUrl || '').trim();
    if (!url) return;

    if (isJitsiMeetingUrl(url)) {
      setActiveJitsiClass(onlineClass);
      return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const closeJitsiModal = useCallback(() => {
    setActiveJitsiClass(null);
  }, []);

  return {
    activeJitsiClass,
    launchOnlineClass,
    closeJitsiModal,
  };
};

export default OnlineClassRoomModal;
