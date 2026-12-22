import { useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { Modal } from '../ui/Modal';
import { isJitsiMeetingUrl } from '../ui/OnlineClassRoomModal';
import { resolveArabicApiError } from '../../utils/formatters';

const generateRifqJitsiUrl = () => {
  const randomPart = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36).slice(-4);
  return `https://meet.jit.si/rifq-halaqah-${stamp}-${randomPart}`;
};

const toLocalDateTimeInputValue = (dateInput) => {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

const isValidHttpsUrl = (raw) => {
  try {
    const parsed = new URL(String(raw || '').trim());
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

export const ScheduleOnlineClassModal = ({
  open,
  onClose,
  groups = [],
  editingClass = null,
  onSaved,
}) => {
  const isEditing = Boolean(editingClass);

  const [groupId, setGroupId] = useState('');
  const [title, setTitle] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [platformMode, setPlatformMode] = useState('JITSI');
  const [jitsiUrl, setJitsiUrl] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [createSession, setCreateSession] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (editingClass) {
      const existingUrl = String(editingClass.meetingUrl || '').trim();
      const usingJitsi = isJitsiMeetingUrl(existingUrl);
      setGroupId(String(editingClass.groupId?._id || editingClass.groupId || ''));
      setTitle(editingClass.title || '');
      setScheduledAt(toLocalDateTimeInputValue(editingClass.scheduledAt));
      setPlatformMode(usingJitsi ? 'JITSI' : 'EXTERNAL');
      setJitsiUrl(usingJitsi ? existingUrl : generateRifqJitsiUrl());
      setExternalUrl(usingJitsi ? '' : existingUrl);
      setCreateSession(false);
    } else {
      const defaultDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
      defaultDate.setMinutes(0, 0, 0);
      setGroupId(String(groups[0]?._id || ''));
      setTitle('');
      setScheduledAt(toLocalDateTimeInputValue(defaultDate));
      setPlatformMode('JITSI');
      setJitsiUrl(generateRifqJitsiUrl());
      setExternalUrl('');
      setCreateSession(true);
    }
    setError('');
  }, [editingClass, groups, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanTitle = title.trim();
    if (cleanTitle.length < 2) {
      setError('يرجى إدخال عنوان واضح للحصة المباشرة (حرفان على الأقل).');
      return;
    }

    if (!isEditing && !groupId) {
      setError('يرجى اختيار الحلقة أولاً.');
      return;
    }

    const parsedDate = new Date(scheduledAt);
    if (!scheduledAt || Number.isNaN(parsedDate.getTime())) {
      setError('يرجى تحديد تاريخ ووقت صالحين للحصة.');
      return;
    }

    const finalUrl = (platformMode === 'JITSI' ? jitsiUrl : externalUrl).trim();
    if (!isValidHttpsUrl(finalUrl)) {
      setError('يرجى إدخال رابط لقاء صحيح يبدأ بـ https://');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      let saved;
      if (isEditing) {
        saved = await teacherApi.updateOnlineClass(editingClass._id, {
          title: cleanTitle,
          meetingUrl: finalUrl,
          scheduledAt: parsedDate.toISOString(),
        });
      } else {
        saved = await teacherApi.createOnlineClass({
          groupId,
          title: cleanTitle,
          meetingUrl: finalUrl,
          scheduledAt: parsedDate.toISOString(),
          createSession: Boolean(createSession),
        });
      }
      onSaved?.(saved, isEditing);
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر حفظ بيانات الحصة المباشرة.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'تعديل موعد الحصة المباشرة' : 'جدولة حصة مباشرة جديدة'}
      subtitle="اختر بين غرفة رفق المدمجة داخل المنصة أو رابط خارجي عبر Zoom أو Google Meet"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {!isEditing && (
          <div>
            <label htmlFor="online-group-select" className="block text-xs font-semibold text-ink mb-2">
              الحلقة
            </label>
            <select
              id="online-group-select"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="online-title-input" className="block text-xs font-semibold text-ink mb-2">
            عنوان الحصة المباشرة
          </label>
          <input
            id="online-title-input"
            type="text"
            maxLength={150}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="مثال: مراجعة سورة الملك وتصحيح التلاوة"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <div>
          <label htmlFor="online-date-input" className="block text-xs font-semibold text-ink mb-2">
            موعد البث المباشر
          </label>
          <input
            id="online-date-input"
            type="datetime-local"
            dir="ltr"
            value={scheduledAt}
            onChange={(e) => {
              setScheduledAt(e.target.value);
              if (error) setError('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
          />
        </div>

        {/* Hybrid Mode Switcher */}
        <div className="space-y-2.5">
          <span className="block text-xs font-semibold text-ink">نوع قاعة البث</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup" aria-label="نوع قاعة البث">
            {[
              {
                value: 'JITSI',
                label: 'غرفة رفق المباشرة (Jitsi)',
                hint: 'تفتح مدمجة داخل المنصة مباشرة',
              },
              {
                value: 'EXTERNAL',
                label: 'رابط خارجي (Zoom / Meet)',
                hint: 'يفتح في نافذة مستقلة آمنة',
              },
            ].map((opt) => {
              const active = platformMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => {
                    setPlatformMode(opt.value);
                    if (error) setError('');
                  }}
                  className={`text-start p-3 rounded-xl border transition-colors duration-150 ${
                    active
                      ? 'bg-brand-soft border-brand-border text-brand'
                      : 'bg-surface border-hairline text-ink hover:bg-canvas'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="text-[11px] text-ink-muted mt-0.5">{opt.hint}</p>
                </button>
              );
            })}
          </div>
        </div>

        {platformMode === 'JITSI' ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="online-jitsi-url" className="text-xs font-semibold text-ink">
                رابط غرفة رفق المباشرة
              </label>
              <button
                type="button"
                onClick={() => setJitsiUrl(generateRifqJitsiUrl())}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:text-brand-hover"
              >
                <RefreshCw className="w-3 h-3" strokeWidth={1.65} />
                <span>توليد رابط جديد</span>
              </button>
            </div>
            <input
              id="online-jitsi-url"
              type="url"
              dir="ltr"
              value={jitsiUrl}
              onChange={(e) => {
                setJitsiUrl(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-hairline text-xs text-ink text-start outline-none focus:border-brand"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="online-external-url" className="block text-xs font-semibold text-ink mb-2">
              رابط اللقاء الخارجي (HTTPS)
            </label>
            <input
              id="online-external-url"
              type="url"
              dir="ltr"
              value={externalUrl}
              onChange={(e) => {
                setExternalUrl(e.target.value);
                if (error) setError('');
              }}
              placeholder="https://meet.google.com/abc-defg-hij"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
            />
          </div>
        )}

        {!isEditing && (
          <label className="flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-hairline-subtle bg-canvas px-3.5 py-2.5">
            <input
              type="checkbox"
              checked={createSession}
              onChange={(e) => setCreateSession(e.target.checked)}
              className="w-4 h-4 rounded border-hairline accent-brand"
            />
            <span className="text-xs font-medium text-ink">
              إنشاء جلسة حلقة مرتبطة تلقائياً لرصد الحضور
            </span>
          </label>
        )}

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
            <span>{isEditing ? 'حفظ التعديلات' : 'حفظ وجدولة الحصة'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ScheduleOnlineClassModal;
