import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Clock, Pencil, Plus, Search, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { managerApi } from '../../api/managerApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { KpiRowSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { GroupFormModal } from '../../components/manager/GroupFormModal';
import { GroupEnrollmentModal } from '../../components/manager/GroupEnrollmentModal';
import {
  TRACK_TYPE_LABELS,
  formatScheduleDay,
  resolveArabicApiError,
} from '../../utils/formatters';

export const ManagerGroupsPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);

  const [trackFilter, setTrackFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(searchParams.get('action') === 'create');
  const [editingGroup, setEditingGroup] = useState(null);
  const [enrollingGroupId, setEnrollingGroupId] = useState(null);

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      managerApi.listGroups({ limit: 100 }, { signal }),
      managerApi.listTeachers({ limit: 100 }, { signal }),
      managerApi.listStudents({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل حلقات الفرع.')
      );
      setLoading(false);
      return;
    }

    const [groupsRes, teachersRes, studentsRes] = results;
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);
    if (teachersRes.status === 'fulfilled') setTeachers(teachersRes.value.items);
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
      setEditingGroup(null);
      setFormOpen(true);
      searchParams.delete('action');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const filteredGroups = useMemo(() => {
    const term = search.trim().toLowerCase();
    return groups.filter((g) => {
      if (trackFilter !== 'ALL' && g.trackType !== trackFilter) return false;
      if (statusFilter !== 'ALL' && g.status !== statusFilter) return false;
      if (term) {
        const matchName = String(g.name || '').toLowerCase().includes(term);
        const matchTeacher = String(g.teacherId?.fullName || '').toLowerCase().includes(term);
        if (!matchName && !matchTeacher) return false;
      }
      return true;
    });
  }, [groups, search, statusFilter, trackFilter]);

  const stats = useMemo(() => {
    const active = groups.filter((g) => g.status === 'ACTIVE').length;
    const totalEnrollments = groups.reduce(
      (sum, g) => sum + (Array.isArray(g.studentIds) ? g.studentIds.length : 0),
      0
    );
    return { total: groups.length, active, totalEnrollments };
  }, [groups]);

  const activeEnrollmentGroup = useMemo(
    () => groups.find((g) => String(g._id) === String(enrollingGroupId)) || null,
    [enrollingGroupId, groups]
  );

  const handleSubmitGroup = async (payload, editing) => {
    if (editing) {
      await managerApi.updateGroup(editing._id, payload);
      toast.success('تم تحديث بيانات الحلقة وجدولها بنجاح.');
    } else {
      await managerApi.createGroup(payload);
      toast.success('تم إنشاء الحلقة الجديدة بنجاح.');
    }
    await loadData();
  };

  const handleEnrollStudent = async (groupId, studentId) => {
    await managerApi.enrollStudentInGroup(groupId, studentId);
    toast.success('تم إلحاق الطالب بالحلقة بنجاح.');
    await loadData();
  };

  const handleRemoveStudent = async (groupId, studentId) => {
    await managerApi.removeStudentFromGroup(groupId, studentId);
    toast.success('تمت إزالة الطالب من الحلقة.');
    await loadData();
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="إدارة الفرع / الحلقات والجداول"
          title="إدارة الحلقات والجداول"
          subtitle="إنشاء الحلقات وتعيين المعلمين وتنظيم المواعيد وتسكين طلاب الفرع"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="إدارة الفرع / الحلقات والجداول"
        title="إدارة الحلقات والجداول"
        subtitle="إنشاء الحلقات وتعيين المعلمين وتنظيم المواعيد وتسكين طلاب الفرع"
        actions={
          <button
            type="button"
            onClick={() => {
              setEditingGroup(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
          >
            <Plus className="w-4 h-4" strokeWidth={1.65} />
            <span>إنشاء حلقة جديدة</span>
          </button>
        }
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي حلقات الفرع"
            value={stats.total}
            subtitle={`${stats.active} حلقات نشطة حالياً`}
            subtitleTone="emerald"
            icon={BookOpen}
            tone="emerald"
          />
          <StatCard
            title="إجمالي تسكينات الطلاب"
            value={stats.totalEnrollments}
            subtitle="عبر جميع مسارات الفرع"
            icon={Users}
            tone="slate"
          />
          <StatCard
            title="المعلمون المتاحون بالفرع"
            value={teachers.length}
            subtitle="متاحون للإسناد دون تعارض جدول"
            icon={Clock}
            tone="amber"
          />
        </div>
      )}

      {/* Filters Toolbar */}
      <div className="bg-surface border border-hairline rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <label htmlFor="mgr-group-search" className="sr-only">
            ابحث عن حلقة أو معلم
          </label>
          <Search
            className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
            strokeWidth={1.65}
          />
          <input
            id="mgr-group-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم الحلقة أو المعلم..."
            className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterPills
            size="sm"
            variant="soft"
            ariaLabel="تصفية حسب المسار"
            value={trackFilter}
            onChange={setTrackFilter}
            options={[
              { value: 'ALL', label: 'كل المسارات' },
              ...Object.entries(TRACK_TYPE_LABELS).map(([k, m]) => ({
                value: k,
                label: m.label,
              })),
            ]}
          />

          <select
            aria-label="تصفية حسب الحالة"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
          >
            <option value="ALL">كل الحالات</option>
            <option value="ACTIVE">نشطة</option>
            <option value="INACTIVE">متوقفة</option>
          </select>
        </div>
      </div>

      {/* Groups Table */}
      <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={5} />
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={BookOpen}
              title="لا توجد حلقات مطابقة للبحث"
              description="جرّب تغيير معايير التصفية أو أنشئ حلقة جديدة للفرع."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
                  <th className="py-3.5 px-4 text-start">اسم الحلقة</th>
                  <th className="py-3.5 px-4 text-start">المسار</th>
                  <th className="py-3.5 px-4 text-start">المعلم</th>
                  <th className="py-3.5 px-4 text-start">المواعيد الأسبوعية</th>
                  <th className="py-3.5 px-4 text-start">الطلاب</th>
                  <th className="py-3.5 px-4 text-start">الحالة</th>
                  <th className="py-3.5 px-4 text-start">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle text-xs">
                {filteredGroups.map((group) => {
                  const track = TRACK_TYPE_LABELS[group.trackType] || {
                    label: group.trackType,
                    tone: 'emerald',
                  };
                  const count = Array.isArray(group.studentIds) ? group.studentIds.length : 0;

                  return (
                    <tr
                      key={group._id}
                      className="hover:bg-canvas transition-colors duration-150 align-middle"
                    >
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-bold text-ink">{group.name}</p>
                        {group.level && (
                          <p className="text-[11px] text-ink-muted mt-0.5">{group.level}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge tone={track.tone}>{track.label}</StatusBadge>
                      </td>
                      <td className="py-3.5 px-4 text-ink font-medium">
                        {group.teacherId?.fullName || 'غير معيّن'}
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        {group.schedule?.length > 0
                          ? group.schedule
                              .map((s) => `${formatScheduleDay(s.day)} (${s.time})`)
                              .join('، ')
                          : 'غير محدد'}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {count}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge tone={group.status === 'ACTIVE' ? 'success' : 'neutral'} dot>
                          {group.status === 'ACTIVE' ? 'نشطة' : 'متوقفة'}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEnrollingGroupId(group._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-medium text-ink hover:text-brand transition-colors duration-150"
                          >
                            <Users className="w-3.5 h-3.5" strokeWidth={1.65} />
                            <span>الطلاب</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingGroup(group);
                              setFormOpen(true);
                            }}
                            aria-label={`تعديل ${group.name}`}
                            className="p-1.5 rounded-lg border border-hairline bg-surface hover:bg-canvas text-ink-muted hover:text-ink transition-colors duration-150"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.65} />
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

      <GroupFormModal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingGroup(null);
        }}
        editingGroup={editingGroup}
        teachers={teachers}
        onSubmitGroup={handleSubmitGroup}
      />

      <GroupEnrollmentModal
        open={Boolean(activeEnrollmentGroup)}
        onClose={() => setEnrollingGroupId(null)}
        group={activeEnrollmentGroup}
        allStudents={students}
        onEnrollStudent={handleEnrollStudent}
        onRemoveStudent={handleRemoveStudent}
      />
    </div>
  );
};

export default ManagerGroupsPage;
