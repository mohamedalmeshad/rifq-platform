import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, CalendarCheck2, GraduationCap, Plus, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { managerApi } from '../../api/managerApi';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import {
  TRACK_TYPE_LABELS,
  calculateAgeYears,
  formatArabicDateTime,
  formatAuditAction,
  formatScheduleDay,
  resolveArabicApiError,
} from '../../utils/formatters';

export const ManagerDashboard = () => {
  const { branchMeta } = useAuth();
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [branch, setBranch] = useState(null);
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);
  const [totals, setTotals] = useState({ groups: 0, students: 0, teachers: 0, sessions: 0 });

  const loadDashboard = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      managerApi.getMyBranch({ signal }),
      managerApi.listGroups({ limit: 12 }, { signal }),
      managerApi.listStudents({ limit: 10 }, { signal }),
      managerApi.listTeachers({ limit: 1 }, { signal }),
      managerApi.listSessions({ limit: 1 }, { signal }),
      managerApi.listBranchActivity({ limit: 6 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات لوحة الفرع.')
      );
      setLoading(false);
      return;
    }

    const [branchRes, groupsRes, studentsRes, teachersRes, sessionsRes, activityRes] = results;

    if (branchRes.status === 'fulfilled' && branchRes.value) setBranch(branchRes.value);
    const loadedGroups = groupsRes.status === 'fulfilled' ? groupsRes.value.items : [];
    const loadedStudents = studentsRes.status === 'fulfilled' ? studentsRes.value.items : [];

    setGroups(loadedGroups);
    setStudents(loadedStudents);
    if (activityRes.status === 'fulfilled') setActivities(activityRes.value.items);

    setTotals({
      groups:
        groupsRes.status === 'fulfilled'
          ? groupsRes.value.pagination?.totalItems ?? loadedGroups.length
          : 0,
      students:
        studentsRes.status === 'fulfilled'
          ? studentsRes.value.pagination?.totalItems ?? loadedStudents.length
          : 0,
      teachers:
        teachersRes.status === 'fulfilled'
          ? teachersRes.value.pagination?.totalItems ?? teachersRes.value.items.length
          : 0,
      sessions:
        sessionsRes.status === 'fulfilled'
          ? sessionsRes.value.pagination?.totalItems ?? sessionsRes.value.items.length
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

  const activeGroupsCount = useMemo(
    () => groups.filter((g) => g.status === 'ACTIVE').length,
    [groups]
  );

  const minorStudentsCount = useMemo(
    () => students.filter((s) => s.isIndependent === false).length,
    [students]
  );

  const branchName = branch?.name || branchMeta?.name || 'الفرع';

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`لوحة إدارة ${branchName}`}
          subtitle="متابعة الحلقات والمعلمين والطلاب وأحدث أنشطة الفرع"
        />
        <ErrorState message={loadError} onRetry={loadDashboard} />
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title={`لوحة إدارة ${branchName}`}
        subtitle="متابعة الحلقات والمعلمين والطلاب وأحدث أنشطة الفرع"
        actions={
          <Link
            to="/manager/groups?action=create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
          >
            <Plus className="w-4 h-4" strokeWidth={1.65} />
            <span>إنشاء حلقة جديدة</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="إجمالي طلاب الفرع"
          value={totals.students}
          subtitle={
            minorStudentsCount > 0
              ? `${minorStudentsCount} بمتابعة ولي الأمر ضمن الأحدث`
              : 'مقيدون عبر حلقات الفرع'
          }
          subtitleTone="emerald"
          icon={Users}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="حلقات الفرع"
          value={totals.groups}
          subtitle={`${activeGroupsCount} حلقات نشطة`}
          icon={BookOpen}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="هيئة المعلمين"
          value={totals.teachers}
          subtitle="معلمون مسندون لحلقات الفرع"
          icon={GraduationCap}
          tone="slate"
        />
        <StatCard
          loading={loading}
          title="الجلسات المنعقدة"
          value={totals.sessions}
          subtitle="إجمالي جلسات الحفظ والمراجعة"
          icon={CalendarCheck2}
          tone="amber"
        />
      </div>

      {/* Active Branch Groups Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-ink">حلقات الفرع النشطة</h2>
          <Link
            to="/manager/groups"
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
          >
            <span>إدارة كافة الحلقات</span>
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
          </Link>
        </div>

        {loading ? (
          <CardListSkeleton rows={2} />
        ) : groups.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="لا توجد حلقات مسجلة في هذا الفرع بعد"
            description="أنشئ أول حلقة وحدد المعلم والجدول الأسبوعي لبدء تسكين الطلاب."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups.slice(0, 3).map((group) => {
              const track = TRACK_TYPE_LABELS[group.trackType] || {
                label: group.trackType,
                tone: 'emerald',
              };
              const enrolledCount = Array.isArray(group.studentIds) ? group.studentIds.length : 0;

              return (
                <div
                  key={group._id}
                  className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge tone={track.tone}>{track.label}</StatusBadge>
                      <StatusBadge tone={group.status === 'ACTIVE' ? 'success' : 'neutral'} dot>
                        {group.status === 'ACTIVE' ? 'نشطة' : 'متوقفة'}
                      </StatusBadge>
                    </div>
                    <h3 className="text-sm font-bold text-ink">{group.name}</h3>
                    <p className="text-xs text-ink-muted">
                      المعلم: {group.teacherId?.fullName || 'غير معيّن'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-hairline-subtle flex items-center justify-between gap-2 text-xs text-ink-muted">
                    <span>
                      <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                        {enrolledCount}
                      </span>{' '}
                      {enrolledCount === 1 ? 'طالب' : 'طلاب'}
                    </span>
                    {group.schedule?.length > 0 && (
                      <span className="truncate">
                        {formatScheduleDay(group.schedule[0].day)} —{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {group.schedule[0].time}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Students Table */}
        <section className="lg:col-span-8 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-ink">أحدث الطلاب المسجلين بالفرع</h2>
              <p className="text-xs text-ink-muted mt-0.5">
                متابعة التسكين في الحلقات وحالة ربط أولياء الأمور
              </p>
            </div>
            <Link
              to="/manager/students"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
            >
              <span>عرض جميع الطلاب</span>
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.65} />
            </Link>
          </div>

          {loading ? (
            <TableSkeleton rows={4} />
          ) : students.length === 0 ? (
            <EmptyState
              icon={Users}
              title="لا يوجد طلاب مسجلون في الفرع حالياً"
              description="سجّل الطلاب الجدد واربط حسابات أولياء الأمور من صفحة الطلاب وأولياء الأمور."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
                    <th className="py-3 px-3 text-start rounded-s-xl">الطالب</th>
                    <th className="py-3 px-3 text-start">العمر</th>
                    <th className="py-3 px-3 text-start">التصنيف</th>
                    <th className="py-3 px-3 text-start">الحلقة الأساسية</th>
                    <th className="py-3 px-3 text-start rounded-e-xl">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline-subtle text-xs">
                  {students.slice(0, 6).map((st) => {
                    const age = calculateAgeYears(st.dateOfBirth);
                    return (
                      <tr key={st._id} className="hover:bg-canvas transition-colors duration-150">
                        <td className="py-3.5 px-3 font-bold text-ink">{st.fullName}</td>
                        <td className="py-3.5 px-3 text-ink-muted">
                          {age != null ? (
                            <>
                              <span dir="ltr" className="inline-block tabular-nums">
                                {age}
                              </span>{' '}
                              سنة
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge tone={st.isIndependent ? 'neutral' : 'warning'}>
                            {st.isIndependent
                              ? 'مستقل'
                              : `ولي أمر (${st.parentIds?.length || 1})`}
                          </StatusBadge>
                        </td>
                        <td className="py-3.5 px-3 text-ink-muted">
                          {st.primaryGroupId?.name || 'غير مسكّن'}
                        </td>
                        <td className="py-3.5 px-3">
                          <StatusBadge tone={st.status === 'ACTIVE' ? 'success' : 'neutral'} dot>
                            {st.status === 'ACTIVE' ? 'نشط' : 'غير نشط'}
                          </StatusBadge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Branch Activity */}
        <section className="lg:col-span-4 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-ink">آخر أنشطة الفرع</h2>
            <Link
              to="/manager/evaluations?tab=activity"
              className="text-xs font-semibold text-brand hover:text-brand-hover transition-colors duration-150"
            >
              عرض السجل
            </Link>
          </div>

          {loading ? (
            <CardListSkeleton rows={3} />
          ) : activities.length === 0 ? (
            <EmptyState icon={CalendarCheck2} title="لا توجد أنشطة مسجلة مؤخراً" />
          ) : (
            <div className="divide-y divide-hairline-subtle">
              {activities.map((item) => {
                const parsed = formatAuditAction(item.action);
                return (
                  <div key={item._id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-ink">{parsed.label}</p>
                      <StatusBadge tone={parsed.tone}>{parsed.category}</StatusBadge>
                    </div>
                    <p className="text-[11px] text-ink-muted">
                      {formatArabicDateTime(item.timestamp)}
                    </p>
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

export default ManagerDashboard;
