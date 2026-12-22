import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, FileCheck2, Plus } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { teacherApi } from '../../api/teacherApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton, KpiRowSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { CreateAssignmentModal } from '../../components/teacher/CreateAssignmentModal';
import { AssignmentSubmissionsPanel } from '../../components/teacher/AssignmentSubmissionsPanel';
import { GradeSubmissionModal } from '../../components/teacher/GradeSubmissionModal';
import {
  ASSIGNMENT_TYPE_LABELS,
  formatArabicDate,
  resolveArabicApiError,
} from '../../utils/formatters';

export const TeacherAssignmentsPage = () => {
  const toast = useToast();
  const baseAbortRef = useRef(null);
  const subsAbortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(null);

  const [subsLoading, setSubsLoading] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [gradingTarget, setGradingTarget] = useState(null);

  const loadBaseData = useCallback(async () => {
    baseAbortRef.current?.abort();
    const controller = new AbortController();
    baseAbortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      teacherApi.listAssignments({ limit: 40 }, { signal }),
      teacherApi.listGroups({ limit: 50 }, { signal }),
      teacherApi.listStudents({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل قائمة الواجبات.')
      );
      setLoading(false);
      return;
    }

    const [assignRes, groupsRes, studentsRes] = results;
    if (assignRes.status === 'fulfilled') setAssignments(assignRes.value.items);
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);
    if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadBaseData();
    return () => {
      baseAbortRef.current?.abort();
    };
  }, [loadBaseData]);

  const filteredAssignments = useMemo(() => {
    if (typeFilter === 'ALL') return assignments;
    return assignments.filter((a) => a.assignmentType === typeFilter);
  }, [assignments, typeFilter]);

  const activeAssignment = useMemo(() => {
    if (selectedAssignmentId) {
      const match = filteredAssignments.find(
        (a) => String(a._id) === String(selectedAssignmentId)
      );
      if (match) return match;
    }
    return filteredAssignments[0] || null;
  }, [filteredAssignments, selectedAssignmentId]);

  const loadSubmissions = useCallback(async (assignmentId) => {
    subsAbortRef.current?.abort();
    if (!assignmentId) {
      setSubmissions([]);
      return;
    }

    const controller = new AbortController();
    subsAbortRef.current = controller;

    setSubsLoading(true);
    try {
      const { items } = await teacherApi.listAssignmentSubmissions(
        assignmentId,
        { limit: 50 },
        { signal: controller.signal }
      );
      if (controller.signal.aborted) return;
      setSubmissions(items);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      toast.error(resolveArabicApiError(err, 'تعذّر تحميل تسليمات هذا الواجب.'));
    } finally {
      if (!controller.signal.aborted) setSubsLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadSubmissions(activeAssignment?._id);
    return () => {
      subsAbortRef.current?.abort();
    };
  }, [activeAssignment?._id, loadSubmissions]);

  const stats = useMemo(() => {
    const now = Date.now();
    const openCount = assignments.filter((a) => new Date(a.dueDate).getTime() >= now).length;
    const ungradedSelected = submissions.filter((s) => s.score == null).length;
    const lateSelected = submissions.filter((s) => s.isLate).length;
    return {
      total: assignments.length,
      openCount,
      ungradedSelected,
      lateSelected,
    };
  }, [assignments, submissions]);

  const handleCreatedAssignment = async (created) => {
    toast.success('تم نشر الواجب بنجاح.');
    await loadBaseData();
    if (created?._id) {
      setTypeFilter('ALL');
      setSelectedAssignmentId(created._id);
    }
  };

  const handleGraded = (updated) => {
    setSubmissions((prev) =>
      prev.map((item) =>
        item._id === updated._id
          ? { ...item, score: updated.score, feedback: updated.feedback }
          : item
      )
    );
    toast.success('تم حفظ الدرجة والملاحظات بنجاح.');
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة المعلم / الواجبات والتصحيح"
          title="الواجبات والتصحيح"
          subtitle="إنشاء الواجبات الجماعية والفردية والاستماع للتلاوات ورصد الدرجات"
        />
        <ErrorState message={loadError} onRetry={loadBaseData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة المعلم / الواجبات والتصحيح"
        title="الواجبات والتصحيح"
        subtitle="إنشاء الواجبات الجماعية والفردية والاستماع للتلاوات ورصد الدرجات"
        actions={
          (groups.length > 0 || students.length > 0) && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.65} />
              <span>إنشاء واجب جديد</span>
            </button>
          )
        }
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="إجمالي الواجبات"
            value={stats.total}
            subtitle={`${stats.openCount} واجبات مفتوحة للتسليم`}
            subtitleTone="emerald"
            icon={FileCheck2}
            tone="emerald"
          />
          <StatCard
            title="تسليمات الواجب المحدد"
            value={submissions.length}
            subtitle={
              stats.ungradedSelected > 0
                ? `${stats.ungradedSelected} بانتظار التصحيح`
                : 'جميع التسليمات مصححة'
            }
            subtitleTone={stats.ungradedSelected > 0 ? 'amber' : 'emerald'}
            icon={CheckCircle2}
            tone="amber"
          />
          <StatCard
            title="التسليمات المتأخرة"
            value={stats.lateSelected}
            subtitle="ضمن الواجب المحدد حالياً"
            icon={Clock}
            tone={stats.lateSelected > 0 ? 'rose' : 'slate'}
          />
        </div>
      )}

      <FilterPills
        ariaLabel="تصفية الواجبات حسب النوع"
        value={typeFilter}
        onChange={setTypeFilter}
        options={[
          { value: 'ALL', label: 'الكل', count: assignments.length },
          ...Object.entries(ASSIGNMENT_TYPE_LABELS).map(([key, label]) => ({
            value: key,
            label,
            count: assignments.filter((a) => a.assignmentType === key).length,
          })),
        ]}
      />

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : filteredAssignments.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="لا توجد واجبات في هذا التصنيف"
          description="يمكنك إنشاء واجب جديد لحلقة كاملة أو لطالب محدد من الزر أعلى الصفحة."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Assignments List */}
          <section className="lg:col-span-5 bg-surface border border-hairline rounded-2xl p-4 sm:p-5 space-y-2.5">
            {filteredAssignments.map((assign) => {
              const isSelected = String(activeAssignment?._id) === String(assign._id);
              const isExpired = new Date(assign.dueDate).getTime() < Date.now();

              return (
                <button
                  key={assign._id}
                  type="button"
                  onClick={() => setSelectedAssignmentId(assign._id)}
                  className={`w-full text-start p-4 rounded-xl border transition-colors duration-150 space-y-2 ${
                    isSelected
                      ? 'bg-brand-soft border-brand-border'
                      : 'bg-surface border-hairline-subtle hover:bg-canvas'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-bold text-ink leading-snug">{assign.title}</p>
                    <StatusBadge tone={isExpired ? 'neutral' : 'success'}>
                      {isExpired ? 'منتهي الموعد' : 'نشط'}
                    </StatusBadge>
                  </div>

                  <div className="flex items-center flex-wrap gap-2 text-[11px] text-ink-muted">
                    <span>{ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || assign.assignmentType}</span>
                    <span>—</span>
                    <span>
                      {assign.studentId
                        ? `فردي: ${assign.studentId?.fullName || 'طالب'}`
                        : assign.groupId?.name || 'حلقة'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-ink-muted pt-1">
                    <span>الموعد: {formatArabicDate(assign.dueDate)}</span>
                    <span>
                      الدرجة:{' '}
                      <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                        {assign.maxScore}
                      </span>
                    </span>
                  </div>
                </button>
              );
            })}
          </section>

          {/* Submissions Workspace */}
          <div className="lg:col-span-7">
            <AssignmentSubmissionsPanel
              assignment={activeAssignment}
              submissions={submissions}
              loading={subsLoading}
              onGradeSubmission={(sub, assign) =>
                setGradingTarget({ submission: sub, assignment: assign })
              }
            />
          </div>
        </div>
      )}

      <CreateAssignmentModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        groups={groups}
        students={students}
        onCreated={handleCreatedAssignment}
      />

      <GradeSubmissionModal
        open={Boolean(gradingTarget)}
        onClose={() => setGradingTarget(null)}
        submission={gradingTarget?.submission}
        assignment={gradingTarget?.assignment}
        onGraded={handleGraded}
      />
    </div>
  );
};

export default TeacherAssignmentsPage;
