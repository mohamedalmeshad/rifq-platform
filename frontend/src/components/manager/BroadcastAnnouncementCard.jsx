import { useState } from 'react';
import { Loader2, Megaphone, Send } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { resolveArabicApiError } from '../../utils/formatters';

const BASE_ROLE_OPTIONS = [
  { value: 'TEACHER', label: 'المعلمون' },
  { value: 'STUDENT', label: 'الطلاب' },
  { value: 'PARENT', label: 'أولياء الأمور' },
];

export const BroadcastAnnouncementCard = ({
  scopeLabel = 'أعضاء الفرع',
  allowBranchSelection = false,
  branches = [],
  includeManagerRole = false,
  onSendBroadcast,
}) => {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [branchId, setBranchId] = useState('');
  const [selectedRoles, setSelectedRoles] = useState(['TEACHER', 'STUDENT', 'PARENT']);
  const [includePush, setIncludePush] = useState(true);
  const [error, setError] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleOptions = includeManagerRole
    ? [{ value: 'MANAGER', label: 'مديرو الفروع' }, ...BASE_ROLE_OPTIONS]
    : BASE_ROLE_OPTIONS;

  const toggleRole = (roleValue) => {
    setSelectedRoles((prev) =>
      prev.includes(roleValue) ? prev.filter((r) => r !== roleValue) : [...prev, roleValue]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanTitle = title.trim();
    const cleanMessage = message.trim();

    if (cleanTitle.length < 2) {
      setError('يرجى إدخال عنوان واضح للإعلان (حرفان على الأقل).');
      return;
    }
    if (cleanMessage.length < 2) {
      setError('يرجى كتابة نص الإعلان بوضوح.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    setLastResult(null);

    try {
      const payload = {
        title: cleanTitle,
        message: cleanMessage,
        ...(allowBranchSelection && branchId ? { branchId } : {}),
        ...(selectedRoles.length > 0 ? { roles: selectedRoles } : {}),
        deliveryChannels: includePush ? ['IN_APP', 'PUSH'] : ['IN_APP'],
      };

      const res = await onSendBroadcast?.(payload);
      setTitle('');
      setMessage('');
      setLastResult({
        recipientCount: Number(res?.recipientCount) || 0,
        title: cleanTitle,
      });
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إرسال الإعلان حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-hairline-subtle">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-soft text-brand flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" strokeWidth={1.65} />
          </div>
          <div>
            <h2 className="text-base font-bold text-ink">إرسال إعلان جديد</h2>
            <p className="text-xs text-ink-muted mt-0.5">
              يصل الإعلان مباشرة إلى صندوق إشعارات المستهدفين داخل المنصة
            </p>
          </div>
        </div>
        <StatusBadge tone="neutral">{scopeLabel}</StatusBadge>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {allowBranchSelection && (
          <div>
            <label htmlFor="broadcast-branch-select" className="block text-xs font-semibold text-ink mb-2">
              نطاق الفروع
            </label>
            <select
              id="broadcast-branch-select"
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              <option value="">جميع فروع الأكاديمية</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="broadcast-title-input" className="block text-xs font-semibold text-ink mb-2">
            عنوان الإعلان
          </label>
          <input
            id="broadcast-title-input"
            type="text"
            maxLength={150}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="مثال: بدء التسجيل في اختبارات الأجزاء الشهرية"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-ink">الفئات المستهدفة</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {roleOptions.map((opt) => {
              const checked = selectedRoles.includes(opt.value);
              return (
                <label
                  key={opt.value}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs cursor-pointer transition-colors duration-150 ${
                    checked
                      ? 'bg-brand-soft border-brand-border text-brand font-semibold'
                      : 'bg-canvas border-hairline-subtle text-ink-muted hover:text-ink'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRole(opt.value)}
                    className="w-4 h-4 rounded border-hairline accent-brand shrink-0"
                  />
                  <span>{opt.label}</span>
                </label>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="broadcast-message-input" className="block text-xs font-semibold text-ink mb-2">
            نص الإعلان
          </label>
          <textarea
            id="broadcast-message-input"
            rows={4}
            maxLength={2000}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              if (error) setError('');
            }}
            placeholder="اكتب تفاصيل الإعلان بوضوح..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-hairline-subtle bg-canvas px-3.5 py-2.5">
          <input
            type="checkbox"
            checked={includePush}
            onChange={(e) => setIncludePush(e.target.checked)}
            className="w-4 h-4 rounded border-hairline accent-brand"
          />
          <span className="text-xs font-medium text-ink">
            إرسال تنبيه فوري لأجهزة المستخدمين إلى جانب صندوق الإشعارات
          </span>
        </label>

        {error && (
          <p role="alert" className="text-xs font-medium text-status-danger">
            {error}
          </p>
        )}

        {lastResult && (
          <div className="rounded-xl bg-status-success-bg border border-status-success-border px-4 py-3 text-xs text-status-success font-medium">
            تم إرسال «{lastResult.title}» بنجاح إلى{' '}
            <span dir="ltr" className="inline-block tabular-nums font-bold">
              {lastResult.recipientCount}
            </span>{' '}
            حساباً نشطاً.
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
            ) : (
              <Send className="w-4 h-4" strokeWidth={1.65} />
            )}
            <span>نشر الإعلان الآن</span>
          </button>
        </div>
      </form>
    </section>
  );
};

export default BroadcastAnnouncementCard;
