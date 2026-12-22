import { useEffect, useMemo, useState } from 'react';
import { Link2, Loader2, Unlink, Users } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { resolveArabicApiError } from '../../utils/formatters';

export const ParentFormModal = ({
  open,
  onClose,
  branches = [],
  students = [],
  allowBranchSelection = false,
  onSubmitParent,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [branchId, setBranchId] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setBranchId(allowBranchSelection ? String(branches[0]?._id || '') : '');
    setSelectedStudentIds([]);
    setError('');
  }, [allowBranchSelection, branches, open]);

  const branchStudents = useMemo(() => {
    if (!allowBranchSelection || !branchId) return students;
    return students.filter(
      (s) => String(s.branchId?._id || s.branchId || '') === String(branchId)
    );
  }, [allowBranchSelection, branchId, students]);

  const toggleStudent = (sid) => {
    setSelectedStudentIds((prev) =>
      prev.includes(sid) ? prev.filter((id) => id !== sid) : [...prev, sid]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('يرجى إدخال اسم ولي الأمر كاملاً (حرفان على الأقل).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (password && password.length < 8) {
      setError('كلمة المرور يجب أن لا تقل عن ٨ أحرف أو اتركها فارغة لتوليد كلمة مرور مؤقتة.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await onSubmitParent?.({
        fullName: cleanName,
        email: cleanEmail,
        phone: phone.trim(),
        ...(password ? { password } : {}),
        ...(allowBranchSelection && branchId ? { branchId } : {}),
        studentIds: selectedStudentIds,
      });
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إنشاء حساب ولي الأمر حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="إنشاء حساب ولي أمر جديد"
      subtitle="يمكنك ربط الأبناء مباشرة عند الإنشاء أو لاحقاً من جدول أولياء الأمور"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="parent-name-input" className="block text-xs font-semibold text-ink mb-2">
            الاسم الكامل لولي الأمر
          </label>
          <input
            id="parent-name-input"
            type="text"
            maxLength={120}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (error) setError('');
            }}
            placeholder="مثال: م. طارق يوسف"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="parent-email-input" className="block text-xs font-semibold text-ink mb-2">
              البريد الإلكتروني
            </label>
            <input
              id="parent-email-input"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="parent@rifq.edu"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="parent-phone-input" className="block text-xs font-semibold text-ink mb-2">
              رقم الهاتف (اختياري)
            </label>
            <input
              id="parent-phone-input"
              type="tel"
              dir="ltr"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+2010..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 tabular-nums text-start outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {allowBranchSelection && (
            <div>
              <label htmlFor="parent-branch-select" className="block text-xs font-semibold text-ink mb-2">
                الفرع
              </label>
              <select
                id="parent-branch-select"
                value={branchId}
                onChange={(e) => {
                  setBranchId(e.target.value);
                  setSelectedStudentIds([]);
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

          <div className={allowBranchSelection ? '' : 'sm:col-span-2'}>
            <label htmlFor="parent-pass-input" className="block text-xs font-semibold text-ink mb-2">
              كلمة المرور (اختياري — تُولّد مؤقتة إن تُركت فارغة)
            </label>
            <input
              id="parent-pass-input"
              type="password"
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="٨ أحرف على الأقل أو اتركها فارغة"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
            />
          </div>
        </div>

        {branchStudents.length > 0 && (
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-ink">ربط أبناء حاليين (اختياري)</span>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-hairline bg-canvas p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {branchStudents.map((st) => {
                const sid = String(st._id);
                const checked = selectedStudentIds.includes(sid);
                return (
                  <label
                    key={sid}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors duration-150 ${
                      checked
                        ? 'bg-brand-soft border-brand-border text-brand font-semibold'
                        : 'bg-surface border-hairline-subtle text-ink hover:bg-surface-subtle'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStudent(sid)}
                      className="w-4 h-4 rounded border-hairline accent-brand shrink-0"
                    />
                    <span className="truncate">{st.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>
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
            <span>إنشاء حساب ولي الأمر</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const ParentLinkingModal = ({
  open,
  onClose,
  parent,
  allStudents = [],
  onLinkStudent,
  onUnlinkStudent,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [error, setError] = useState('');

  const linkedIds = useMemo(
    () => new Set((parent?.studentIds || []).map((s) => String(s?._id || s))),
    [parent]
  );

  const linkedStudents = useMemo(() => {
    if (!parent) return [];
    const byId = new Map(allStudents.map((s) => [String(s._id), s]));
    return (parent.studentIds || []).map((entry) => {
      const id = String(entry?._id || entry);
      return byId.get(id) || (typeof entry === 'object' ? entry : { _id: id, fullName: 'طالب' });
    });
  }, [allStudents, parent]);

  const unlinkedStudents = useMemo(
    () => allStudents.filter((s) => !linkedIds.has(String(s._id))),
    [allStudents, linkedIds]
  );

  useEffect(() => {
    if (!open) return;
    setSelectedStudentId(String(unlinkedStudents[0]?._id || ''));
    setError('');
  }, [open, unlinkedStudents]);

  const handleLink = async (e) => {
    e.preventDefault();
    if (!parent || !selectedStudentId || busyKey) return;
    setBusyKey('link');
    setError('');
    try {
      await onLinkStudent?.(parent._id, selectedStudentId);
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر ربط الطالب بولي الأمر.'));
    } finally {
      setBusyKey('');
    }
  };

  const handleUnlink = async (studentId) => {
    if (!parent || busyKey) return;
    setBusyKey(`unlink:${studentId}`);
    setError('');
    try {
      await onUnlinkStudent?.(parent._id, studentId);
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر فك ارتباط الطالب بولي الأمر.'));
    } finally {
      setBusyKey('');
    }
  };

  return (
    <Modal
      open={open && Boolean(parent)}
      onClose={onClose}
      title={`الأبناء المرتبطون بـ ${parent?.fullName || 'ولي الأمر'}`}
      subtitle="إدارة الارتباط المتبادل بين حساب ولي الأمر وملفات الطلاب"
      size="md"
      isSubmitting={Boolean(busyKey)}
    >
      <div className="space-y-5">
        <form onSubmit={handleLink} className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3">
          <label htmlFor="link-student-select" className="block text-xs font-semibold text-ink">
            ربط طالب إضافي
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <select
              id="link-student-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={unlinkedStudents.length === 0 || Boolean(busyKey)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-surface border border-hairline text-xs text-ink outline-none focus:border-brand disabled:opacity-50"
            >
              {unlinkedStudents.length === 0 ? (
                <option value="">لا يوجد طلاب متاحون للربط</option>
              ) : (
                unlinkedStudents.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.fullName}
                  </option>
                ))
              )}
            </select>

            <button
              type="submit"
              disabled={!selectedStudentId || Boolean(busyKey)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 disabled:opacity-50 shrink-0"
            >
              {busyKey === 'link' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
              ) : (
                <Link2 className="w-3.5 h-3.5" strokeWidth={1.65} />
              )}
              <span>ربط الطالب</span>
            </button>
          </div>
        </form>

        {error && (
          <p role="alert" className="text-xs font-medium text-status-danger">
            {error}
          </p>
        )}

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-ink">الطلاب المرتبطون حالياً</h4>
            <StatusBadge tone="neutral">
              <span dir="ltr" className="inline-block tabular-nums">
                {linkedStudents.length}
              </span>
            </StatusBadge>
          </div>

          {linkedStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="لا يوجد أبناء مرتبطون بهذا الحساب"
              description="اختر طالباً من القائمة أعلاه لربطه بولي الأمر."
            />
          ) : (
            <div className="divide-y divide-hairline-subtle border border-hairline-subtle rounded-xl bg-surface">
              {linkedStudents.map((st) => {
                const sid = String(st._id);
                const unlinking = busyKey === `unlink:${sid}`;
                return (
                  <div key={sid} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{st.fullName}</p>
                      {typeof st.isIndependent === 'boolean' && (
                        <p className="text-[11px] text-ink-muted mt-0.5">
                          {st.isIndependent ? 'طالب مستقل' : 'طالب دون ١٨ عاماً'}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(busyKey)}
                      onClick={() => handleUnlink(sid)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-status-danger hover:bg-status-danger-bg transition-colors duration-150 disabled:opacity-50"
                    >
                      {unlinking ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                      ) : (
                        <Unlink className="w-3.5 h-3.5" strokeWidth={1.65} />
                      )}
                      <span>فك الارتباط</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
