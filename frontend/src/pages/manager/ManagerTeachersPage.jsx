import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, GraduationCap, Loader2, Plus, Power, Search, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { managerApi } from '../../api/managerApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { KpiRowSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CreateTeacherModal } from '../../components/manager/CreateTeacherModal';
import { resolveArabicApiError } from '../../utils/formatters';

export const ManagerTeachersPage = () => {
  const toast = useToast();
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState('');

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      managerApi.listTeachers({ limit: 100 }, { signal }),
      managerApi.listGroups({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات معلمي الفرع.')
      );
      setLoading(false);
      return;
    }

    const [teachersRes, groupsRes] = results;
    if (teachersRes.status === 'fulfilled') setTeachers(teachersRes.value.items);
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadData]);

  const enrichedTeachers = useMemo(() => {
    return teachers.map((t) => {
      const assigned = groups.filter(
        (g) => String(g.teacherId?._id || g.teacherId) === String(t._id)
      );
      const uniqueStudents = new Set();
      let weeklySlots = 0;
      assigned.forEach((g) => {
        (g.studentIds || []).forEach((s) => uniqueStudents.add(String(s?._id || s)));
        weeklySlots += Array.isArray(g.schedule) ? g.schedule.length : 0;
      });
      return {
        ...t,
        assignedGroups: assigned,
        studentsCount: uniqueStudents.size,
        weeklySlots,
        accountStatus: t.userId?.status || 'ACTIVE',
      };
    });
  }, [groups, teachers]);

  const filteredTeachers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return enrichedTeachers;
    return enrichedTeachers.filter((t) => {
      const nameMatch = String(t.fullName || '').toLowerCase().includes(term);
      const emailMatch = String(t.userId?.email || '').toLowerCase().includes(term);
      return nameMatch || emailMatch;
    });
  }, [enrichedTeachers, search]);

  const stats = useMemo(() => {
    const active = enrichedTeachers.filter((t) => t.accountStatus === 'ACTIVE').length;
    const assigned = enrichedTeachers.filter((t) => t.assignedGroups.length > 0).length;
    const totalSlots = enrichedTeachers.reduce((sum, t) => sum + t.weeklySlots, 0);
    return { total: enrichedTeachers.length, active, assigned, totalSlots };
  }, [enrichedTeachers]);

  const handleToggleAccountStatus = async (teacher) => {
    const userId = teacher.userId?._id || teacher.userId;
    if (!userId || togglingUserId) return;

    const nextStatus = teacher.accountStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    setTogglingUserId(String(userId));
    try {
      await managerApi.updateUserStatus(userId, { status: nextStatus });
      toast.success(
        nextStatus === 'ACTIVE' ? 'تم تفعيل حساب المعلم.' : 'تم إيقاف حساب المعلم مؤقتاً.'
      );
      await loadData();
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر تحديث حالة حساب المعلم.'));
    } finally {
      setTogglingUserId('');
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="إدارة الفرع / هيئة المعلمين"
          title="هيئة المعلمين بالفرع"
          subtitle="متابعة معلمي الفرع والحلقات المسندة إليهم وحالة حساباتهم"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="إدارة الفرع / هيئة المعلمين"
        title="هيئة المعلمين بالفرع"
        subtitle="متابعة معلمي الفرع والحلقات المسندة إليهم وحالة حساباتهم"
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
          >
            <Plus className="w-4 h-4" strokeWidth={1.65} />
            <span>إضافة معلم جديد</span>
          </button>
        }
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي المعلمين"
            value={stats.total}
            subtitle={`${stats.active} حسابات نشطة`}
            subtitleTone="emerald"
            icon={GraduationCap}
            tone="emerald"
          />
          <StatCard
            title="معلمون مسندة لهم حلقات"
            value={stats.assigned}
            subtitle={`من أصل ${stats.total} معلمين`}
            icon={BookOpen}
            tone="slate"
          />
          <StatCard
            title="الحصص الأسبوعية المجدولة"
            value={stats.totalSlots}
            subtitle="إجمالي المواعيد عبر حلقات الفرع"
            icon={Users}
            tone="amber"
          />
        </div>
      )}

      <div className="bg-surface border border-hairline rounded-2xl p-4">
        <div className="relative max-w-md">
          <label htmlFor="mgr-teacher-search" className="sr-only">
            ابحث باسم المعلم أو بريده
          </label>
          <Search
            className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            strokeWidth={1.65}
          />
          <input
            id="mgr-teacher-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المعلم أو البريد الإلكتروني..."
            className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
          />
        </div>
      </div>

      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={4} />
          </div>
        ) : filteredTeachers.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={GraduationCap}
              title="لا يوجد معلمون مطابقون"
              description="أضف معلمي الفرع الجدد لتعيينهم على الحلقات القرآنية والعلمية."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
                  <th className="py-3.5 px-4 text-start">المعلم</th>
                  <th className="py-3.5 px-4 text-start">الحلقات المسندة</th>
                  <th className="py-3.5 px-4 text-start">الطلاب</th>
                  <th className="py-3.5 px-4 text-start">مواعيد / أسبوع</th>
                  <th className="py-3.5 px-4 text-start">حالة الحساب</th>
                  <th className="py-3.5 px-4 text-start">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle text-xs">
                {filteredTeachers.map((teacher) => {
                  const userId = String(teacher.userId?._id || teacher.userId || '');
                  const isBusy = togglingUserId === userId;
                  const isActive = teacher.accountStatus === 'ACTIVE';

                  return (
                    <tr
                      key={teacher._id}
                      className="hover:bg-canvas transition-colors duration-150 align-middle"
                    >
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-bold text-ink">{teacher.fullName}</p>
                        <p dir="ltr" className="text-[11px] text-ink-muted mt-0.5 text-start">
                          {teacher.userId?.email || '—'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        {teacher.assignedGroups.length > 0
                          ? teacher.assignedGroups.map((g) => g.name).join('، ')
                          : 'لا توجد حلقات مسندة'}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {teacher.studentsCount}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {teacher.weeklySlots}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge tone={isActive ? 'success' : 'neutral'} dot>
                          {isActive ? 'نشط' : 'متوقف'}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 px-4">
                        {userId && (
                          <button
                            type="button"
                            disabled={Boolean(togglingUserId)}
                            onClick={() => handleToggleAccountStatus(teacher)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors duration-150 disabled:opacity-50 ${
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
                            <span>{isActive ? 'إيقاف الحساب' : 'تفعيل الحساب'}</span>
                          </button>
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

      <CreateTeacherModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={async () => {
          toast.success('تم إنشاء حساب المعلم وإضافته للفرع بنجاح.');
          await loadData();
        }}
      />
    </div>
  );
};

export default ManagerTeachersPage;
