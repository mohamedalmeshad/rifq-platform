import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { calculateAgeYears, resolveArabicApiError } from '../../utils/formatters';

const toDateInputValue = (dateInput) => {
  if (!dateInput) return '';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const StudentFormModal = ({
  open,
  onClose,
  editingStudent = null,
  groups = [],
  parents = [],
  branches = [],
  allowBranchSelection = false,
  onSubmitStudent,
}) => {
  const isEditing = Boolean(editingStudent);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [branchId, setBranchId] = useState('');
  const [primaryGroupId, setPrimaryGroupId] = useState('');
  const [selectedParentIds, setSelectedParentIds] = useState([]);
  const [status, setStatus] = useState('ACTIVE');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const effectiveBranchId = isEditing
    ? String(editingStudent?.branchId?._id || editingStudent?.branchId || '')
    : branchId;

  const branchGroups = useMemo(() => {
    if (!allowBranchSelection || !effectiveBranchId) return groups;
    return groups.filter(
      (g) => String(g.branchId?._id || g.branchId || '') === String(effectiveBranchId)
    );
  }, [allowBranchSelection, effectiveBranchId, groups]);

  const computedAge = useMemo(() => calculateAgeYears(dateOfBirth), [dateOfBirth]);
  const requiresGuardian = computedAge !== null && computedAge < 18;

  useEffect(() => {
    if (!open) return;

    if (editingStudent) {
      setFullName(editingStudent.fullName || '');
      setEmail('');
      setPassword('');
      setDateOfBirth(toDateInputValue(editingStudent.dateOfBirth));
      setBranchId(String(editingStudent.branchId?._id || editingStudent.branchId || ''));
      setPrimaryGroupId(
        String(editingStudent.primaryGroupId?._id || editingStudent.primaryGroupId || '')
      );
      setSelectedParentIds(
        (editingStudent.parentIds || []).map((p) => String(p?._id || p))
      );
      setStatus(editingStudent.status || 'ACTIVE');
    } else {
      setFullName('');
      setEmail('');
      setPassword('');
      setDateOfBirth('2012-05-15');
      setBranchId(allowBranchSelection ? String(branches[0]?._id || '') : '');
      setPrimaryGroupId('');
      setSelectedParentIds([]);
      setStatus('ACTIVE');
    }
    setError('');
  }, [allowBranchSelection, branches, editingStudent, open]);

  const toggleParent = (pid) => {
    setSelectedParentIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = fullName.trim();
    if (cleanName.length < 2) {
      setError('يرجى إدخال اسم الطالب كاملاً (حرفان على الأقل).');
      return;
    }

    if (!isEditing) {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('يرجى إدخال بريد إلكتروني صحيح للطالب.');
        return;
      }
      if (password && password.length < 8) {
        setError('كلمة المرور يجب أن لا تقل عن ٨ أحرف (أو اتركها فارغة لتوليد كلمة مرور مؤقتة).');
        return;
      }
      if (allowBranchSelection && !branchId) {
        setError('يرجى اختيار الفرع التابع له الطالب.');
        return;
      }
    }

    const parsedDob = new Date(dateOfBirth);
    if (!dateOfBirth || Number.isNaN(parsedDob.getTime())) {
      setError('يرجى إدخال تاريخ ميلاد صحيح.');
      return;
    }

    if (requiresGuardian && selectedParentIds.length === 0) {
      setError('الطلاب دون ١٨ عاماً يتطلبون اختيار ولي أمر واحد على الأقل.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      if (isEditing) {
        await onSubmitStudent?.(
          {
            fullName: cleanName,
            dateOfBirth: parsedDob.toISOString(),
            primaryGroupId: primaryGroupId || null,
            parentIds: selectedParentIds,
            status,
          },
          editingStudent
        );
      } else {
        await onSubmitStudent?.(
          {
            fullName: cleanName,
            email: email.trim().toLowerCase(),
            ...(password ? { password } : {}),
            dateOfBirth: parsedDob.toISOString(),
            ...(allowBranchSelection ? { branchId } : {}),
            primaryGroupId: primaryGroupId || null,
            parentIds: selectedParentIds,
          },
          null
        );
      }
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر حفظ بيانات الطالب حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'تعديل ملف الطالب' : 'تسجيل طالب جديد'}
      subtitle="يُحدد تصنيف الطالب تلقائياً حسب تاريخ الميلاد مع ربط أولياء الأمور للطلاب دون ١٨ عاماً"
      size="lg"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="student-fullname-input" className="block text-xs font-semibold text-ink mb-2">
              الاسم الكامل للطالب
            </label>
            <input
              id="student-fullname-input"
              type="text"
              maxLength={120}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                if (error) setError('');
              }}
              placeholder="مثال: عمر طارق يوسف"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
            />
          </div>

          <div>
            <label htmlFor="student-dob-input" className="block text-xs font-semibold text-ink mb-2">
              تاريخ الميلاد
            </label>
            <input
              id="student-dob-input"
              type="date"
              dir="ltr"
              value={dateOfBirth}
              onChange={(e) => {
                setDateOfBirth(e.target.value);
                if (error) setError('');
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
            />
          </div>
        </div>

        {computedAge !== null && (
          <div className="rounded-xl border border-hairline-subtle bg-canvas px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-ink-muted">
              العمر المحسوب:{' '}
              <span dir="ltr" className="inline-block tabular-nums font-bold text-ink">
                {computedAge}
              </span>{' '}
              سنة
            </span>
            <StatusBadge tone={requiresGuardian ? 'warning' : 'success'}>
              {requiresGuardian
                ? 'دون ١٨ عاماً — يلزم ربط ولي أمر'
                : 'طالب مستقل (+١٨) — ربط ولي الأمر اختياري'}
            </StatusBadge>
          </div>
        )}

        {!isEditing && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="student-email-input" className="block text-xs font-semibold text-ink mb-2">
                البريد الإلكتروني للطالب
              </label>
              <input
                id="student-email-input"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                placeholder="student@rifq.edu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
              />
            </div>

            <div>
              <label htmlFor="student-pass-input" className="block text-xs font-semibold text-ink mb-2">
                كلمة المرور (اختياري — تُولّد مؤقتة إن تُركت فارغة)
              </label>
              <input
                id="student-pass-input"
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="٨ أحرف على الأقل أو اتركها فارغة"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {!isEditing && allowBranchSelection && (
            <div>
              <label htmlFor="student-branch-select" className="block text-xs font-semibold text-ink mb-2">
                الفرع
              </label>
              <select
                id="student-branch-select"
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  setPrimaryGroupId('');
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
            <label htmlFor="student-group-select" className="block text-xs font-semibold text-ink mb-2">
              الحلقة الأساسية (اختياري)
            </label>
            <select
              id="student-group-select"
              value={primaryGroupId}
              onChange={(e) => setPrimaryGroupId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              <option value="">بدون تسكين حالياً</option>
              {branchGroups.map((g) => (
                <option key={g._id} value={g._id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          {isEditing && (
            <div>
              <label htmlFor="student-status-select" className="block text-xs font-semibold text-ink mb-2">
                حالة القيد
              </label>
              <select
                id="student-status-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
              >
                <option value="ACTIVE">نشط</option>
                <option value="INACTIVE">غير نشط</option>
              </select>
            </div>
          )}
        </div>

        {/* Linked Parents Multi-Select */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">
              ربط أولياء الأمور {requiresGuardian ? '(إلزامي)' : '(اختياري)'}
            </span>
            <span className="text-[11px] text-ink-muted">
              المختارون:{' '}
              <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                {selectedParentIds.length}
              </span>
            </span>
          </div>

          {parents.length === 0 ? (
            <div className="rounded-xl border border-hairline-subtle bg-canvas px-4 py-3 text-xs text-ink-muted">
              لا توجد حسابات أولياء أمور مسجلة بعد. أنشئ حساب ولي أمر أولاً من تبويب «أولياء الأمور».
            </div>
          ) : (
            <div className="max-h-40 overflow-y-auto rounded-xl border border-hairline bg-canvas p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {parents.map((parent) => {
                const pid = String(parent._id);
                const checked = selectedParentIds.includes(pid);
                return (
                  <label
                    key={pid}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors duration-150 ${
                      checked
                        ? 'bg-brand-soft border-brand-border text-brand font-semibold'
                        : 'bg-surface border-hairline-subtle text-ink hover:bg-surface-subtle'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleParent(pid)}
                      className="w-4 h-4 rounded border-hairline accent-brand shrink-0"
                    />
                    <span className="truncate">{parent.fullName}</span>
                  </label>
                );
              })}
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
            <span>{isEditing ? 'حفظ التعديلات' : 'تسجيل الطالب'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default StudentFormModal;
