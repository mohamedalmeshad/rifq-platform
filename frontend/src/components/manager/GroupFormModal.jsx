import { useEffect, useMemo, useState } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import {
  DAY_ARABIC_LABELS,
  TRACK_TYPE_LABELS,
  resolveArabicApiError,
} from '../../utils/formatters';

const DAY_OPTIONS = Object.entries(DAY_ARABIC_LABELS).map(([key, label]) => ({
  value: key.charAt(0).toUpperCase() + key.slice(1),
  label,
}));

export const GroupFormModal = ({
  open,
  onClose,
  editingGroup = null,
  teachers = [],
  branches = [],
  allowBranchSelection = false,
  onSubmitGroup,
}) => {
  const isEditing = Boolean(editingGroup);

  const [name, setName] = useState('');
  const [branchId, setBranchId] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [trackType, setTrackType] = useState('QURAN_MEMORIZATION');
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('');
  const [curriculumDescription, setCurriculumDescription] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [schedule, setSchedule] = useState([]);
  const [slotDay, setSlotDay] = useState('Saturday');
  const [slotTime, setSlotTime] = useState('16:00');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const effectiveBranchId = isEditing
    ? String(editingGroup?.branchId?._id || editingGroup?.branchId || '')
    : branchId;

  const branchTeachers = useMemo(() => {
    if (!allowBranchSelection || !effectiveBranchId) return teachers;
    return teachers.filter(
      (t) => String(t.branchId?._id || t.branchId || '') === String(effectiveBranchId)
    );
  }, [allowBranchSelection, effectiveBranchId, teachers]);

  useEffect(() => {
    if (!open) return;

    if (editingGroup) {
      setName(editingGroup.name || '');
      setBranchId(String(editingGroup.branchId?._id || editingGroup.branchId || ''));
      setTeacherId(String(editingGroup.teacherId?._id || editingGroup.teacherId || ''));
      setTrackType(editingGroup.trackType || 'QURAN_MEMORIZATION');
      setSubject(editingGroup.subject || '');
      setLevel(editingGroup.level || '');
      setCurriculumDescription(editingGroup.curriculumDescription || '');
      setStatus(editingGroup.status || 'ACTIVE');
      setSchedule(
        Array.isArray(editingGroup.schedule)
          ? editingGroup.schedule.map((s) => ({ day: s.day, time: s.time }))
          : []
      );
    } else {
      setName('');
      setBranchId(allowBranchSelection ? String(branches[0]?._id || '') : '');
      setTeacherId('');
      setTrackType('QURAN_MEMORIZATION');
      setSubject('');
      setLevel('');
      setCurriculumDescription('');
      setStatus('ACTIVE');
      setSchedule([{ day: 'Saturday', time: '16:00' }]);
    }
    setSlotDay('Sunday');
    setSlotTime('16:00');
    setError('');
  }, [allowBranchSelection, branches, editingGroup, open]);

  const handleAddSlot = () => {
    const cleanTime = slotTime.trim();
    if (!slotDay || !cleanTime) return;
    const duplicate = schedule.some(
      (s) =>
        s.day.toLowerCase() === slotDay.toLowerCase() &&
        s.time.toLowerCase() === cleanTime.toLowerCase()
    );
    if (duplicate) {
      setError('هذا الموعد مضاف مسبقاً في جدول الحلقة.');
      return;
    }
    setError('');
    setSchedule((prev) => [...prev, { day: slotDay, time: cleanTime }]);
  };

  const handleRemoveSlot = (index) => {
    setSchedule((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('يرجى إدخال اسم واضح للحلقة (حرفان على الأقل).');
      return;
    }
    if (!isEditing && allowBranchSelection && !branchId) {
      setError('يرجى اختيار الفرع التابع له الحلقة.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const payload = {
        name: cleanName,
        teacherId: teacherId || null,
        trackType,
        subject: subject.trim(),
        level: level.trim(),
        curriculumDescription: curriculumDescription.trim(),
        schedule,
        status,
        ...(!isEditing && allowBranchSelection ? { branchId } : {}),
      };

      await onSubmitGroup?.(payload, editingGroup);
      onClose?.();
    } catch (err) {
      const rawMessage = String(err?.response?.data?.error?.message || '');
      if (rawMessage.toLowerCase().includes('schedule conflict') || rawMessage.toLowerCase().includes('overlapping')) {
        setError('يوجد تعارض في جدول المعلم المختار مع حلقة نشطة أخرى في نفس اليوم والوقت.');
      } else {
        setError(resolveArabicApiError(err, 'تعذّر حفظ بيانات الحلقة حالياً.'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'تعديل بيانات الحلقة' : 'إنشاء حلقة جديدة'}
      subtitle="حدد المسار التعليمي والمعلم والمواعيد الأسبوعية مع التحقق التلقائي من عدم تعارض الجدول"
      size="lg"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="group-name-input" className="block text-xs font-semibold text-ink mb-2">
              اسم الحلقة
            </label>
            <input
              id="group-name-input"
              type="text"
              maxLength={120}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثال: حلقة النور لحفظ القرآن"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </div>

          <div>
            <label htmlFor="group-track-select" className="block text-xs font-semibold text-ink mb-2">
              المسار التعليمي
            </label>
            <select
              id="group-track-select"
              value={trackType}
              onChange={(e) => setTrackType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              {Object.entries(TRACK_TYPE_LABELS).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isEditing && allowBranchSelection && (
            <div>
              <label htmlFor="group-branch-select" className="block text-xs font-semibold text-ink mb-2">
                الفرع
              </label>
              <select
                id="group-branch-select"
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  setTeacherId('');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
              >
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="group-teacher-select" className="block text-xs font-semibold text-ink mb-2">
              المعلم المسند (اختياري)
            </label>
            <select
              id="group-teacher-select"
              value={teacherId}
              onChange={(e) => {
                setTeacherId(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              <option value="">بدون تعيين حالياً</option>
              {branchTeachers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>

          {isEditing && (
            <div>
              <label htmlFor="group-status-select" className="block text-xs font-semibold text-ink mb-2">
                حالة الحلقة
              </label>
              <select
                id="group-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
              >
                <option value="ACTIVE">نشطة</option>
                <option value="INACTIVE">متوقفة</option>
              </select>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="group-subject-input" className="block text-xs font-semibold text-ink mb-2">
              الموضوع أو المقرر (اختياري)
            </label>
            <input
              id="group-subject-input"
              type="text"
              maxLength={120}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: جزء تبارك وعمّ"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="group-level-input" className="block text-xs font-semibold text-ink mb-2">
              المستوى (اختياري)
            </label>
            <input
              id="group-level-input"
              type="text"
              maxLength={60}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              placeholder="مثال: المستوى المتوسط"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
            />
          </div>
        </div>

        <div>
          <label htmlFor="group-curriculum-input" className="block text-xs font-semibold text-ink mb-2">
            وصف المنهج (اختياري)
          </label>
          <textarea
            id="group-curriculum-input"
            rows={2}
            maxLength={1000}
            value={curriculumDescription}
            onChange={(e) => setCurriculumDescription(e.target.value)}
            placeholder="أهداف الحلقة وتفاصيل المنهج المعتمد..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
          />
        </div>

        {/* Schedule Builder */}
        <div className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3">
          <p className="text-xs font-semibold text-ink">الجدول الأسبوعي للحلقة</p>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-5">
              <label htmlFor="slot-day-select" className="block text-[11px] font-medium text-ink-muted mb-1">
                اليوم
              </label>
              <select
                id="slot-day-select"
                value={slotDay}
                onChange={(e) => setSlotDay(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-xs text-ink outline-none focus:border-brand"
              >
                {DAY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="slot-time-input" className="block text-[11px] font-medium text-ink-muted mb-1">
                الوقت
              </label>
              <input
                id="slot-time-input"
                type="time"
                dir="ltr"
                value={slotTime}
                onChange={(e) => setSlotTime(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface border border-hairline text-xs text-ink tabular-nums outline-none focus:border-brand"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                onClick={handleAddSlot}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150"
              >
                <Plus className="w-3.5 h-3.5" strokeWidth={1.65} />
                <span>إضافة موعد</span>
              </button>
            </div>
          </div>

          {schedule.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {schedule.map((slot, idx) => (
                <span
                  key={`${slot.day}-${slot.time}-${idx}`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs text-ink"
                >
                  <span>
                    {DAY_ARABIC_LABELS[slot.day.toLowerCase()] || slot.day} —{' '}
                    <span dir="ltr" className="inline-block tabular-nums font-semibold">
                      {slot.time}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    aria-label="حذف الموعد"
                    className="text-ink-muted hover:text-status-danger transition-colors duration-150"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.65} />
                  </button>
                </span>
              ))}
            </div>
          )}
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
            <span>{isEditing ? 'حفظ التعديلات' : 'إنشاء الحلقة'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default GroupFormModal;
