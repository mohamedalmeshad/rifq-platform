import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import { Modal } from '../ui/Modal';
import { resolveArabicApiError } from '../../utils/formatters';

export const BranchFormModal = ({
  open,
  onClose,
  editingBranch = null,
  managerUsers = [],
  onSaved,
}) => {
  const isEditing = Boolean(editingBranch);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [managerUserId, setManagerUserId] = useState('');
  const [status, setStatus] = useState('ACTIVE');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Only ACTIVE MANAGER accounts are accepted by backend validateManagerUser
  const activeManagers = useMemo(
    () => managerUsers.filter((u) => u.role === 'MANAGER' && u.status === 'ACTIVE'),
    [managerUsers]
  );

  useEffect(() => {
    if (!open) return;

    if (editingBranch) {
      setName(editingBranch.name || '');
      setAddress(editingBranch.address || '');
      setPhone(editingBranch.phone || '');
      setManagerUserId(
        String(editingBranch.managerUserId?._id || editingBranch.managerUserId || '')
      );
      setStatus(editingBranch.status || 'ACTIVE');
    } else {
      setName('');
      setAddress('');
      setPhone('');
      setManagerUserId('');
      setStatus('ACTIVE');
    }
    setError('');
  }, [editingBranch, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('يرجى إدخال اسم واضح للفرع (حرفان على الأقل).');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const payload = {
        name: cleanName,
        address: address.trim(),
        phone: phone.trim(),
        managerUserId: managerUserId || null,
        status,
      };

      if (isEditing) {
        await adminApi.updateBranch(editingBranch._id, payload);
      } else {
        await adminApi.createBranch(payload);
      }
      onSaved?.(isEditing);
      onClose?.();
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر حفظ بيانات الفرع حالياً.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? 'تعديل بيانات الفرع' : 'إضافة فرع جديد'}
      subtitle="أدخل بيانات الفرع وعيّن مدير الفرع المسؤول من حسابات المديرين النشطين"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="branch-name-input" className="block text-xs font-semibold text-ink mb-2">
            اسم الفرع
          </label>
          <input
            id="branch-name-input"
            type="text"
            maxLength={120}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="مثال: فرع الإسكندرية"
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10"
          />
        </div>

        <div>
          <label htmlFor="branch-address-input" className="block text-xs font-semibold text-ink mb-2">
            العنوان (اختياري)
          </label>
          <input
            id="branch-address-input"
            type="text"
            maxLength={300}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="المدينة والحي..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="branch-phone-input" className="block text-xs font-semibold text-ink mb-2">
              رقم الهاتف (اختياري)
            </label>
            <input
              id="branch-phone-input"
              type="tel"
              dir="ltr"
              maxLength={30}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+20..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink tabular-nums text-start outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="branch-status-select" className="block text-xs font-semibold text-ink mb-2">
              حالة الفرع
            </label>
            <select
              id="branch-status-select"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
            >
              <option value="ACTIVE">نشط</option>
              <option value="INACTIVE">متوقف</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="branch-manager-select" className="block text-xs font-semibold text-ink mb-2">
            مدير الفرع (اختياري)
          </label>
          <select
            id="branch-manager-select"
            value={managerUserId}
            onChange={(e) => setManagerUserId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface border border-hairline text-sm text-ink outline-none focus:border-brand"
          >
            <option value="">بدون تعيين مدير حالياً</option>
            {activeManagers.map((mgr) => (
              <option key={mgr._id} value={mgr._id}>
                {mgr.email}
              </option>
            ))}
          </select>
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
            <span>{isEditing ? 'حفظ التعديلات' : 'إنشاء الفرع'}</span>
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default BranchFormModal;
