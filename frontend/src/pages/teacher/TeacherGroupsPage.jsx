import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { teacherApi } from '../../api/teacherApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton, KpiRowSkeleton } from '../../components/ui/Skeleton';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { GroupOverviewCard } from '../../components/teacher/GroupOverviewCard';
import { GroupStudentRosterPanel } from '../../components/teacher/GroupStudentRosterPanel';
import { resolveArabicApiError } from '../../utils/formatters';

export const TeacherGroupsPage = () => {
  const groupsAbortRef = useRef(null);
  const rosterAbortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [trackFilter, setTrackFilter] = useState('ALL');
  const [selectedGroupId, setSelectedGroupId] = useState(null);

  const [rosterLoading, setRosterLoading] = useState(false);
  const [groupDetail, setGroupDetail] = useState(null);
  const [attendanceByStudent, setAttendanceByStudent] = useState({});

  const loadGroups = useCallback(async () => {
    groupsAbortRef.current?.abort();
    const controller = new AbortController();
    groupsAbortRef.current = controller;

    setLoading(true);
    setLoadError('');

    try {
      const { items } = await teacherApi.listGroups({ limit: 50 }, { signal: controller.signal });
      if (controller.signal.aborted) return;
      setGroups(items);
      setSelectedGroupId((prev) =>
        prev && items.some((g) => String(g._id) === String(prev))
          ? prev
          : items[0]?._id || null
      );
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setLoadError(resolveArabicApiError(err, 'تعذّر تحميل الحلقات المسندة حالياً.'));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGroups();
    return () => {
      groupsAbortRef.current?.abort();
    };
  }, [loadGroups]);

  const filteredGroups = useMemo(() => {
    if (trackFilter === 'ALL') return groups;
    return groups.filter((g) => g.trackType === trackFilter);
  }, [groups, trackFilter]);

  const activeGroupId = useMemo(() => {
    if (selectedGroupId && filteredGroups.some((g) => String(g._id) === String(selectedGroupId))) {
      return selectedGroupId;
    }
    return filteredGroups[0]?._id || null;
  }, [filteredGroups, selectedGroupId]);

  useEffect(() => {
    rosterAbortRef.current?.abort();
    if (!activeGroupId) {
      setGroupDetail(null);
      setAttendanceByStudent({});
      return undefined;
    }

    const controller = new AbortController();
    rosterAbortRef.current = controller;
    const { signal } = controller;

    const loadRoster = async () => {
      setRosterLoading(true);
      try {
        const detail = await teacherApi.getGroupById(activeGroupId, { signal });
        if (signal.aborted) return;
        setGroupDetail(detail);

        const enrolled = Array.isArray(detail?.studentIds) ? detail.studentIds : [];
        if (enrolled.length === 0) {
          setAttendanceByStudent({});
          return;
        }

        const summaryResults = await Promise.allSettled(
          enrolled.map((st) =>
            teacherApi.getStudentAttendanceSummary(
              st._id,
              { groupId: activeGroupId },
              { signal }
            )
          )
        );
        if (signal.aborted) return;

        const nextMap = {};
        enrolled.forEach((st, idx) => {
          const res = summaryResults[idx];
          if (res?.status === 'fulfilled' && res.value) {
            nextMap[String(st._id)] = res.value;
          }
        });
        setAttendanceByStudent(nextMap);
      } catch (err) {
        if (isRequestCanceled(err)) return;
        setGroupDetail(groups.find((g) => String(g._id) === String(activeGroupId)) || null);
      } finally {
        if (!signal.aborted) setRosterLoading(false);
      }
    };

    loadRoster();
    return () => {
      controller.abort();
    };
  }, [activeGroupId, groups]);

  const stats = useMemo(() => {
    const uniqueStudents = new Set();
    let activeCount = 0;
    groups.forEach((g) => {
      if (g.status === 'ACTIVE') activeCount += 1;
      (g.studentIds || []).forEach((s) => uniqueStudents.add(String(s?._id || s)));
    });
    return {
      totalGroups: groups.length,
      activeCount,
      uniqueStudents: uniqueStudents.size,
    };
  }, [groups]);

  const trackCounts = useMemo(
    () => ({
      ALL: groups.length,
      QURAN_MEMORIZATION: groups.filter((g) => g.trackType === 'QURAN_MEMORIZATION').length,
      TAJWEED_ONLY: groups.filter((g) => g.trackType === 'TAJWEED_ONLY').length,
      GENERAL_STUDIES: groups.filter((g) => g.trackType === 'GENERAL_STUDIES').length,
    }),
    [groups]
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة المعلم / حلقاتي"
          title="حلقاتي وقائمة الطلاب"
          subtitle="استعراض الحلقات المسندة إليك والانتقال السريع إلى الحضور والتسميع وخطط المراجعة"
        />
        <ErrorState message={loadError} onRetry={loadGroups} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة المعلم / حلقاتي"
        title="حلقاتي وقائمة الطلاب"
        subtitle="استعراض الحلقات المسندة إليك والانتقال السريع إلى الحضور والتسميع وخطط المراجعة"
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي الحلقات المسندة"
            value={stats.totalGroups}
            subtitle={`${stats.activeCount} حلقات نشطة حالياً`}
            subtitleTone="emerald"
            icon={BookOpen}
            tone="emerald"
          />
          <StatCard
            title="إجمالي الطلاب"
            value={stats.uniqueStudents}
            subtitle="مسجلون عبر مساراتك التعليمية"
            icon={Users}
            tone="slate"
          />
          <StatCard
            title="المسارات التعليمية"
            value={
              [
                trackCounts.QURAN_MEMORIZATION > 0,
                trackCounts.TAJWEED_ONLY > 0,
                trackCounts.GENERAL_STUDIES > 0,
              ].filter(Boolean).length
            }
            subtitle="حفظ، تجويد، وعلوم شرعية"
            icon={BookOpen}
            tone="amber"
          />
        </div>
      )}

      <FilterPills
        ariaLabel="تصفية الحلقات حسب المسار"
        value={trackFilter}
        onChange={setTrackFilter}
        options={[
          { value: 'ALL', label: 'كل المسارات', count: trackCounts.ALL },
          {
            value: 'QURAN_MEMORIZATION',
            label: 'حفظ القرآن الكريم',
            count: trackCounts.QURAN_MEMORIZATION,
          },
          { value: 'TAJWEED_ONLY', label: 'التجويد التطبيقي', count: trackCounts.TAJWEED_ONLY },
          {
            value: 'GENERAL_STUDIES',
            label: 'العلوم الشرعية',
            count: trackCounts.GENERAL_STUDIES,
          },
        ]}
      />

      {loading ? (
        <CardListSkeleton rows={3} />
      ) : filteredGroups.length === 0 ? (
        <EmptyState
          icon={Users}
          title="لا توجد حلقات ضمن هذا المسار"
          description="جرّب اختيار مسار آخر أو عرض جميع الحلقات المسندة إليك."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            {filteredGroups.map((group) => (
              <GroupOverviewCard
                key={group._id}
                group={group}
                selected={String(activeGroupId) === String(group._id)}
                onSelect={(g) => setSelectedGroupId(g._id)}
              />
            ))}
          </div>

          <div className="lg:col-span-7">
            <GroupStudentRosterPanel
              group={groupDetail}
              students={Array.isArray(groupDetail?.studentIds) ? groupDetail.studentIds : []}
              attendanceByStudent={attendanceByStudent}
              loading={rosterLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherGroupsPage;
