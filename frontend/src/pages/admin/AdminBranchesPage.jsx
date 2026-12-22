import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Building2, Loader2, Pencil, Plus, Power, Search, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { adminApi } from '../../api/adminApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { KpiRowSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { BranchFormModal } from '../../components/admin/BranchFormModal';
import { resolveArabicApiError } from '../../utils/formatters';

export const AdminBranchesPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [branches, setBranches] = useState([]);
  const [managerUsers, setManagerUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(searchParams.get('action') === 'create');
  const [editingBranch, setEditingBranch] = useState(null);
  const [togglingId, setTogglingId] = useState('');

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      adminApi.listBranches({ limit: 100 }, { signal }),
      adminApi.listUsers({ role: 'MANAGER', limit: 100 }, { signal }),
      adminApi.listGroups({ limit: 100 }, { signal }),
      adminApi.listStudents({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات الفروع.')
      );
      setLoading(false);
      return;
    }

    const [branchesRes, managersRes, groupsRes, studentsRes] = results;
    if (branchesRes.status === 'fulfilled') setBranches(branchesRes.value.items);
    if (managersRes.status === 'fulfilled') setManagerUsers(managersRes.value.items);
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);
    if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get('action') === 'create') {
      setEditingBranch(null);
      setModalOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const branchMetrics = useMemo(() => {
    const groupMap = new Map();
    const studentMap = new Map();
    groups.forEach((g) => {
      const bid = String(g.branchId?._id || g.branchId || '');
      if (bid) groupMap.set(bid, (groupMap.get(bid) || 0) + 1);
    });
    students.forEach((s) => {
      const bid = String(s.branchId?._id || s.branchId || '');
      if (bid) studentMap.set(bid, (studentMap.get(bid) || 0) + 1);
    });
    return { groupMap, studentMap };
  }, [groups, students]);

  const filteredBranches = useMemo(() => {
    const term = search.trim().toLowerCase();
    return branches.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (term) {
        const nameMatch = String(b.name || '').toLowerCase().includes(term);
        const addrMatch = String(b.address || '').toLowerCase().includes(term);
        const mgrMatch = String(b.managerUserId?.email || '').toLowerCase().includes(term);
        if (!nameMatch && !addrMatch && !mgrMatch) return false;
      }
      return true;
    });
  }, [branches, search, statusFilter]);

  const activeCount = useMemo(
    () => branches.filter((b) => b.status === 'ACTIVE').length,
    [branches]
  );

  const handleToggleBranchStatus = async (branch) => {
    if (togglingId) return;
    const nextStatus = branch.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setTogglingId(branch._id);
    try {
      await adminApi.updateBranch(branch._id, { status: nextStatus });
      toast.success(nextStatus === 'ACTIVE' ? 'تم تفعيل الفرع.' : 'تم إيقاف الفرع مؤقتاً.');
      await loadData();
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر تحديث حالة الفرع.'));
    } finally {
      setTogglingId('');
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="الإدارة العامة / الفروع"
          title="إدارة الفروع"
          subtitle="عرض وإضافة وتحديث فروع الأكاديمية وتعيين مديري الفروع"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="الإدارة العامة / الفروع"
        title="إدارة الفروع"
        subtitle="عرض وإضافة وتحديث فروع الأكاديمية وتعيين مديري الفروع"
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingBranch(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
          >
            <Plus className="w-4 h-4" strokeWidth={1.65} />
            <span>إضافة فرع جديد</span>
          </button>
        }
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي الفروع"
            value={branches.length}
            subtitle={`${activeCount} فروع نشطة`}
            subtitleTone="emerald"
            icon={Building2}
            tone="emerald"
          />
          <StatCard
            title="إجمالي الحلقات"
            value={groups.length}
            subtitle="موزعة على فروع الأكاديمية"
            icon={BookOpen}
            tone="slate"
          />
          <StatCard
            title="الطلاب المسجلون"
            value={students.length}
            subtitle="عبر جميع الفروع"
            icon={Users}
            tone="amber"
          />
        </div>
      )}

      <div className="bg-surface border border-hairline rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="admin-branch-search" className="sr-only">
            ابحث عن فرع
          </label>
          <Search
            className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            strokeWidth={1.65}
          />
          <input
            id="admin-branch-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الفرع أو العنوان أو مدير الفرع..."
            className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
          />
        </div>

        <select
          aria-label="تصفية حالة الفرع"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
        >
          <option value="ALL">جميع الحالات</option>
          <option value="ACTIVE">نشط</option>
          <option value="INACTIVE">متوقف</option>
        </select>
      </div>

      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={4} />
          </div>
        ) : filteredBranches.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={Building2}
              title="لا توجد فروع مطابقة"
              description="أضف فرعاً جديداً للأكاديمية أو عدّل خيارات البحث."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
                  <th className="py-3.5 px-4 text-start">اسم الفرع</th>
                  <th className="py-3.5 px-4 text-start">العنوان والهاتف</th>
                  <th className="py-3.5 px-4 text-start">مدير الفرع</th>
                  <th className="py-3.5 px-4 text-start">الحلقات</th>
                  <th className="py-3.5 px-4 text-start">الطلاب</th>
                  <th className="py-3.5 px-4 text-start">الحالة</th>
                  <th className="py-3.5 px-4 text-start">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle text-xs">
                {filteredBranches.map((branch) => {
                  const isActive = branch.status === 'ACTIVE';
                  const busyThis = togglingId === branch._id;

                  return (
                    <tr
                      key={branch._id}
                      className="hover:bg-canvas transition-colors duration-150 align-middle"
                    >
                      <td className="py-3.5 px-4 font-bold text-ink text-sm">{branch.name}</td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        <p>{branch.address || '—'}</p>
                        {branch.phone && (
                          <p dir="ltr" className="text-[11px] tabular-nums text-start mt-0.5">
                            {branch.phone}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        <span dir="ltr" className="inline-block">
                          {branch.managerUserId?.email || 'غير معيّن'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {branchMetrics.groupMap.get(String(branch._id)) || 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {branchMetrics.studentMap.get(String(branch._id)) || 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge tone={isActive ? 'success' : 'neutral'} dot>
                          {isActive ? 'نشط' : 'متوقف'}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBranch(branch);
                              setModalOpen(true);
                            }}
                            aria-label={`تعديل ${branch.name}`}
                            className="p-1.5 rounded-lg border border-hairline bg-surface hover:bg-canvas text-ink-muted hover:text-ink transition-colors duration-150"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.65} />
                          </button>

                          <button
                            type="button"
                            disabled={Boolean(togglingId)}
                            onClick={() => handleToggleBranchStatus(branch)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors duration-150 disabled:opacity-50 ${
                              isActive
                                ? 'border-hairline bg-surface hover:bg-status-danger-bg hover:border-status-danger-border text-ink-muted hover:text-status-danger'
                                : 'border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand'
                            }`}
                          >
                            {busyThis ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
                            ) : (
                              <Power className="w-3.5 h-3.5" strokeWidth={1.65} />
                            )}
                            <span>{isActive ? 'إيقاف' : 'تفعيل'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <BranchFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingBranch(null);
        }}
        editingBranch={editingBranch}
        managerUsers={managerUsers}
        onSaved={async (wasEditing) => {
          toast.success(wasEditing ? 'تم تحديث بيانات الفرع بنجاح.' : 'تم إنشاء الفرع الجديد بنجاح.');
          await loadData();
        }}
      />
    </div>
  );
};

export default AdminBranchesPage;
