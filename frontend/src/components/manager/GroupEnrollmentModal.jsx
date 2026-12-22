import { useEffect, useMemo, useState } from 'react';
import { Loader2, UserMinus, UserPlus, Users } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { resolveArabicApiError } from '../../utils/formatters';

export const GroupEnrollmentModal = ({
  open,
  onClose,
  group,
  allStudents = [],
  onEnrollStudent,
  onRemoveStudent,
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  const groupBranchId = String(group?.branchId?._id || group?.branchId || '');

  const enrolledIds = useMemo(
    () => new Set((group?.studentIds || []).map((s) => String(s?._id || s))),
    [group]
  );

  const enrolledStudents = useMemo(() => {
    if (!group) return [];
    const byId = new Map(allStudents.map((s) => [String(s._id), s]));
    return (group.studentIds || []).map((entry) => {
      const id = String(entry?._id || entry);
      return byId.get(id) || (typeof entry === 'object' ? entry : { _id: id, fullName: 'طالب' });
    });
  }, [allStudents, group]);

  const availableStudents = useMemo(
    () =>
      allStudents.filter((st) => {
        const sid = String(st._id);
        const stBranch = String(st.branchId?._id || st.branchId || '');
        const branchMatches = !groupBranchId || !stBranch || stBranch === groupBranchId;
        return branchMatches && !enrolledIds.has(sid);
      }),
    [allStudents, enrolledIds, groupBranchId]
  );

  useEffect(() => {
    if (!open) return;
    setSelectedStudentId(String(availableStudents[0]?._id || ''));
    setError('');
  }, [availableStudents, open]);

  const handleEnroll = async (e) => {
    e.preventDefault();
    if (!group || !selectedStudentId || busyId) return;
    setBusyId('enroll');
    setError('');
    try {
      await onEnrollStudent?.(group._id, selectedStudentId);
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إلحاق الطالب بالحلقة.'));
    } finally {
      setBusyId('');
    }
  };

  const handleRemove = async (studentId) => {
    if (!group || busyId) return;
    setBusyId(`remove:${studentId}`);
    setError('');
    try {
      await onRemoveStudent?.(group._id, studentId);
    } catch (err) {
      setError(resolveArabicApiError(err, 'تعذّر إزالة الطالب من الحلقة.'));
    } finally {
      setBusyId('');
    }
  };

  return (
    <Modal
      open={open && Boolean(group)}
      onClose={onClose}
      title={`إدارة طلاب ${group?.name || 'الحلقة'}`}
      subtitle="إلحاق طلاب نفس الفرع بالحلقة أو إزالتهم مع التحديث التلقائي لسجلاتهم"
      size="md"
      isSubmitting={Boolean(busyId)}
    >
      <div className="space-y-5">
        <form onSubmit={handleEnroll} className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-3">
          <label htmlFor="enroll-student-select" className="block text-xs font-semibold text-ink">
            إلحاق طالب جديد بالحلقة
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <select
              id="enroll-student-select"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={availableStudents.length === 0 || Boolean(busyId)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-surface border border-hairline text-xs text-ink outline-none focus:border-brand disabled:opacity-50"
            >
              {availableStudents.length === 0 ? (
                <option value="">جميع طلاب الفرع مسجلون في هذه الحلقة</option>
              ) : (
                availableStudents.map((st) => (
                  <option key={st._id} value={st._id}>
                    {st.fullName}
                  </option>
                ))
              )}
            </select>

            <button
              type="submit"
              disabled={!selectedStudentId || Boolean(busyId)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 disabled:opacity-50 shrink-0"
            >
              {busyId === 'enroll' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
              ) : (
                <UserPlus className="w-3.5 h-3.5" strokeWidth={1.65} />
              )}
              <span>إلحاق بالحلقة</span>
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
            <h4 className="text-xs font-bold text-ink">الطلاب المسجلون حالياً</h4>
            <StatusBadge tone="neutral">
              <span dir="ltr" className="inline-block tabular-nums">
                {enrolledStudents.length}
              </span>
            </StatusBadge>
          </div>

          {enrolledStudents.length === 0 ? (
            <EmptyState
              icon={Users}
              title="لا يوجد طلاب مسجلون في هذه الحلقة"
              description="اختر طالباً من القائمة أعلاه لإلحاقه بهذه الحلقة."
            />
          ) : (
            <div className="divide-y divide-hairline-subtle border border-hairline-subtle rounded-xl bg-surface">
              {enrolledStudents.map((st) => {
                const sid = String(st._id);
                const removingThis = busyId === `remove:${sid}`;
                return (
                  <div
                    key={sid}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-ink truncate">{st.fullName}</p>
                      {typeof st.isIndependent === 'boolean' && (
                        <p className="text-[11px] text-ink-muted mt-0.5">
                          {st.isIndependent ? 'طالب مستقل' : 'بمتابعة ولي الأمر'}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => handleRemove(sid)}
                      aria-label={`إزالة ${st.fullName} من الحلقة`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-status-danger hover:bg-status-danger-bg transition-colors duration-150 disabled:opacity-50"
                    >
                      {removingThis ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                      ) : (
                        <UserMinus className="w-3.5 h-3.5" strokeWidth={1.65} />
                      )}
                      <span>إزالة</span>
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

export default GroupEnrollmentModal;
