import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  CalendarCheck2,
  FileCheck2,
  Video,
  ExternalLink,
  Clock,
  CheckCircle2,
  X,
  Loader2,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import {
  ASSIGNMENT_TYPE_LABELS,
  SESSION_TYPE_LABELS,
  TRACK_TYPE_LABELS,
  formatArabicDate,
  formatArabicDateTime,
  formatScheduleDay,
} from '../../utils/formatters';

export const TeacherDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [totalSessionsCount, setTotalSessionsCount] = useState(0);
  const [assignments, setAssignments] = useState([]);
  const [submissionsByAssignment, setSubmissionsByAssignment] = useState({});
  const [onlineClasses, setOnlineClasses] = useState([]);

  const [gradingModal, setGradingModal] = useState(null);
  const [gradeScore, setGradeScore] = useState('');
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [gradeError, setGradeError] = useState('');
  const [isGrading, setIsGrading] = useState(false);

  const loadTeacherDashboard = useCallback(async () => {
    setLoading(true);

    const [groupsRes, sessionsRes, assignRes, onlineRes] = await Promise.allSettled([
      axiosClient.get('/groups?limit=20'),
      axiosClient.get('/sessions?limit=6'),
      axiosClient.get('/assignments?limit=6'),
      axiosClient.get('/online-classes?upcoming=true&limit=6'),
    ]);

    if (groupsRes.status === 'fulfilled') {
      setGroups(Array.isArray(groupsRes.value.data?.data) ? groupsRes.value.data.data : []);
    }

    if (sessionsRes.status === 'fulfilled') {
      setSessions(
        Array.isArray(sessionsRes.value.data?.data) ? sessionsRes.value.data.data : []
      );
      setTotalSessionsCount(
        sessionsRes.value.data?.pagination?.totalItems ??
          (sessionsRes.value.data?.data?.length || 0)
      );
    }

    let loadedAssignments = [];
    if (assignRes.status === 'fulfilled') {
      loadedAssignments = Array.isArray(assignRes.value.data?.data)
        ? assignRes.value.data.data
        : [];
      setAssignments(loadedAssignments);
    }

    if (onlineRes.status === 'fulfilled') {
      setOnlineClasses(
        Array.isArray(onlineRes.value.data?.data) ? onlineRes.value.data.data : []
      );
    }

    // Fetch submissions for recent assignments to display real late/graded status
    if (loadedAssignments.length > 0) {
      const subResults = await Promise.allSettled(
        loadedAssignments.slice(0, 4).map((a) =>
          axiosClient.get(`/assignments/${a._id}/submissions?limit=10`)
        )
      );
      const nextMap = {};
      loadedAssignments.slice(0, 4).forEach((a, idx) => {
        const res = subResults[idx];
        if (res?.status === 'fulfilled') {
          nextMap[a._id] = Array.isArray(res.value.data?.data) ? res.value.data.data : [];
        }
      });
      setSubmissionsByAssignment(nextMap);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadTeacherDashboard();
  }, [loadTeacherDashboard]);

  const totalUniqueStudents = useMemo(() => {
    const ids = new Set();
    groups.forEach((g) => {
      (g.studentIds || []).forEach((s) => ids.add(String(s?._id || s)));
    });
    return ids.size;
  }, [groups]);

  const allSubmissions = useMemo(() => {
    const flat = [];
    assignments.forEach((a) => {
      const subs = submissionsByAssignment[a._id] || [];
      subs.forEach((s) => {
        flat.push({ ...s, assignment: a });
      });
    });
    return flat;
  }, [assignments, submissionsByAssignment]);

  const ungradedCount = useMemo(
    () => allSubmissions.filter((s) => s.score == null).length,
    [allSubmissions]
  );

  const openGradeModal = (sub) => {
    setGradingModal(sub);
    setGradeScore(sub.score != null ? String(sub.score) : '');
    setGradeFeedback(sub.feedback || '');
    setGradeError('');
  };

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    if (!gradingModal || isGrading) return;

    const maxScore = gradingModal.assignment?.maxScore ?? 10;
    const numericScore = Number(gradeScore);

    if (gradeScore === '' || Number.isNaN(numericScore) || numericScore < 0 || numericScore > maxScore) {
      setGradeError(`يرجى إدخال درجة صحيحة بين 0 و ${maxScore}`);
      return;
    }

    setIsGrading(true);
    setGradeError('');
    try {
      const res = await axiosClient.patch(`/submissions/${gradingModal._id}/grade`, {
        score: numericScore,
        feedback: gradeFeedback.trim(),
      });
      const updated = res.data?.data;
      const assignId = gradingModal.assignment._id;

      setSubmissionsByAssignment((prev) => ({
        ...prev,
        [assignId]: (prev[assignId] || []).map((item) =>
          item._id === gradingModal._id
            ? { ...item, score: updated?.score ?? numericScore, feedback: updated?.feedback ?? gradeFeedback }
            : item
        ),
      }));
      setGradingModal(null);
    } catch {
      setGradeError('تعذّر حفظ التقييم حالياً. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsGrading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          لوحة إدارة الحلقات والتسميع
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          كل ما تحتاجه لإدارة حلقات اليوم، ومتابعة الجلسات، وتصحيح تسليمات الطلاب في مكان واحد
        </p>
      </div>

      {/* Top 4 Live KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="حلقاتي المسندة"
          value={groups.length}
          subtitle={`${totalUniqueStudents} طالباً مسجلاً عبر الحلقات`}
          subtitleTone="emerald"
          icon={Users}
          tone="emerald"
        />

        <StatCard
          loading={loading}
          title="إجمالي الجلسات المنعقدة"
          value={totalSessionsCount}
          subtitle="جلسات حفظ ومراجعة وأونلاين"
          icon={CalendarCheck2}
          tone="blue"
        />

        <StatCard
          loading={loading}
          title="الواجبات المسندة"
          value={assignments.length}
          subtitle={
            ungradedCount > 0
              ? `${ungradedCount} تسليم بانتظار التصحيح`
              : 'جميع التسليمات مُصححة ✓'
          }
          subtitleTone={ungradedCount > 0 ? 'amber' : 'emerald'}
          icon={FileCheck2}
          tone="amber"
        />

        <StatCard
          loading={loading}
          title="الحصص المباشرة القادمة"
          value={onlineClasses.length}
          subtitle="روابط مرئية مفعّلة عبر HTTPS"
          icon={Video}
          tone="emerald"
        />
      </div>

      {/* My Groups (حلقاتي) Horizontal Cards Grid matching Figma Teacher Portal */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
            حلقاتي والمسارات التعليمية
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {groups.length} حلقات نشطة
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-44 rounded-2xl bg-white border border-[#E6ECEA] animate-pulse" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            icon={Users}
            title="لا توجد حلقات مسندة إليك حالياً"
            description="ستظهر هنا جميع الحلقات القرآنية ومسارات التجويد والعلوم الشرعية المسندة إليك."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups.map((group) => {
              const trackMeta = TRACK_TYPE_LABELS[group.trackType] || {
                label: group.trackType,
                tone: 'emerald',
              };
              const studentCount = group.studentIds?.length || 0;

              return (
                <div
                  key={group._id}
                  className="bg-white border border-[#E6ECEA] hover:border-[#0D7A5F]/50 rounded-2xl p-5 shadow-card transition-all flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <StatusBadge tone={trackMeta.tone}>{trackMeta.label}</StatusBadge>
                      <StatusBadge tone={group.status === 'ACTIVE' ? 'emerald' : 'slate'} dot>
                        {group.status === 'ACTIVE' ? 'نشطة' : 'متوقفة'}
                      </StatusBadge>
                    </div>

                    <h3 className="text-base font-bold text-[#0F172A]">{group.name}</h3>
                    {group.subject && (
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{group.subject}</p>
                    )}
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-semibold text-[#0F172A]">
                        {studentCount} طالباً
                      </span>
                      {group.level && <span>المستوى: {group.level}</span>}
                    </div>

                    {group.schedule?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {group.schedule.map((slot, i) => (
                          <span
                            key={`${slot.day}-${slot.time}-${i}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F7F9F8] border border-[#E6ECEA] text-[11px] text-slate-600 font-medium"
                          >
                            <Clock className="w-3 h-3 text-[#0D7A5F]" />
                            <span>
                              {formatScheduleDay(slot.day)} • {slot.time}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Main 2-Column Workspace: Submissions & Assignments + Upcoming Online Classes & Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Right Column (7 cols): Assignments & Student Submissions */}
        <section className="lg:col-span-7 bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                الواجبات وأحدث تسليمات الطلاب
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                رصد التسليمات في الموعد أو المتأخرة وتقييمها مباشرة
              </p>
            </div>
            <StatusBadge tone={ungradedCount > 0 ? 'amber' : 'emerald'}>
              {allSubmissions.length} تسليمات
            </StatusBadge>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : assignments.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="لم يتم إسناد واجبات بعد"
              description="ستظهر الواجبات وتسليمات الطلاب هنا فور إنشائها."
            />
          ) : (
            <div className="space-y-4">
              {assignments.slice(0, 4).map((assign) => {
                const subs = submissionsByAssignment[assign._id] || [];
                return (
                  <div
                    key={assign._id}
                    className="rounded-2xl border border-[#E6ECEA] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#0F172A]">{assign.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || assign.assignmentType}{' '}
                          • الدرجة العظمى: {assign.maxScore} • الموعد:{' '}
                          {formatArabicDate(assign.dueDate)}
                        </p>
                      </div>
                      <StatusBadge tone={assign.studentId ? 'blue' : 'slate'}>
                        {assign.studentId
                          ? `فردي: ${assign.studentId?.fullName || 'طالب'}`
                          : assign.groupId?.name || 'واجب جماعي'}
                      </StatusBadge>
                    </div>

                    {subs.length === 0 ? (
                      <p className="text-xs text-slate-400 bg-[#F7F9F8] rounded-xl px-3 py-2">
                        لا توجد تسليمات مستلمة لهذا الواجب حتى الآن.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
                        {subs.map((sub) => (
                          <div
                            key={sub._id}
                            className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center flex-wrap gap-2">
                                <span className="text-xs font-bold text-[#0F172A]">
                                  {sub.studentId?.fullName || 'طالب'}
                                </span>
                                <StatusBadge tone={sub.isLate ? 'rose' : 'emerald'}>
                                  {sub.isLate ? 'تسليم متأخر' : 'في الموعد'}
                                </StatusBadge>
                                {sub.score != null ? (
                                  <StatusBadge tone="blue">
                                    الدرجة: {sub.score} / {assign.maxScore}
                                  </StatusBadge>
                                ) : (
                                  <StatusBadge tone="amber">بانتظار التصحيح</StatusBadge>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500">
                                تاريخ التسليم: {formatArabicDateTime(sub.submissionDate)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => openGradeModal({ ...sub, assignment: assign })}
                              className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl border border-[#E6ECEA] hover:border-[#0D7A5F] hover:bg-[#EAF7F2] text-xs font-semibold text-[#0F172A] hover:text-[#0D7A5F] transition-colors"
                            >
                              {sub.score != null ? 'تعديل التقييم' : 'تقييم (0-' + assign.maxScore + ')'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Left Column (5 cols): Upcoming Online Classes & Recent Sessions */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Online Classes */}
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-[#0F172A]">الحصص المباشرة القادمة</h2>
              <StatusBadge tone="emerald">{onlineClasses.length} مجدولة</StatusBadge>
            </div>

            {loading ? (
              <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
            ) : onlineClasses.length === 0 ? (
              <EmptyState
                icon={Video}
                title="لا توجد حصص مباشرة قادمة"
                description="يمكنك جدولة الحصص المباشرة وربطها بجلسات الحلقة."
              />
            ) : (
              <div className="space-y-3">
                {onlineClasses.map((cls) => (
                  <div
                    key={cls._id}
                    className="rounded-xl border border-[#E6ECEA] p-4 space-y-3 bg-[#F7F9F8]/60"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0F172A]">{cls.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {cls.groupId?.name || 'حلقة'} • {formatArabicDateTime(cls.scheduledAt)}
                      </p>
                    </div>
                    <a
                      href={cls.meetingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 text-white text-xs font-semibold transition-colors"
                    >
                      <span>بدء البث المباشر</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Sessions */}
          <section className="bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="text-base font-bold text-[#0F172A]">أحدث الجلسات المسجلة</h2>
              <CheckCircle2 className="w-4 h-4 text-[#0D7A5F]" />
            </div>

            {loading ? (
              <div className="h-28 rounded-xl bg-slate-100 animate-pulse" />
            ) : sessions.length === 0 ? (
              <EmptyState icon={CalendarCheck2} title="لا توجد جلسات سابقة" />
            ) : (
              <div className="space-y-2.5">
                {sessions.slice(0, 5).map((s) => (
                  <div
                    key={s._id}
                    className="rounded-xl border border-[#E6ECEA] px-3.5 py-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#0F172A] truncate">
                        {s.notes || s.groupId?.name || 'جلسة حلقة'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {s.groupId?.name} • {formatArabicDate(s.date)}
                      </p>
                    </div>
                    <StatusBadge tone={s.type === 'ONLINE' ? 'blue' : 'emerald'}>
                      {SESSION_TYPE_LABELS[s.type] || s.type}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Live Grading Modal */}
      {gradingModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGradingModal(null);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6ECEA] shadow-xl p-6 animate-fade-slide">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">رصد درجة تسليم الواجب</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  الطالب: {gradingModal.studentId?.fullName || 'طالب'} •{' '}
                  {gradingModal.assignment?.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGradingModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGradeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  الدرجة المستحقة (من 0 إلى {gradingModal.assignment?.maxScore ?? 10})
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max={gradingModal.assignment?.maxScore ?? 10}
                  dir="ltr"
                  value={gradeScore}
                  onChange={(e) => setGradeScore(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6ECEA] text-sm tabular-nums text-start outline-none focus:border-[#0D7A5F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                  ملاحظات المعلم التوجيهية
                </label>
                <textarea
                  rows={3}
                  value={gradeFeedback}
                  onChange={(e) => setGradeFeedback(e.target.value)}
                  placeholder="اكتب ملاحظات التجويد والإتقان للطالب..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6ECEA] text-sm outline-none focus:border-[#0D7A5F]"
                />
              </div>

              {gradeError && (
                <p className="text-xs font-medium text-[#DC2626]">{gradeError}</p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isGrading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A634D] text-white text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isGrading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>حفظ واعتماد الدرجة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGradingModal(null)}
                  className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
