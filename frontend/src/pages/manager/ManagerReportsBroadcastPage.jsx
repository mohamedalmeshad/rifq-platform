import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, CheckCircle2 } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { managerApi } from '../../api/managerApi';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { BroadcastAnnouncementCard } from '../../components/manager/BroadcastAnnouncementCard';
import { ActivityLogTable } from '../../components/admin/ActivityLogTable';
import {
  EVALUATION_TYPE_LABELS,
  formatArabicDate,
  resolveArabicApiError,
} from '../../utils/formatters';

export const ManagerReportsBroadcastPage = () => {
  const { branchMeta } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initAbortRef = useRef(null);
  const studentReportAbortRef = useRef(null);

  const initialTab = ['broadcast', 'reports', 'activity'].includes(searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'broadcast';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [students, setStudents] = useState([]);
  const [activities, setActivities] = useState([]);

  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentLoading, setStudentLoading] = useState(false);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [evaluations, setEvaluations] = useState([]);

  const loadBaseData = useCallback(async () => {
    initAbortRef.current?.abort();
    const controller = new AbortController();
    initAbortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      managerApi.listStudents({ limit: 100 }, { signal }),
      managerApi.listBranchActivity({ limit: 25 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات الإعلانات وتقارير الفرع.'
        )
      );
      setLoading(false);
      return;
    }

    const [studentsRes, activityRes] = results;
    if (studentsRes.status === 'fulfilled') {
      const list = studentsRes.value.items;
      setStudents(list);
      setSelectedStudentId((prev) =>
        prev && list.some((s) => String(s._id) === String(prev))
          ? prev
          : String(list[0]?._id || '')
      );
    }
    if (activityRes.status === 'fulfilled') setActivities(activityRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadBaseData();
    return () => {
      initAbortRef.current?.abort();
    };
  }, [loadBaseData]);

  useEffect(() => {
    studentReportAbortRef.current?.abort();
    if (!selectedStudentId) {
      setAttendanceSummary(null);
      setEvaluations([]);
      return undefined;
    }

    const controller = new AbortController();
    studentReportAbortRef.current = controller;
    const { signal } = controller;

    const loadStudentReport = async () => {
      setStudentLoading(true);
      const [attRes, evalRes] = await Promise.allSettled([
        managerApi.getStudentAttendanceSummary(selectedStudentId, {}, { signal }),
        managerApi.listStudentEvaluations(selectedStudentId, { limit: 20 }, { signal }),
      ]);
      if (signal.aborted) return;

      if (attRes.status === 'fulfilled') setAttendanceSummary(attRes.value);
      if (evalRes.status === 'fulfilled') setEvaluations(evalRes.value.items);
      setStudentLoading(false);
    };

    loadStudentReport();
    return () => {
      controller.abort();
    };
  }, [selectedStudentId]);

  const handleTabChange = (nextTab) => {
    setActiveTab(nextTab);
    searchParams.set('tab', nextTab);
    setSearchParams(searchParams, { replace: true });
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="إدارة الفرع / الإعلانات والتقارير"
          title="إعلانات وتقارير الفرع"
          subtitle="نشر الإعلانات الداخلية لأعضاء الفرع ومتابعة التقييمات والحضور وسجل النشاط"
        />
        <ErrorState message={loadError} onRetry={loadBaseData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="إدارة الفرع / الإعلانات والتقارير"
        title="إعلانات وتقارير الفرع"
        subtitle="نشر الإعلانات الداخلية لأعضاء الفرع ومتابعة التقييمات والحضور وسجل النشاط"
      />

      <FilterPills
        ariaLabel="أقسام الإعلانات وتقارير الفرع"
        value={activeTab}
        onChange={handleTabChange}
        options={[
          { value: 'broadcast', label: 'إعلانات الفرع' },
          { value: 'reports', label: 'تقييمات وحضور الطلاب' },
          { value: 'activity', label: 'سجل نشاط الفرع', count: activities.length },
        ]}
      />

      {activeTab === 'broadcast' && (
        <div className="max-w-3xl">
          <BroadcastAnnouncementCard
            scopeLabel={branchMeta?.name || 'نطاق الفرع الحالي'}
            onSendBroadcast={async (payload) => {
              const res = await managerApi.broadcastBranchAnnouncement(payload);
              toast.success('تم إرسال إعلان الفرع بنجاح.');
              loadBaseData();
              return res;
            }}
          />
        </div>
      )}

      {activeTab === 'reports' && (
        <section className="space-y-5">
          <div className="bg-surface border border-hairline rounded-2xl p-4 sm:p-5 flex flex-wrap items-center gap-3">
            <label htmlFor="mgr-report-student" className="text-xs font-semibold text-ink">
              اختر طالباً لعرض حضوره وتقييماته:
            </label>
            <select
              id="mgr-report-student"
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-canvas border border-hairline text-xs font-semibold text-ink outline-none focus:border-brand min-w-[220px]"
            >
              {students.map((st) => (
                <option key={st._id} value={st._id}>
                  {st.fullName}
                </option>
              ))}
            </select>
          </div>

          {studentLoading || loading ? (
            <CardListSkeleton rows={3} />
          ) : !selectedStudentId ? (
            <EmptyState
              icon={Award}
              title="لا يوجد طلاب مسجلون بالفرع حالياً"
              description="ستظهر تقارير الحضور والتقييمات هنا فور تسجيل الطلاب."
            />
          ) : (
            <div className="space-y-5">
              {attendanceSummary && (
                <div className="bg-surface border border-hairline rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div>
                    <p className="text-xs text-ink-muted">نسبة الحضور</p>
                    <p className="text-xl font-bold text-brand mt-1">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {attendanceSummary.attendancePercentage ?? 0}%
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">إجمالي الجلسات</p>
                    <p className="text-xl font-bold text-ink mt-1">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {attendanceSummary.totalSessions ?? 0}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">حاضر</p>
                    <p className="text-xl font-bold text-status-success mt-1">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {attendanceSummary.counts?.PRESENT ?? 0}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">بعذر / متأخر</p>
                    <p className="text-xl font-bold text-status-warning mt-1">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {(attendanceSummary.counts?.EXCUSED ?? 0) +
                          (attendanceSummary.counts?.LATE ?? 0)}
                      </span>
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">غائب</p>
                    <p className="text-xl font-bold text-status-danger mt-1">
                      <span dir="ltr" className="inline-block tabular-nums">
                        {attendanceSummary.counts?.ABSENT ?? 0}
                      </span>
                    </p>
                  </div>
                </div>
              )}

              {evaluations.length === 0 ? (
                <EmptyState
                  icon={CheckCircle2}
                  title="لا توجد تقييمات صادرة لهذا الطالب بعد"
                  description="عند إصدار المعلمين لتقييمات دورية أو نهائية ستظهر هنا للمراجعة."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {evaluations.map((ev) => (
                    <article
                      key={ev._id}
                      className="bg-surface border border-hairline rounded-2xl p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-ink">
                            {ev.groupId?.name || 'حلقة تعليمية'}
                          </p>
                          <p className="text-xs text-ink-muted mt-0.5">
                            المعلم: {ev.teacherId?.fullName || '—'} —{' '}
                            {formatArabicDate(ev.createdAt)}
                          </p>
                        </div>
                        <StatusBadge tone={ev.type === 'FINAL' ? 'success' : 'blue'}>
                          {EVALUATION_TYPE_LABELS[ev.type] || ev.type}
                        </StatusBadge>
                      </div>

                      <div className="grid grid-cols-2 gap-3 rounded-xl bg-canvas border border-hairline-subtle p-3">
                        <div>
                          <p className="text-[11px] text-ink-muted">التقدير العام</p>
                          <p className="text-base font-bold text-ink mt-0.5">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {ev.overallScore} / 10
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-ink-muted">الحضور وقت التقييم</p>
                          <p className="text-base font-bold text-brand mt-0.5">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {ev.attendancePercentage ?? 0}%
                            </span>
                          </p>
                        </div>
                      </div>

                      {ev.comments && (
                        <p className="text-xs text-ink-muted leading-relaxed">{ev.comments}</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === 'activity' && (
        <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
          <ActivityLogTable
            logs={activities}
            loading={loading}
            emptyTitle="لا توجد أنشطة مسجلة في الفرع مؤخراً"
          />
        </section>
      )}
    </div>
  );
};

export default ManagerReportsBroadcastPage;
