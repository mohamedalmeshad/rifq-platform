import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Building2, GraduationCap, History, Plus, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { adminApi } from '../../api/adminApi';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import {
  ROLE_ARABIC_LABELS,
  formatArabicDateTime,
  formatAuditAction,
  resolveArabicApiError,
} from '../../utils/formatters';

export const AdminDashboard = () => {
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [branches, setBranches] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activities, setActivities] = useState([]);
  const [totals, setTotals] = useState({
    branches: 0,
    users: 0,
    students: 0,
    groups: 0,
  });

  const loadDashboard = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      adminApi.listBranches({ limit: 50 }, { signal }),
      adminApi.listUsers({ limit: 1 }, { signal }),
      adminApi.listStudents({ limit: 1 }, { signal }),
      adminApi.listGroups({ limit: 100 }, { signal }),
      adminApi.listActivityLogs({ limit: 6 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات لوحة الإدارة العامة.')
      );
      setLoading(false);
      return;
    }

    const [branchesRes, usersRes, studentsRes, groupsRes, auditsRes] = results;

    const loadedBranches = branchesRes.status === 'fulfilled' ? branchesRes.value.items : [];
    const loadedGroups = groupsRes.status === 'fulfilled' ? groupsRes.value.items : [];

    setBranches(loadedBranches);
    setGroups(loadedGroups);
    if (auditsRes.status === 'fulfilled') setActivities(auditsRes.value.items);

    setTotals({
      branches:
        branchesRes.status === 'fulfilled'
          ? branchesRes.value.pagination?.totalItems ?? loadedBranches.length
          : 0,
      users:
        usersRes.status === 'fulfilled' ? usersRes.value.pagination?.totalItems ?? 0 : 0,
      students:
        studentsRes.status === 'fulfilled' ? studentsRes.value.pagination?.totalItems ?? 0 : 0,
      groups:
        groupsRes.status === 'fulfilled'
          ? groupsRes.value.pagination?.totalItems ?? loadedGroups.length
          : 0,
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadDashboard]);

  const groupCountsByBranch = useMemo(() => {
    const map = new Map();
    groups.forEach((g) => {
      const bid = String(g.branchId?._id || g.branchId || '');
      if (bid) map.set(bid, (map.get(bid) || 0) + 1);
    });
    return map;
  }, [groups]);

  const activeBranchesCount = useMemo(
    () => branches.filter((b) => b.status === 'ACTIVE').length,
    [branches]
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="الإدارة العامة للأكاديمية"
          subtitle="نظرة شاملة على جميع الفروع والحسابات والحلقات وآخر الأنشطة المسجلة"
        />
        <ErrorState message={loadError} onRetry={loadDashboard} />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="الإدارة العامة للأكاديمية"
        subtitle="نظرة شاملة على جميع الفروع والحسابات والحلقات وآخر الأنشطة المسجلة"
        actions={
          <Link
            to="/admin/branches?action=create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
          >
            <Plus className="w-4 h-4" strokeWidth={1.65} />
            <span>إضافة فرع جديد</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="فروع الأكاديمية"
          value={totals.branches}
          subtitle={`${activeBranchesCount} فروع نشطة`}
          subtitleTone="emerald"
          icon={Building2}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="إجمالي الحسابات"
          value={totals.users}
          subtitle="مديرون، معلمون، طلاب، وأولياء أمور"
          icon={Users}
          tone="slate"
        />
        <StatCard
          loading={loading}
          title="إجمالي الطلاب"
          value={totals.students}
          subtitle="عبر كافة فروع الأكاديمية"
          icon={GraduationCap}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="الحلقات التعليمية"
          value={totals.groups}
          subtitle="قرآن كريم، تجويد، وعلوم شرعية"
          icon={BookOpen}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Branches Overview Table */}
        <section className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">نظرة عامة على الفروع</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                حالة الفروع المسجلة ومديرو الفروع وعدد الحلقات في كل فرع
              </p>
            </div>
            <Link
              to="/admin/branches"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
            >
              <span>إدارة الفروع</span>
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : branches.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="لا توجد فروع مسجلة بعد"
              description="ابدأ بإضافة أول فرع للأكاديمية وتعيين مديره."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
                    <th className="py-3 px-3 text-start rounded-s-xl">الفرع</th>
                    <th className="py-3 px-3 text-start">مدير الفرع</th>
                    <th className="py-3 px-3 text-start">الحلقات</th>
                    <th className="py-3 px-3 text-start rounded-e-xl">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline-subtle text-xs">
                  {branches.slice(0, 6).map((branch) => (
                    <tr
                      key={branch._id}
                      className="hover:bg-canvas transition-colors duration-150 align-middle"
                    >
                      <td className="py-3.5 px-3">
                        <p className="font-bold text-ink text-sm">{branch.name}</p>
                        {branch.address && (
                          <p className="text-[11px] text-ink-muted mt-0.5 truncate max-w-[200px]">
                            {branch.address}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-ink-muted">
                        {branch.managerUserId?.email ? (
                          <span dir="ltr" className="inline-block">
                            {branch.managerUserId.email}
                          </span>
                        ) : (
                          'غير معيّن'
                        )}
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-ink">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {groupCountsByBranch.get(String(branch._id)) || 0}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge tone={branch.status === 'ACTIVE' ? 'success' : 'neutral'} dot>
                          {branch.status === 'ACTIVE' ? 'نشط' : 'متوقف'}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Academy Activity */}
        <section className="lg:col-span-5 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">آخر الأنشطة</h2>
              <p className="text-xs text-ink-muted mt-0.5">أحدث الإجراءات المسجلة في الأكاديمية</p>
            </div>
            <Link
              to="/admin/audits"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
            >
              <span>عرض السجل</span>
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
            </Link>
          </div>

          {loading ? (
            <CardListSkeleton rows={4} />
          ) : activities.length === 0 ? (
            <EmptyState icon={History} title="لا توجد أنشطة مسجلة مؤخراً" />
          ) : (
            <div className="divide-y divide-hairline-subtle">
              {activities.map((item) => {
                const parsed = formatAuditAction(item.action);
                const roleLabel = item.performedBy?.role
                  ? ROLE_ARABIC_LABELS[item.performedBy.role] || item.performedBy.role
                  : '';

                return (
                  <div
                    key={item._id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-bold text-ink">{parsed.label}</p>
                      <p className="text-[11px] text-ink-muted truncate">
                        {item.performedBy?.email ? (
                          <span dir="ltr" className="inline-block">
                            {item.performedBy.email}
                          </span>
                        ) : (
                          'النظام'
                        )}
                        {roleLabel ? ` — ${roleLabel}` : ''}
                      </p>
                    </div>
                    <div className="text-end shrink-0 space-y-1">
                      <StatusBadge tone={parsed.tone}>{parsed.category}</StatusBadge>
                      <p className="text-[11px] text-ink-muted">
                        {formatArabicDateTime(item.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
