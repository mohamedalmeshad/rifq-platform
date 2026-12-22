import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { managerApi } from '../../api/managerApi';
import { Modal } from '../ui/Modal';
import { resolveArabicApiError } from '../../utils/formatters';

export const CreateTeacherModal = ({ open, onClose, onCreated }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName('');
    setEmail('');
    setPassword('');
    setError('');
  }, [open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (cleanName.length < 2) {
      setError('يرجى إدخال اسم المعلم كاملاً (حرفان على الأقل).');
      return;
    }
    if (!emailRegex.test(cleanEmail)) {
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
      const created = await managerApi.createTeacherUser({
        fullName: cleanName,
        email: cleanEmail,
        password,
      });
      onCreated?.(created);
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إنشاء حساب المعلم حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="إضافة معلم جديد للفرع"
      subtitle="يُنشأ حساب المعلم وملفه التعليمي مرتبطاً تلقائياً بفرعك الحالي"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="teacher-fullname-input" className="block text-xs font-semibold text-ink mb-2">
            الاسم الكامل للمعلم
          </label>
          <input
            id="teacher-fullname-input"
            type="text"
            maxLength={120}
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (error) setError('');
            }}
            placeholder="مثال: الشيخ عبد الله محمود"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <div>
          <label htmlFor="teacher-email-input" className="block text-xs font-semibold text-ink mb-2">
            البريد الإلكتروني
          </label>
          <input
            id="teacher-email-input"
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            placeholder="teacher@rifq.edu"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <div>
          <label htmlFor="teacher-password-input" className="block text-xs font-semibold text-ink mb-2">
            كلمة المرور الابتدائية (٨ أحرف على الأقل)
          </label>
          <input
            id="teacher-password-input"
            type="password"
            dir="ltr"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 text-start outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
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
            <span>إنشاء حساب المعلم</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateTeacherModal;
