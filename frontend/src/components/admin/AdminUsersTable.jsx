import { Loader2, LockOpen, Power, Users } from 'lucide-react';
import { TableSkeleton } from '../ui/Skeleton';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { ROLE_ARABIC_LABELS } from '../../utils/formatters';

const ROLE_TONES = {
  ADMIN: 'danger',
  MANAGER: 'blue',
  TEACHER: 'success',
  STUDENT: 'neutral',
  PARENT: 'warning',
};

export const AdminUsersTable = ({
  users,
  loading,
  branchNameById,
  currentUserId,
  togglingUserId,
  onToggleUserStatus,
}) => (
  <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
    {loading ? (
      <div className="p-5">
        <TableSkeleton rows={6} />
      </div>
    ) : users.length === 0 ? (
      <div className="p-6">
        <EmptyState icon={Users} title="لا توجد حسابات مطابقة للتصفية" />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
              <th className="py-3.5 px-4 text-start">البريد الإلكتروني</th>
              <th className="py-3.5 px-4 text-start">الدور الوظيفي</th>
              <th className="py-3.5 px-4 text-start">الفرع المعيّن</th>
              <th className="py-3.5 px-4 text-start">حالة الحساب</th>
              <th className="py-3.5 px-4 text-start">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-subtle text-xs">
            {users.map((u) => {
              const isSelf = String(u._id) === currentUserId;
              const isActive = u.status === 'ACTIVE';
              const isLocked = Boolean(u.lockUntil && new Date(u.lockUntil).getTime() > Date.now());
              const isBusy = togglingUserId === u._id;

              return (
                <tr
                  key={u._id}
                  className="hover:bg-canvas transition-colors duration-150 align-middle"
                >
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    <span dir="ltr" className="inline-block">
                      {u.email}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge tone={ROLE_TONES[u.role] || 'neutral'}>
                      {ROLE_ARABIC_LABELS[u.role] || u.role}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4 text-ink-muted">
                    {u.branchId
                      ? branchNameById.get(String(u.branchId)) || 'فرع مسجل'
                      : 'الإدارة العامة'}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <StatusBadge tone={isActive ? 'success' : 'neutral'} dot>
                        {isActive ? 'نشط' : 'متوقف'}
                      </StatusBadge>
                      {isLocked && <StatusBadge tone="danger">مقفل مؤقتاً</StatusBadge>}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    {isSelf ? (
                      <span className="text-[11px] text-ink-muted">حسابك الحالي</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        {isLocked && (
                          <button
                            type="button"
                            disabled={Boolean(togglingUserId)}
                            onClick={() => onToggleUserStatus(u, true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-brand-border bg-brand-soft text-brand text-xs font-semibold hover:bg-brand hover:text-ivory transition-colors duration-150"
                          >
                            <LockOpen className="w-3.5 h-3.5" strokeWidth={1.65} />
                            <span>فك القفل</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={Boolean(togglingUserId)}
                          onClick={() => onToggleUserStatus(u, false)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors duration-150 disabled:opacity-50 ${
                            isActive
                              ? 'border-hairline bg-surface hover:bg-status-danger-bg hover:border-status-danger-border text-ink-muted hover:text-status-danger'
                              : 'border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand'
                          }`}
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                          ) : (
                            <Power className="w-3.5 h-3.5" strokeWidth={1.65} />
                          )}
                          <span>{isActive ? 'إيقاف' : 'تفعيل'}</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export default AdminUsersTable;
