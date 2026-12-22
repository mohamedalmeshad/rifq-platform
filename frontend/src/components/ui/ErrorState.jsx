import { AlertCircle, RefreshCw } from 'lucide-react';

export const ErrorState = ({
  title = 'تعذّر تحميل البيانات حالياً',
  message = 'يرجى التحقق من اتصال الإنترنت ثم المحاولة مرة أخرى.',
  onRetry = null,
}) => (
  <div
    role="alert"
    className="rounded-2xl border border-hairline bg-surface px-5 py-8 text-center flex flex-col items-center justify-center"
  >
    <div className="w-11 h-11 rounded-xl bg-status-danger-bg border border-status-danger-border text-status-danger flex items-center justify-center mb-3">
      <AlertCircle className="w-5 h-5" strokeWidth={1.65} />
    </div>
    <p className="text-sm font-bold text-ink">{title}</p>
    {message && (
      <p className="text-xs text-ink-muted mt-1 max-w-md leading-relaxed">{message}</p>
    )}
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
      >
        <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.65} />
        <span>إعادة المحاولة</span>
      </button>
    )}
  </div>
);

export default ErrorState;
