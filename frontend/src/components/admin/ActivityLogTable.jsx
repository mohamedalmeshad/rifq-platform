import { History } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { TableSkeleton } from '../ui/Skeleton';
import {
  ROLE_ARABIC_LABELS,
  formatArabicDateTime,
  formatAuditAction,
} from '../../utils/formatters';

export const ActivityLogTable = ({
  logs = [],
  loading = false,
  emptyTitle = 'لا توجد أنشطة مسجلة حالياً',
  emptyDescription = 'ستظهر العمليات الإدارية والأكاديمية المسجلة هنا فور حدوثها.',
}) => {
  if (loading) {
    return (
      <div className="p-5">
        <TableSkeleton rows={6} />
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="p-6">
        <EmptyState icon={History} title={emptyTitle} description={emptyDescription} />
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-start border-collapse">
        <thead>
          <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
            <th className="py-3.5 px-4 text-start">النشاط</th>
            <th className="py-3.5 px-4 text-start">القسم</th>
            <th className="py-3.5 px-4 text-start">المنفذ</th>
            <th className="py-3.5 px-4 text-start">الدور</th>
            <th className="py-3.5 px-4 text-start">التوقيت</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline-subtle text-xs">
          {logs.map((entry) => {
            const meta = formatAuditAction(entry.action);
            const performerRole = entry.performedBy?.role
              ? ROLE_ARABIC_LABELS[entry.performedBy.role] || entry.performedBy.role
              : 'تلقائي';

            return (
              <tr
                key={entry._id}
                className="hover:bg-canvas transition-colors duration-150 align-middle"
              >
                <td className="py-3.5 px-4 font-semibold text-ink">{meta.label}</td>
                <td className="py-3.5 px-4">
                  <StatusBadge tone={meta.tone}>{meta.category}</StatusBadge>
                </td>
                <td className="py-3.5 px-4 text-ink-muted">
                  {entry.performedBy?.email ? (
                    <span dir="ltr" className="inline-block">
                      {entry.performedBy.email}
                    </span>
                  ) : (
                    'النظام'
                  )}
                </td>
                <td className="py-3.5 px-4 text-ink-muted">{performerRole}</td>
                <td className="py-3.5 px-4 text-ink-muted whitespace-nowrap">
                  {formatArabicDateTime(entry.timestamp || entry.createdAt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default ActivityLogTable;
