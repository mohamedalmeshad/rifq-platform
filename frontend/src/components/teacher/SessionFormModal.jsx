import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { Modal } from '../ui/Modal';
import { SESSION_TYPE_LABELS, resolveArabicApiError } from '../../utils/formatters';

const SESSION_TYPE_OPTIONS = [
  { value: 'MEMORIZATION', label: `حضوري — ${SESSION_TYPE_LABELS.MEMORIZATION}` },
  { value: 'REVISION', label: `حضوري — ${SESSION_TYPE_LABELS.REVISION}` },
  { value: 'EVALUATION', label: `حضوري — ${SESSION_TYPE_LABELS.EVALUATION}` },
  { value: 'LESSON', label: `حضوري — ${SESSION_TYPE_LABELS.LESSON}` },
  { value: 'ONLINE', label: 'عن بُعد — لقاء مرئي' },
];

const toLocalDateTimeInputValue = (dateInput = new Date()) => {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

export const SessionFormModal = ({
  open,
  onClose,
  groups = [],
  defaultGroupId = '',
  editingSession = null,
  onSaved,
}) => {
  const isEditing = Boolean(editingSession);
  const [groupId, setGroupId] = useState('');
  const [type, setType] = useState('MEMORIZATION');
  const [dateTime, setDateTime] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingSession) {
      setGroupId(String(editingSession.groupId?._id || editingSession.groupId || ''));
      setType(editingSession.type || 'MEMORIZATION');
      setDateTime(toLocalDateTimeInputValue(editingSession.date));
      setNotes(editingSession.notes || '');
    } else {
      setGroupId(String(defaultGroupId || groups[0]?._id || ''));
      setType('MEMORIZATION');
      setDateTime(toLocalDateTimeInputValue(new Date()));
      setNotes('');
    }
    setError('');
  }, [defaultGroupId, editingSession, groups, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isEditing && !groupId) {
      setError('يرجى اختيار الحلقة أولاً.');
      return;
    }

    const parsedDate = new Date(dateTime);
    if (!dateTime || Number.isNaN(parsedDate.getTime())) {
      setError('يرجى تحديد تاريخ ووقت صالحين للجلسة.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      let saved;
      if (isEditing) {
        saved = await teacherApi.updateSession(editingSession._id, {
          date: parsedDate.toISOString(),
          type,
          notes: notes.trim(),
        });
      } else {
        saved = await teacherApi.createSession({
          groupId,
          date: parsedDate.toISOString(),
          type,
          notes: notes.trim(),
        });
      }
      onSaved?.(saved, isEditing);
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر حفظ بيانات الجلسة حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'تعديل بيانات الجلسة' : 'بدء جلسة جديدة'}
      subtitle={
        isEditing
          ? editingSession?.groupId?.name || 'تحديث الموعد أو الملاحظات'
          : 'أنشئ جلسة للحلقة لرصد كشف الحضور وتوثيق سير الحلقة'
      }
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {!isEditing && (
          <div>
            <label htmlFor="session-group-select" className="block text-xs font-semibold text-ink mb-2">
              الحلقة
            </label>
            <select
              id="session-group-select"
              value={groupId}
              onChange={(e) => {
                setGroupId(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
            >
              {groups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="session-type-select" className="block text-xs font-semibold text-ink mb-2">
              نوع الجلسة
            </label>
            <select
              id="session-type-select"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
            >
              {SESSION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="session-date-input" className="block text-xs font-semibold text-ink mb-2">
              التاريخ والوقت
            </label>
            <input
              id="session-date-input"
              type="datetime-local"
              dir="ltr"
              value={dateTime}
              onChange={(e) => {
                setDateTime(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
            />
          </div>
        </div>

        <div>
          <label htmlFor="session-notes-input" className="block text-xs font-semibold text-ink mb-2">
            عنوان أو ملاحظات الجلسة (اختياري)
          </label>
          <textarea
            id="session-notes-input"
            rows={3}
            maxLength={1000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مثال: مراجعة سورة الملك وتطبيق أحكام النون الساكنة"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
          />
        </div>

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
            <span>{isEditing ? 'حفظ التعديلات' : 'إنشاء الجلسة'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default SessionFormModal;
