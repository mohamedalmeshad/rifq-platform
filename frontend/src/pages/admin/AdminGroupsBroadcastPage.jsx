import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { adminApi } from '../../api/adminApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { TableSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { GroupFormModal } from '../../components/manager/GroupFormModal';
import { GroupEnrollmentModal } from '../../components/manager/GroupEnrollmentModal';
import { BroadcastAnnouncementCard } from '../../components/manager/BroadcastAnnouncementCard';
import {
  TRACK_TYPE_LABELS,
  formatScheduleDay,
  resolveArabicApiError,
} from '../../utils/formatters';

export const AdminGroupsBroadcastPage = () => {
  const toast = useToast();
  const abortRef = useRef(null);

  const [activeTab, setActiveTab] = useState('groups');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [branches, setBranches] = useState([]);
  const [groups, setGroups] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);

  const [branchFilter, setBranchFilter] = useState('ALL');
  const [trackFilter, setTrackFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const [groupModalOpen, setGroupModalOpen] = useState(false);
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
      adminApi.listBranches({ limit: 100 }, { signal }),
      adminApi.listGroups({ limit: 100 }, { signal }),
      adminApi.listTeachers({ limit: 100 }, { signal }),
      adminApi.listStudents({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات الحلقات.')
      );
      setLoading(false);
      return;
    }

    const [branchesRes, groupsRes, teachersRes, studentsRes] = results;
    if (branchesRes.status === 'fulfilled') setBranches(branchesRes.value.items);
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

  const branchNameById = useMemo(
    () => new Map(branches.map((b) => [String(b._id), b.name])),
    [branches]
  );

  const filteredGroups = useMemo(() => {
    const term = search.trim().toLowerCase();
    return groups.filter((g) => {
      const gidBranch = String(g.branchId?._id || g.branchId || '');
      if (branchFilter !== 'ALL' && gidBranch !== String(branchFilter)) return false;
      if (trackFilter !== 'ALL' && g.trackType !== trackFilter) return false;
      if (term) {
        const matchName = String(g.name || '').toLowerCase().includes(term);
        const matchTeacher = String(g.teacherId?.fullName || '').toLowerCase().includes(term);
        if (!matchName && !matchTeacher) return false;
      }
      return true;
    });
  }, [branchFilter, groups, search, trackFilter]);

  const activeEnrollmentGroup = useMemo(
    () => groups.find((g) => String(g._id) === String(enrollingGroupId)) || null,
    [enrollingGroupId, groups]
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="الإدارة العامة / الحلقات والإعلانات"
          title="الحلقات والإعلانات العامة"
          subtitle="إشراف مركزي على حلقات جميع الفروع وإرسال الإعلانات الرسمية لكافة المستخدمين"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="الإدارة العامة / الحلقات والإعلانات"
        title="الحلقات والإعلانات العامة"
        subtitle="إشراف مركزي على حلقات جميع الفروع وإرسال الإعلانات الرسمية لكافة المستخدمين"
        actions={
          activeTab === 'groups' &&
          branches.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingGroup(null);
                setGroupModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.65} />
              <span>إنشاء حلقة جديدة</span>
            </button>
          )
        }
      />

      <FilterPills
        ariaLabel="أقسام الحلقات والإعلانات"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'groups', label: 'حلقات الأكاديمية', count: groups.length },
          { value: 'broadcast', label: 'الإعلانات العامة' },
        ]}
      />

      {activeTab === 'groups' ? (
        <div className="space-y-4">
          <div className="bg-surface border border-hairline rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <label htmlFor="admin-group-search" className="sr-only">
                ابحث عن حلقة أو معلم
              </label>
              <Search
                className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
                strokeWidth={1.65}
              />
              <input
                id="admin-group-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث باسم الحلقة أو المعلم..."
                className="w-full ps-10 pe-3.5 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="تصفية حسب الفرع"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
              >
                <option value="ALL">جميع الفروع</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="تصفية حسب المسار"
                value={trackFilter}
                onChange={(e) => setTrackFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
              >
                <option value="ALL">كل المسارات</option>
                {Object.entries(TRACK_TYPE_LABELS).map(([k, m]) => (
                  <option key={k} value={k}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
            {loading ? (
              <div className="p-5">
                <TableSkeleton rows={5} />
              </div>
            ) : filteredGroups.length === 0 ? (
              <div className="p-6">
                <EmptyState icon={BookOpen} title="لا توجد حلقات مطابقة" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-start border-collapse">
                  <thead>
                    <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
                      <th className="py-3.5 px-4 text-start">الحلقة</th>
                      <th className="py-3.5 px-4 text-start">الفرع</th>
                      <th className="py-3.5 px-4 text-start">المسار</th>
                      <th className="py-3.5 px-4 text-start">المعلم</th>
                      <th className="py-3.5 px-4 text-start">المواعيد</th>
                      <th className="py-3.5 px-4 text-start">الطلاب</th>
                      <th className="py-3.5 px-4 text-start">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline-subtle text-xs">
                    {filteredGroups.map((group) => {
                      const track = TRACK_TYPE_LABELS[group.trackType] || {
                        label: group.trackType,
                        tone: 'emerald',
                      };
                      const bName =
                        branchNameById.get(String(group.branchId?._id || group.branchId)) || '—';

                      return (
                        <tr
                          key={group._id}
                          className="hover:bg-canvas transition-colors duration-150 align-middle"
                        >
                          <td className="py-3.5 px-4 font-bold text-ink text-sm">{group.name}</td>
                          <td className="py-3.5 px-4 text-ink-muted">{bName}</td>
                          <td className="py-3.5 px-4">
                            <StatusBadge tone={track.tone}>{track.label}</StatusBadge>
                          </td>
                          <td className="py-3.5 px-4 text-ink">
                            {group.teacherId?.fullName || 'غير معيّن'}
                          </td>
                          <td className="py-3.5 px-4 text-ink-muted">
                            {group.schedule?.length > 0
                              ? group.schedule
                                  .map((s) => `${formatScheduleDay(s.day)} (${s.time})`)
                                  .join('، ')
                              : '—'}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-ink">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {group.studentIds?.length || 0}
                            </span>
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
                                  setGroupModalOpen(true);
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
        </div>
      ) : (
        <div className="max-w-3xl">
          <BroadcastAnnouncementCard
            scopeLabel="جميع فروع الأكاديمية"
            allowBranchSelection
            branches={branches}
            includeManagerRole
            onSendBroadcast={async (payload) => {
              const res = await adminApi.broadcastAnnouncement(payload);
              toast.success('تم نشر الإعلان العام بنجاح.');
              return res;
            }}
          />
        </div>
      )}

      <GroupFormModal
        open={groupModalOpen}
        onClose={() => {
          setGroupModalOpen(false);
          setEditingGroup(null);
        }}
        editingGroup={editingGroup}
        teachers={teachers}
        branches={branches}
        allowBranchSelection
        onSubmitGroup={async (payload, editing) => {
          if (editing) {
            await adminApi.updateGroup(editing._id, payload);
            toast.success('تم تحديث بيانات الحلقة بنجاح.');
          } else {
            await adminApi.createGroup(payload);
            toast.success('تم إنشاء الحلقة الجديدة بنجاح.');
          }
          await loadData();
        }}
      />

      <GroupEnrollmentModal
        open={Boolean(activeEnrollmentGroup)}
        onClose={() => setEnrollingGroupId(null)}
        group={activeEnrollmentGroup}
        allStudents={students}
        onEnrollStudent={async (groupId, studentId) => {
          await adminApi.enrollStudentInGroup(groupId, studentId);
          toast.success('تم إلحاق الطالب بالحلقة.');
          await loadData();
        }}
        onRemoveStudent={async (groupId, studentId) => {
          await adminApi.removeStudentFromGroup(groupId, studentId);
          toast.success('تمت إزالة الطالب من الحلقة.');
          await loadData();
        }}
      />
    </div>
  );
};

export default AdminGroupsBroadcastPage;
