import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, Loader2, Plus, Video } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { teacherApi } from '../../api/teacherApi';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { Modal } from '../../components/ui/Modal';
import { ErrorState } from '../../components/ui/ErrorState';
import { KpiRowSkeleton } from '../../components/ui/Skeleton';
import {
  OnlineClassRoomModal,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { useToast } from '../../components/ui/ToastProvider';
import { StatCard } from '../../components/common/StatCard';
import { ScheduleOnlineClassModal } from '../../components/teacher/ScheduleOnlineClassModal';
import { CreateEvaluationModal } from '../../components/teacher/CreateEvaluationModal';
import {
  OnlineClassesGrid,
  StudentEvaluationsPanel,
} from '../../components/teacher/OnlineClassesEvaluationsPanels';
import { getUserDisplayName, resolveArabicApiError } from '../../utils/formatters';

export const TeacherOnlineClassesEvaluationsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();

  const baseAbortRef = useRef(null);
  const evalAbortRef = useRef(null);

  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'evaluations' ? 'evaluations' : 'classes'
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [onlineClasses, setOnlineClasses] = useState([]);

  const [classScope, setClassScope] = useState('UPCOMING');
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [deletingClass, setDeletingClass] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedStudentId, setSelectedStudentId] = useState(searchParams.get('studentId') || '');
  const [evalTypeFilter, setEvalTypeFilter] = useState('ALL');
  const [evalsLoading, setEvalsLoading] = useState(false);
  const [evaluations, setEvaluations] = useState([]);
  const [evalModalOpen, setEvalModalOpen] = useState(false);

  const currentUserId = String(user?._id || user?.id || '');

  const loadBaseData = useCallback(async () => {
    baseAbortRef.current?.abort();
    const controller = new AbortController();
    baseAbortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      teacherApi.listOnlineClasses({ limit: 40 }, { signal }),
      teacherApi.listGroups({ limit: 50 }, { signal }),
      teacherApi.listStudents({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات الحصص المباشرة والتقييمات.'
        )
      );
      setLoading(false);
      return;
    }

    const [classesRes, groupsRes, studentsRes] = results;
    if (classesRes.status === 'fulfilled') setOnlineClasses(classesRes.value.items);
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);
    if (studentsRes.status === 'fulfilled') {
      const loadedStudents = studentsRes.value.items;
      setStudents(loadedStudents);
      setSelectedStudentId((prev) =>
        prev && loadedStudents.some((s) => String(s._id) === String(prev))
          ? prev
          : String(loadedStudents[0]?._id || '')
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadBaseData();
    return () => {
      baseAbortRef.current?.abort();
    };
  }, [loadBaseData]);

  const loadStudentEvaluations = useCallback(
    async (studentId) => {
      evalAbortRef.current?.abort();
      if (!studentId) {
        setEvaluations([]);
        return;
      }

      const controller = new AbortController();
      evalAbortRef.current = controller;

      setEvalsLoading(true);
      try {
        const { items } = await teacherApi.listStudentEvaluations(
          studentId,
          { limit: 30 },
          { signal: controller.signal }
        );
        if (controller.signal.aborted) return;
        setEvaluations(items);
      } catch (err) {
        if (isRequestCanceled(err)) return;
        toast.error(resolveArabicApiError(err, 'تعذّر تحميل تقييمات الطالب.'));
      } finally {
        if (!controller.signal.aborted) setEvalsLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadStudentEvaluations(selectedStudentId);
    return () => {
      evalAbortRef.current?.abort();
    };
  }, [loadStudentEvaluations, selectedStudentId]);

  const visibleClasses = useMemo(() => {
    const now = Date.now();
    if (classScope === 'UPCOMING') {
      return onlineClasses
        .filter((c) => new Date(c.scheduledAt).getTime() >= now)
        .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    }
    return [...onlineClasses].sort(
      (a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime()
    );
  }, [classScope, onlineClasses]);

  const upcomingCount = useMemo(() => {
    const now = Date.now();
    return onlineClasses.filter((c) => new Date(c.scheduledAt).getTime() >= now).length;
  }, [onlineClasses]);

  const filteredEvaluations = useMemo(() => {
    if (evalTypeFilter === 'ALL') return evaluations;
    return evaluations.filter((ev) => ev.type === evalTypeFilter);
  }, [evalTypeFilter, evaluations]);

  const evalSummary = useMemo(() => {
    if (evaluations.length === 0) return { avgScore: null, avgAttendance: null };
    const scoreSum = evaluations.reduce((acc, ev) => acc + (Number(ev.overallScore) || 0), 0);
    const attSum = evaluations.reduce((acc, ev) => acc + (Number(ev.attendancePercentage) || 0), 0);
    return {
      avgScore: (scoreSum / evaluations.length).toFixed(1),
      avgAttendance: Math.round(attSum / evaluations.length),
    };
  }, [evaluations]);

  const selectedStudent = useMemo(
    () => students.find((s) => String(s._id) === String(selectedStudentId)) || null,
    [selectedStudentId, students]
  );

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    searchParams.set('tab', nextTab);
    setSearchParams(searchParams, { replace: true });
  };

  const handleCopyLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('تم نسخ رابط الحصة المباشرة.');
    } catch {
      toast.info('يمكنك نسخ الرابط مباشرة بعد فتح القاعة.');
    }
  };

  const handleDeleteClass = async () => {
    if (!deletingClass || isDeleting) return;
    setIsDeleting(true);
    try {
      await teacherApi.deleteOnlineClass(deletingClass._id);
      toast.success('تم حذف الحصة المباشرة.');
      setDeletingClass(null);
      await loadBaseData();
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر حذف الحصة المباشرة.'));
    } finally {
      setIsDeleting(false);
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة المعلم / الحصص المباشرة والتقييمات"
          title="الحصص المباشرة والتقييمات"
          subtitle="جدولة غرف رفق المباشرة واللقاءات المرئية وإصدار بطاقات التقييم للطلاب"
        />
        <ErrorState message={loadError} onRetry={loadBaseData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة المعلم / الحصص المباشرة والتقييمات"
        title="الحصص المباشرة والتقييمات"
        subtitle="جدولة غرف رفق المباشرة واللقاءات المرئية وإصدار بطاقات التقييم للطلاب"
        actions={
          activeTab === 'classes'
            ? groups.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingClass(null);
                    setClassModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.65} />
                  <span>جدولة حصة مباشرة</span>
                </button>
              )
            : students.length > 0 && (
                <button
                  type="button"
                  onClick={() => setEvalModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
                >
                  <Plus className="w-4 h-4" strokeWidth={1.65} />
                  <span>إصدار تقييم جديد</span>
                </button>
              )
        }
      />

      {loading ? (
        <KpiRowSkeleton count={3} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            title="الحصص المباشرة القادمة"
            value={upcomingCount}
            subtitle={`من إجمالي ${onlineClasses.length} حصص مسجلة`}
            subtitleTone="emerald"
            icon={Video}
            tone="emerald"
          />
          <StatCard
            title="متوسط تقييم الطالب المحدد"
            value={evalSummary.avgScore != null ? `${evalSummary.avgScore} / 10` : '—'}
            ltrValue
            subtitle={selectedStudent ? selectedStudent.fullName : 'اختر طالباً'}
            icon={Award}
            tone="amber"
          />
          <StatCard
            title="متوسط الحضور بالتقييمات"
            value={evalSummary.avgAttendance != null ? `${evalSummary.avgAttendance}%` : '—'}
            ltrValue
            subtitle="يُحتسب تلقائياً عند إصدار التقييم"
            icon={Award}
            tone="slate"
          />
        </div>
      )}

      <FilterPills
        ariaLabel="التبديل بين الحصص المباشرة والتقييمات"
        value={activeTab}
        onChange={handleTabChange}
        options={[
          { value: 'classes', label: 'الحصص المباشرة', count: onlineClasses.length },
          { value: 'evaluations', label: 'التقييمات الدورية والنهائية' },
        ]}
      />

      {activeTab === 'classes' ? (
        <OnlineClassesGrid
          loading={loading}
          classes={visibleClasses}
          classScope={classScope}
          onChangeScope={setClassScope}
          upcomingCount={upcomingCount}
          totalCount={onlineClasses.length}
          currentUserId={currentUserId}
          onLaunchClass={launchOnlineClass}
          onCopyLink={handleCopyLink}
          onEditClass={(cls) => {
            setEditingClass(cls);
            setClassModalOpen(true);
          }}
          onDeleteClass={setDeletingClass}
        />
      ) : (
        <StudentEvaluationsPanel
          students={students}
          selectedStudentId={selectedStudentId}
          onSelectStudent={setSelectedStudentId}
          evalTypeFilter={evalTypeFilter}
          onChangeEvalTypeFilter={setEvalTypeFilter}
          evaluations={evaluations}
          filteredEvaluations={filteredEvaluations}
          loading={evalsLoading}
        />
      )}

      <ScheduleOnlineClassModal
        open={classModalOpen}
        onClose={() => {
          setClassModalOpen(false);
          setEditingClass(null);
        }}
        groups={groups}
        editingClass={editingClass}
        onSaved={async (_saved, wasEditing) => {
          toast.success(
            wasEditing ? 'تم تحديث بيانات الحصة المباشرة.' : 'تمت جدولة الحصة المباشرة بنجاح.'
          );
          await loadBaseData();
        }}
      />

      <CreateEvaluationModal
        open={evalModalOpen}
        onClose={() => setEvalModalOpen(false)}
        students={students}
        groups={groups}
        defaultStudentId={selectedStudentId}
        onCreated={async (_created, studentIdUsed) => {
          toast.success('تم إصدار التقييم وإشعار الطالب بنجاح.');
          setSelectedStudentId(String(studentIdUsed));
          await loadStudentEvaluations(studentIdUsed);
        }}
      />

      <Modal
        open={Boolean(deletingClass)}
        onClose={() => setDeletingClass(null)}
        title="تأكيد حذف الحصة المباشرة"
        size="sm"
        isSubmitting={isDeleting}
      >
        <p className="text-xs text-ink-muted leading-relaxed mb-5">
          هل أنت متأكد من حذف الحصة المباشرة «{deletingClass?.title}»؟ سيتم إلغاء ارتباطها بالجلسات
          السابقة ولن تظهر للطلاب.
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => setDeletingClass(null)}
            className="px-4 py-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink-muted hover:text-ink"
          >
            تراجع
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={handleDeleteClass}
            className="px-4 py-2 rounded-xl bg-status-danger text-ivory text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />}
            <span>تأكيد الحذف</span>
          </button>
        </div>
      </Modal>

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={getUserDisplayName(user)}
      />
    </div>
  );
};

export default TeacherOnlineClassesEvaluationsPage;
