import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const TONE_STYLES = {
  success: {
    container: 'bg-surface border-status-success-border',
    iconWrap: 'bg-status-success-bg text-status-success',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-surface border-status-danger-border',
    iconWrap: 'bg-status-danger-bg text-status-danger',
    Icon: AlertCircle,
  },
  info: {
    container: 'bg-surface border-hairline',
    iconWrap: 'bg-surface-subtle text-ink-muted',
    Icon: Info,
  },
};

export const ToastCard = ({ item, onDismiss }) => {
  const tone = TONE_STYLES[item.tone] || TONE_STYLES.info;
  const Icon = tone.Icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto w-full max-w-sm rounded-xl border p-3.5 flex items-start gap-3 transition-opacity duration-150 animate-fade-slide ${tone.container}`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tone.iconWrap}`}
      >
        <Icon className="w-4 h-4" strokeWidth={1.65} />
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        {item.title && (
          <p className="text-xs font-bold text-ink leading-snug">{item.title}</p>
        )}
        <p className="text-xs text-ink-muted leading-relaxed">{item.message}</p>
      </div>

      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        className="p-1 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-subtle transition-colors duration-150"
        aria-label="إغلاق التنبيه"
      >
        <X className="w-3.5 h-3.5" strokeWidth={1.65} />
      </button>
    </div>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const clearToastTimer = useCallback((id) => {
    const timerId = timersRef.current.get(id);
    if (timerId) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
  }, []);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      activeTimers.forEach((timerId) => window.clearTimeout(timerId));
      activeTimers.clear();
    };
  }, []);

  const dismiss = useCallback(
    (id) => {
      clearToastTimer(id);
      setToasts((prev) => prev.filter((item) => item.id !== id));
    },
    [clearToastTimer]
  );

  const pushToast = useCallback(
    ({ message, title = null, tone = 'info', durationMs = 3800 }) => {
      if (!message) return;
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

      setToasts((prev) => {
        if (prev.length >= 4) {
          const evicted = prev[0];
          if (evicted) clearToastTimer(evicted.id);
        }
        return [...prev.slice(-3), { id, title, message, tone }];
      });

      if (durationMs > 0) {
        const timerId = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
        timersRef.current.set(id, timerId);
      }
    },
    [clearToastTimer]
  );

  const api = useMemo(
    () => ({
      show: pushToast,
      success: (message, title = null) => pushToast({ message, title, tone: 'success' }),
      error: (message, title = null) => pushToast({ message, title, tone: 'error' }),
      info: (message, title = null) => pushToast({ message, title, tone: 'info' }),
      dismiss,
    }),
    [dismiss, pushToast]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="fixed bottom-4 end-4 z-[60] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        aria-label="إشعارات النظام الفورية"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      show: () => { },
      success: () => { },
      error: () => { },
      info: () => { },
      dismiss: () => { },
    };
  }
  return ctx;
};

export default ToastProvider;
