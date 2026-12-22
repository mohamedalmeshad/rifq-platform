import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { adminApi } from '../../api/adminApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { ActivityLogTable } from '../../components/admin/ActivityLogTable';
import { resolveArabicApiError } from '../../utils/formatters';

const CATEGORY_FILTERS = [
  { value: '', label: 'جميع الأنشطة' },
  { value: 'BRANCH', label: 'الفروع' },
  { value: 'USER', label: 'الحسابات والموظفون' },
  { value: 'STUDENT', label: 'الطلاب' },
  { value: 'PARENT', label: 'أولياء الأمور' },
  { value: 'GROUP', label: 'الحلقات' },
  { value: 'ATTENDANCE', label: 'الحضور' },
  { value: 'QURAN_PROGRESS', label: 'التسميع القرآني' },
  { value: 'REVISION_PLAN', label: 'خطط المراجعة' },
  { value: 'EVALUATION', label: 'التقييمات' },
  { value: 'NOTIFICATION_BROADCAST', label: 'الإعلانات العامة' },
];

export const AdminActivityLogPage = () => {
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });

  const [actionCategory, setActionCategory] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const loadLogs = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setLoadError('');

    try {
      const params = {
        page,
        limit: 20,
        ...(actionCategory ? { action: actionCategory } : {}),
        ...(fromDate ? { from: new Date(fromDate).toISOString() } : {}),
        ...(toDate ? { to: new Date(`${toDate}T23:59:59`).toISOString() } : {}),
      };

      const res = await adminApi.listActivityLogs(params, { signal: controller.signal });
      if (controller.signal.aborted) return;

      setLogs(res.items);
      setPagination({
        page: res.pagination?.page ?? page,
        totalPages: res.pagination?.totalPages ?? 1,
        totalItems: res.pagination?.totalItems ?? res.items.length,
      });
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setLoadError(resolveArabicApiError(err, 'تعذّر تحميل سجل النشاط حالياً.'));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [actionCategory, fromDate, page, toDate]);

  useEffect(() => {
    loadLogs();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadLogs]);

  const handleResetFilters = () => {
    setActionCategory('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="الإدارة العامة / سجل النشاط"
          title="سجل النشاط"
          subtitle="متابعة العمليات الإدارية والأكاديمية المسجلة عبر جميع فروع الأكاديمية"
        />
        <ErrorState message={loadError} onRetry={loadLogs} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="الإدارة العامة / سجل النشاط"
        title="سجل النشاط"
        subtitle="متابعة العمليات الإدارية والأكاديمية المسجلة عبر جميع فروع الأكاديمية"
        actions={
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink transition-colors duration-150"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.65} />
            <span>تحديث السجل</span>
          </button>
        }
      />

      {/* Filters Toolbar */}
      <div className="bg-surface border border-hairline rounded-2xl p-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[200px]">
          <label htmlFor="audit-category-select" className="block text-[11px] font-semibold text-ink-muted mb-1">
            نوع النشاط
          </label>
          <select
            id="audit-category-select"
            value={actionCategory}
            onChange={(e) => {
              setActionCategory(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 rounded-xl bg-canvas border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
          >
            {CATEGORY_FILTERS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="audit-from-date" className="block text-[11px] font-semibold text-ink-muted mb-1">
            من تاريخ
          </label>
          <input
            id="audit-from-date"
            type="date"
            dir="ltr"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink tabular-nums outline-none focus:border-brand"
          />
        </div>

        <div>
          <label htmlFor="audit-to-date" className="block text-[11px] font-semibold text-ink-muted mb-1">
            إلى تاريخ
          </label>
          <input
            id="audit-to-date"
            type="date"
            dir="ltr"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink tabular-nums outline-none focus:border-brand"
          />
        </div>

        {(actionCategory || fromDate || toDate) && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="px-3.5 py-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink-muted hover:text-ink transition-colors duration-150"
          >
            مسح التصفية
          </button>
        )}
      </div>

      {/* Table + Pagination */}
      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        <ActivityLogTable
          logs={logs}
          loading={loading}
          emptyTitle="لا توجد أنشطة مطابقة لمعايير التصفية"
          emptyDescription="جرّب توسيع النطاق الزمني أو اختيار جميع الأنشطة."
        />

        {!loading && pagination.totalItems > 0 && (
          <div className="px-5 py-3.5 border-t border-hairline bg-canvas flex flex-wrap items-center justify-between gap-3 text-xs text-ink-muted">
            <span>
              إجمالي السجلات:{' '}
              <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                {pagination.totalItems}
              </span>{' '}
              — الصفحة{' '}
              <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                {pagination.page} / {pagination.totalPages}
              </span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-subtle text-xs font-semibold text-ink disabled:opacity-40 transition-colors duration-150"
              >
                <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.65} />
                <span>السابق</span>
              </button>

              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-surface-subtle text-xs font-semibold text-ink disabled:opacity-40 transition-colors duration-150"
              >
                <span>التالي</span>
                <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminActivityLogPage;
