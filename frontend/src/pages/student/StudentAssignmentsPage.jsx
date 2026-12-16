import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton, KpiRowSkeleton } from '../../components/ui/Skeleton';
import { StudentAssignmentCard } from '../../components/student/StudentAssignmentCard';
import { AssignmentSubmissionModal } from '../../components/student/AssignmentSubmissionModal';
import { resolveArabicApiError } from '../../utils/formatters';
import { getStudentSessionSubmissions } from '../../utils/sessionSubmissionsStore';

export const StudentAssignmentsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const studentId = user?.profileId;
  const abortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [filterMode, setFilterMode] = useState('ALL');
  const [submissionVersion, setSubmissionVersion] = useState(0);
  const [manualActiveAssignment, setManualActiveAssignment] = useState(null);

  const submissionsMap = useMemo(() => {
    void submissionVersion;
    return getStudentSessionSubmissions(studentId);
  }, [studentId, submissionVersion]);

  const loadAssignments = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setLoadError('');

    try {
      const list = await studentApi.listAssignments(
        { limit: 50 },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setAssignments(list);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      setLoadError(resolveArabicApiError(err, 'تعذّر تحميل قائمة الواجبات حالياً.'));
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadAssignments();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadAssignments]);

  const queryTargetAssignment = useMemo(() => {
    const submitId = searchParams.get('submit');
    if (!submitId || loading || assignments.length === 0) return null;
    const found = assignments.find((a) => String(a._id) === String(submitId));
    if (!found || submissionsMap[String(found._id)]) return null;
    return found;
  }, [assignments, loading, searchParams, submissionsMap]);

  const activeAssignment = manualActiveAssignment || queryTargetAssignment;

  const clearSubmitSearchParam = useCallback(() => {
    if (searchParams.has('submit')) {
      const next = new URLSearchParams(searchParams);
      next.delete('submit');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleCloseModal = useCallback(() => {
    setManualActiveAssignment(null);
    clearSubmitSearchParam();
  }, [clearSubmitSearchParam]);

  const handleSubmitted = useCallback(() => {
    setSubmissionVersion((prev) => prev + 1);
    setManualActiveAssignment(null);
    clearSubmitSearchParam();
  }, [clearSubmitSearchParam]);

  const stats = useMemo(() => {
    const now = Date.now();
    const total = assignments.length;
    const submittedCount = assignments.filter((a) =>
      Boolean(submissionsMap[String(a._id)])
    ).length;
    const openCount = assignments.filter(
      (a) => !submissionsMap[String(a._id)] && new Date(a.dueDate).getTime() >= now
    ).length;
    const recitingCount = assignments.filter((a) => a.assignmentType === 'RECITING').length;
    return { total, submittedCount, openCount, recitingCount };
  }, [assignments, submissionsMap]);

  const filteredAssignments = useMemo(() => {
    return assignments.filter((a) => {
      const isSubmitted = Boolean(submissionsMap[String(a._id)]);
      if (filterMode === 'PENDING') return !isSubmitted;
      if (filterMode === 'SUBMITTED') return isSubmitted;
      if (filterMode === 'RECITING') return a.assignmentType === 'RECITING';
      if (filterMode === 'WRITTEN') return a.assignmentType !== 'RECITING';
      return true;
    });
  }, [assignments, filterMode, submissionsMap]);

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة الطالب / الواجبات والاختبارات"
          title="الواجبات والاختبارات"
          subtitle="استعرض الواجبات المقررة لحلقاتك وسلّم تلاوتك الصوتية أو إجاباتك مباشرة"
        />
        <ErrorState message={loadError} onRetry={loadAssignments} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة الطالب / الواجبات والاختبارات"
        title="الواجبات والاختبارات"
        subtitle="استعرض الواجبات المقررة لحلقاتك وسلّم تلاوتك الصوتية أو إجاباتك مباشرة"
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي الواجبات المقررة"
            value={stats.total}
            subtitle={`${stats.recitingCount} واجبات تسميع قرآني`}
            icon={BookOpen}
            tone="emerald"
          />
          <StatCard
            title="متاحة للتسليم حالياً"
            value={stats.openCount}
            subtitle={
              stats.openCount > 0
                ? 'ضمن الموعد المحدد للتسليم'
                : 'لا توجد واجبات مفتوحة حالياً'
            }
            subtitleTone={stats.openCount > 0 ? 'amber' : 'muted'}
            icon={Clock}
            tone="amber"
          />
          <StatCard
            title="الواجبات المسلمة"
            value={stats.submittedCount}
            subtitle="مسجلة ومرتبطة بحسابك"
            subtitleTone="emerald"
            icon={CheckCircle2}
            tone="emerald"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterPills
          value={filterMode}
          onChange={setFilterMode}
          options={[
            { value: 'ALL', label: 'الكل', count: assignments.length },
            {
              value: 'PENDING',
              label: 'بانتظار التسليم',
              count: assignments.length - stats.submittedCount,
            },
            { value: 'SUBMITTED', label: 'المسلمة', count: stats.submittedCount },
            { value: 'RECITING', label: 'تسميع قرآني' },
            { value: 'WRITTEN', label: 'اختبارات ومهام' },
          ]}
        />
      </div>

      <section className="space-y-4">
        {loading ? (
          <div className="bg-white border border-[#E3EAE6] rounded-2xl p-6">
            <CardListSkeleton rows={4} />
          </div>
        ) : filteredAssignments.length === 0 ? (
          <div className="bg-white border border-[#E3EAE6] rounded-2xl p-6">
            <EmptyState
              icon={BookOpen}
              title="لا توجد واجبات ضمن هذا التصنيف"
              description="جرّب اختيار تصنيف آخر لعرض بقية الواجبات المقررة."
            />
          </div>
        ) : (
          filteredAssignments.map((assign) => (
            <StudentAssignmentCard
              key={assign._id}
              assignment={assign}
              submission={submissionsMap[String(assign._id)] || null}
              onOpenSubmit={setManualActiveAssignment}
            />
          ))
        )}
      </section>

      <AssignmentSubmissionModal
        assignment={activeAssignment}
        studentId={studentId}
        onClose={handleCloseModal}
        onSubmitted={handleSubmitted}
      />
    </div>
  );
};

export default StudentAssignmentsPage;
