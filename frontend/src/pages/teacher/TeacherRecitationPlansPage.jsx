import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { teacherApi } from '../../api/teacherApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { RecitationLogForm } from '../../components/teacher/RecitationLogForm';
import { RevisionPlanWorkspace } from '../../components/teacher/RevisionPlanWorkspace';
import { resolveArabicApiError } from '../../utils/formatters';

export const TeacherRecitationPlansPage = () => {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initAbortRef = useRef(null);
  const studentDataAbortRef = useRef(null);

  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'plans' ? 'plans' : 'log'
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [sessions, setSessions] = useState([]);

  const [selectedGroupId, setSelectedGroupId] = useState(searchParams.get('groupId') || 'ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(searchParams.get('studentId') || null);

  const [studentLoading, setStudentLoading] = useState(false);
  const [recentProgress, setRecentProgress] = useState([]);
  const [weaknessAnalytics, setWeaknessAnalytics] = useState(null);
  const [revisionPlans, setRevisionPlans] = useState([]);

  const loadBaseData = useCallback(async () => {
    initAbortRef.current?.abort();
    const controller = new AbortController();
    initAbortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      teacherApi.listGroups({ limit: 50 }, { signal }),
      teacherApi.listStudents({ limit: 100 }, { signal }),
      teacherApi.listSessions({ limit: 20 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات الطلاب والحلقات.')
      );
      setLoading(false);
      return;
    }

    const [groupsRes, studentsRes, sessionsRes] = results;
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);
    if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value.items);
    if (sessionsRes.status === 'fulfilled') setSessions(sessionsRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadBaseData();
    return () => {
      initAbortRef.current?.abort();
    };
  }, [loadBaseData]);

  const visibleStudents = useMemo(() => {
    let list = students;

    if (selectedGroupId !== 'ALL') {
      const targetGroup = groups.find((g) => String(g._id) === String(selectedGroupId));
      const groupStudentIds = new Set(
        (targetGroup?.studentIds || []).map((id) => String(id?._id || id))
      );

      list = list.filter((st) => {
        const sid = String(st._id);
        const primaryMatch = String(st.primaryGroupId?._id || st.primaryGroupId) === String(selectedGroupId);
        const secMatch = (st.secondaryGroupIds || []).some(
          (g) => String(g?._id || g) === String(selectedGroupId)
        );
        return primaryMatch || secMatch || groupStudentIds.has(sid);
      });
    }

    const term = searchQuery.trim().toLowerCase();
    if (term) {
      list = list.filter((st) => String(st.fullName || '').toLowerCase().includes(term));
    }

    return list;
  }, [groups, searchQuery, selectedGroupId, students]);

  const selectedStudent = useMemo(() => {
    if (selectedStudentId) {
      const explicit = visibleStudents.find((st) => String(st._id) === String(selectedStudentId));
      if (explicit) return explicit;
    }
    return visibleStudents[0] || null;
  }, [selectedStudentId, visibleStudents]);

  const loadSelectedStudentData = useCallback(async (studentId) => {
    studentDataAbortRef.current?.abort();
    if (!studentId) {
      setRecentProgress([]);
      setWeaknessAnalytics(null);
      setRevisionPlans([]);
      return;
    }

    const controller = new AbortController();
    studentDataAbortRef.current = controller;
    const { signal } = controller;

    setStudentLoading(true);
    const results = await Promise.allSettled([
      teacherApi.listStudentQuranProgress(studentId, { limit: 15 }, { signal }),
      teacherApi.getStudentWeaknessAnalytics(studentId, { signal }),
      teacherApi.listStudentRevisionPlans(studentId, { limit: 20 }, { signal }),
    ]);

    if (signal.aborted) return;

    const [progRes, weakRes, plansRes] = results;
    if (progRes.status === 'fulfilled') setRecentProgress(progRes.value.items);
    if (weakRes.status === 'fulfilled') setWeaknessAnalytics(weakRes.value);
    if (plansRes.status === 'fulfilled') setRevisionPlans(plansRes.value.items);

    setStudentLoading(false);
  }, []);

  useEffect(() => {
    loadSelectedStudentData(selectedStudent?._id);
    return () => {
      studentDataAbortRef.current?.abort();
    };
  }, [loadSelectedStudentData, selectedStudent?._id]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    searchParams.set('tab', nextTab);
    setSearchParams(searchParams, { replace: true });
  };

  const handleLoggedRecitation = async (_saved, advanceToNext) => {
    toast.success('تم توثيق سجل التسميع بنجاح.');
    if (advanceToNext && selectedStudent) {
      const idx = visibleStudents.findIndex((s) => String(s._id) === String(selectedStudent._id));
      const nextStudent = idx >= 0 && idx + 1 < visibleStudents.length ? visibleStudents[idx + 1] : null;
      if (nextStudent) {
        setSelectedStudentId(nextStudent._id);
        return;
      }
    }
    await loadSelectedStudentData(selectedStudent?._id);
  };

  const currentStudentIndex = useMemo(
    () =>
      selectedStudent
        ? visibleStudents.findIndex((s) => String(s._id) === String(selectedStudent._id))
        : -1,
    [selectedStudent, visibleStudents]
  );

  const handleNotify = useCallback(
    (tone, message) => {
      if (tone === 'success') toast.success(message);
      else if (tone === 'error') toast.error(message);
      else toast.info(message);
    },
    [toast]
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة المعلم / التسميع وخطط المراجعة"
          title="التسميع وخطط المراجعة"
          subtitle="تسجيل الحفظ والمراجعة اليومية وبناء خطط المراجعة الذكية لطلاب حلقاتك"
        />
        <ErrorState message={loadError} onRetry={loadBaseData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة المعلم / التسميع وخطط المراجعة"
        title="التسميع وخطط المراجعة"
        subtitle="تسجيل الحفظ والمراجعة اليومية وبناء خطط المراجعة الذكية لطلاب حلقاتك"
        actions={
          <FilterPills
            ariaLabel="التبديل بين التسميع اليومي وخطط المراجعة"
            value={activeTab}
            onChange={handleTabChange}
            options={[
              { value: 'log', label: 'تسجيل التسميع اليومي' },
              { value: 'plans', label: 'خطط المراجعة الذكية' },
            ]}
          />
        }
      />

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Student Queue Selector */}
          <aside className="lg:col-span-4 bg-surface border border-hairline rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-ink">طلاب الحلقات</h2>
              <StatusBadge tone="neutral">
                <span dir="ltr" className="inline-block tabular-nums">
                  {visibleStudents.length}
                </span>
              </StatusBadge>
            </div>

            {groups.length > 1 && (
              <div>
                <label htmlFor="studio-group-filter" className="sr-only">
                  تصفية الطلاب حسب الحلقة
                </label>
                <select
                  id="studio-group-filter"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-surface border border-hairline text-xs text-ink outline-none focus:border-brand"
                >
                  <option value="ALL">جميع الحلقات المسندة</option>
                  {groups.map((g) => (
                    <option key={g._id} value={g._id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative">
              <label htmlFor="studio-student-search" className="sr-only">
                ابحث عن طالب
              </label>
              <Search
                className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                strokeWidth={1.65}
              />
              <input
                id="studio-student-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم الطالب..."
                className="w-full ps-9 pe-3 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
              />
            </div>

            {visibleStudents.length === 0 ? (
              <EmptyState
                icon={Users}
                title="لا يوجد طلاب مطابقون"
                description="جرّب تغيير عبارة البحث أو اختيار حلقة أخرى."
              />
            ) : (
              <div className="space-y-1.5 max-h-[520px] overflow-y-auto">
                {visibleStudents.map((st) => {
                  const isSelected = String(selectedStudent?._id) === String(st._id);
                  return (
                    <button
                      key={st._id}
                      type="button"
                      onClick={() => setSelectedStudentId(st._id)}
                      className={`w-full text-start px-3.5 py-3 rounded-xl border transition-colors duration-150 ${
                        isSelected
                          ? 'bg-brand-soft border-brand-border'
                          : 'bg-surface border-hairline-subtle hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-ink truncate">{st.fullName}</p>
                        <StatusBadge tone={st.isIndependent ? 'neutral' : 'warning'}>
                          {st.isIndependent ? 'مستقل' : 'ولي أمر'}
                        </StatusBadge>
                      </div>
                      {st.primaryGroupId?.name && (
                        <p className="text-[11px] text-ink-muted mt-1 truncate">
                          {st.primaryGroupId.name}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Main Active Workspace */}
          <div className="lg:col-span-8">
            {activeTab === 'log' ? (
              <RecitationLogForm
                student={selectedStudent}
                sessions={sessions}
                recentRecords={recentProgress}
                loadingHistory={studentLoading}
                hasNextStudent={
                  currentStudentIndex >= 0 && currentStudentIndex + 1 < visibleStudents.length
                }
                onLogged={handleLoggedRecitation}
              />
            ) : (
              <RevisionPlanWorkspace
                student={selectedStudent}
                plans={revisionPlans}
                weaknessAnalytics={weaknessAnalytics}
                loading={studentLoading}
                onPlansChanged={() => loadSelectedStudentData(selectedStudent?._id)}
                onNotify={handleNotify}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherRecitationPlansPage;
