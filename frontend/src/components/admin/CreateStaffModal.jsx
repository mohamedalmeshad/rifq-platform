import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import { Modal } from '../ui/Modal';
import { resolveArabicApiError } from '../../utils/formatters';

export const CreateStaffModal = ({ open, onClose, branches = [], onCreated }) => {
  const [role, setRole] = useState('MANAGER');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [branchId, setBranchId] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRole('MANAGER');
    setFullName('');
    setEmail('');
    setPassword('');
    setBranchId(String(branches[0]?._id || ''));
    setError('');
  }, [branches, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (role === 'TEACHER' && cleanName.length < 2) {
      setError('الاسم الكامل مطلوب عند إنشاء حساب معلم.');
      return;
    }
    if (role === 'TEACHER' && !branchId) {
      setError('يرجى تحديد الفرع عند إنشاء حساب معلم.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (password.length < 8) {
      setError('يجب أن تتكون كلمة المرور من ٨ أحرف على الأقل.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      await adminApi.createStaffUser({
        role,
        email: cleanEmail,
        password,
        ...(cleanName ? { fullName: cleanName } : {}),
        ...(branchId ? { branchId } : {}),
      });
      onCreated?.();
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إنشاء الحساب حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="إضافة موظف جديد"
      subtitle="إنشاء حساب مدير فرع أو معلم وربطه بالفرع المناسب"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="الدور الوظيفي">
          {[
            { value: 'MANAGER', label: 'مدير فرع' },
            { value: 'TEACHER', label: 'معلم حلقات' },
          ].map((opt) => {
            const active = role === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setRole(opt.value);
                  if (error) setError('');
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-colors duration-150 ${
                  active
                    ? 'bg-brand-soft text-brand border-brand-border'
                    : 'bg-surface text-ink-muted border-hairline hover:bg-canvas hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div>
          <label htmlFor="staff-name-input" className="block text-xs font-semibold text-ink mb-2">
            الاسم الكامل {role === 'TEACHER' ? '(مطلوب)' : '(اختياري)'}
          </label>
          <input
            id="staff-name-input"
            type="text"
            maxLength={120}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (error) setError('');
            }}
            placeholder={role === 'TEACHER' ? 'مثال: الشيخ إبراهيم المنشاوي' : 'مثال: أ. محمود عبد الرحمن'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
          />
        </div>

        <div>
          <label htmlFor="staff-branch-select" className="block text-xs font-semibold text-ink mb-2">
            الفرع المعيّن {role === 'TEACHER' ? '(مطلوب)' : '(اختياري)'}
          </label>
          <select
            id="staff-branch-select"
            value={branchId}
            onChange={(e) => {
              setBranchId(e.target.value);
              if (error) setError('');
            }}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
          >
            {role === 'MANAGER' && <option value="">تعيين لاحقاً</option>}
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="staff-email-input" className="block text-xs font-semibold text-ink mb-2">
            البريد الإلكتروني
          </label>
          <input
            id="staff-email-input"
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            placeholder="name@rifq.edu"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
          />
        </div>

        <div>
          <label htmlFor="staff-password-input" className="block text-xs font-semibold text-ink mb-2">
            كلمة المرور (٨ أحرف على الأقل)
          </label>
          <input
            id="staff-password-input"
            type="password"
            dir="ltr"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand"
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
            <span>إنشاء الحساب</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateStaffModal;
