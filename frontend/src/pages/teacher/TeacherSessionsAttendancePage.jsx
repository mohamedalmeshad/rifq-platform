import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck2, Plus } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { teacherApi } from '../../api/teacherApi';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { CardListSkeleton } from '../../components/ui/Skeleton';
import {
  OnlineClassRoomModal,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { useToast } from '../../components/ui/ToastProvider';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { SessionFormModal } from '../../components/teacher/SessionFormModal';
import { AttendanceSheetPanel } from '../../components/teacher/AttendanceSheetPanel';
import {
  SESSION_TYPE_LABELS,
  formatArabicDateTime,
  getUserDisplayName,
  resolveArabicApiError,
} from '../../utils/formatters';

export const TeacherSessionsAttendancePage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();

  const initAbortRef = useRef(null);
  const sheetAbortRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState(searchParams.get('groupId') || 'ALL');
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  const [sheetLoading, setSheetLoading] = useState(false);
  const [groupStudents, setGroupStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [savingAttendance, setSavingAttendance] = useState(false);

  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState(null);

  const loadBaseData = useCallback(async () => {
    initAbortRef.current?.abort();
    const controller = new AbortController();
    initAbortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      teacherApi.listGroups({ limit: 50 }, { signal }),
      teacherApi.listSessions({ limit: 40 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل الجلسات وكشوف الحضور.')
      );
      setLoading(false);
      return;
    }

    const [groupsRes, sessionsRes] = results;
    if (groupsRes.status === 'fulfilled') {
      const loadedGroups = groupsRes.value.items;
      setGroups(loadedGroups);
      setSelectedGroupId((prev) => {
        if (prev === 'ALL') return 'ALL';
        return loadedGroups.some((g) => String(g._id) === String(prev)) ? prev : 'ALL';
      });
    }
    if (sessionsRes.status === 'fulfilled') {
      setSessions(sessionsRes.value.items);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadBaseData();
    return () => {
      initAbortRef.current?.abort();
    };
  }, [loadBaseData]);

  const filteredSessions = useMemo(() => {
    if (selectedGroupId === 'ALL') return sessions;
    return sessions.filter((s) => String(s.groupId?._id || s.groupId) === String(selectedGroupId));
  }, [selectedGroupId, sessions]);

  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const explicit = filteredSessions.find((s) => String(s._id) === String(selectedSessionId));
      if (explicit) return explicit;
    }
    return filteredSessions[0] || null;
  }, [filteredSessions, selectedSessionId]);

  const loadAttendanceSheet = useCallback(async (sessionObj) => {
    sheetAbortRef.current?.abort();
    if (!sessionObj) {
      setGroupStudents([]);
      setAttendanceRecords([]);
      return;
    }

    const controller = new AbortController();
    sheetAbortRef.current = controller;
    const { signal } = controller;
    const targetGroupId = sessionObj.groupId?._id || sessionObj.groupId;

    setSheetLoading(true);
    try {
      const [groupDetail, sheetData] = await Promise.all([
        teacherApi.getGroupById(targetGroupId, { signal }),
        teacherApi.getSessionAttendance(sessionObj._id, { signal }),
      ]);
      if (signal.aborted) return;

      setGroupStudents(Array.isArray(groupDetail?.studentIds) ? groupDetail.studentIds : []);
      setAttendanceRecords(Array.isArray(sheetData?.records) ? sheetData.records : []);
    } catch (err) {
      if (isRequestCanceled(err)) return;
      toast.error(resolveArabicApiError(err, 'تعذّر تحميل كشف الحضور لهذه الجلسة.'));
    } finally {
      if (!signal.aborted) setSheetLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAttendanceSheet(activeSession);
    return () => {
      sheetAbortRef.current?.abort();
    };
  }, [activeSession, loadAttendanceSheet]);

  const handleGroupFilterChange = (nextGroupId) => {
    setSelectedGroupId(nextGroupId);
    setSelectedSessionId(null);
    if (nextGroupId === 'ALL') {
      searchParams.delete('groupId');
    } else {
      searchParams.set('groupId', nextGroupId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const handleSessionSaved = async (saved, wasEditing) => {
    toast.success(wasEditing ? 'تم تحديث بيانات الجلسة.' : 'تم إنشاء الجلسة الجديدة بنجاح.');
    await loadBaseData();
    if (saved?._id) {
      setSelectedSessionId(saved._id);
    }
  };

  const handleSaveAttendance = async (records) => {
    if (!activeSession || savingAttendance) return;
    setSavingAttendance(true);
    try {
      await teacherApi.recordSessionAttendance(activeSession._id, records);
      toast.success('تم حفظ كشف الحضور بنجاح.');
      await loadAttendanceSheet(activeSession);
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر حفظ كشف الحضور.'));
    } finally {
      setSavingAttendance(false);
    }
  };

  const groupFilterOptions = useMemo(
    () => [
      { value: 'ALL', label: 'كل الحلقات', count: sessions.length },
      ...groups.map((g) => ({
        value: g._id,
        label: g.name,
        count: sessions.filter((s) => String(s.groupId?._id || s.groupId) === String(g._id))
          .length,
      })),
    ],
    [groups, sessions]
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="بوابة المعلم / الجلسات والحضور"
          title="الجلسات وكشف الحضور"
          subtitle="إنشاء جلسات الحلقات ورصد حضور الطلاب الحضوري وعن بُعد"
        />
        <ErrorState message={loadError} onRetry={loadBaseData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة المعلم / الجلسات والحضور"
        title="الجلسات وكشف الحضور"
        subtitle="إنشاء جلسات الحلقات ورصد حضور الطلاب الحضوري وعن بُعد"
        actions={
          groups.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setEditingSession(null);
                setSessionModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.65} />
              <span>بدء جلسة جديدة</span>
            </button>
          )
        }
      />

      {groups.length > 0 && (
        <FilterPills
          ariaLabel="تصفية الجلسات حسب الحلقة"
          value={selectedGroupId}
          onChange={handleGroupFilterChange}
          options={groupFilterOptions}
        />
      )}

      {loading ? (
        <CardListSkeleton rows={4} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sessions List */}
          <section className="lg:col-span-4 bg-surface border border-hairline rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold text-ink">قائمة الجلسات</h2>
              <span dir="ltr" className="inline-block tabular-nums text-xs text-ink-muted">
                {filteredSessions.length}
              </span>
            </div>

            {filteredSessions.length === 0 ? (
              <EmptyState
                icon={CalendarCheck2}
                title="لا توجد جلسات مسجلة"
                description="ابدأ بإنشاء جلسة جديدة للحلقة لتسجيل كشف الحضور."
              />
            ) : (
              <div className="space-y-2 max-h-[560px] overflow-y-auto">
                {filteredSessions.map((session) => {
                  const isSelected = String(activeSession?._id) === String(session._id);
                  const isOnline = session.type === 'ONLINE' || Boolean(session.onlineClassId);

                  return (
                    <button
                      key={session._id}
                      type="button"
                      onClick={() => setSelectedSessionId(session._id)}
                      className={`w-full text-start p-3.5 rounded-xl border transition-colors duration-150 space-y-1.5 ${
                        isSelected
                          ? 'bg-brand-soft border-brand-border'
                          : 'bg-surface border-hairline-subtle hover:bg-canvas'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-ink truncate">
                          {session.notes || session.groupId?.name || 'جلسة حلقة'}
                        </p>
                        <StatusBadge tone={isOnline ? 'blue' : 'neutral'}>
                          {isOnline ? 'عن بُعد' : 'حضوري'}
                        </StatusBadge>
                      </div>
                      <p className="text-[11px] text-ink-muted truncate">
                        {session.groupId?.name} — {SESSION_TYPE_LABELS[session.type] || session.type}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {formatArabicDateTime(session.date)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Active Session Attendance Sheet */}
          <div className="lg:col-span-8">
            <AttendanceSheetPanel
              session={activeSession}
              students={groupStudents}
              existingRecords={attendanceRecords}
              loading={sheetLoading}
              isSaving={savingAttendance}
              onSaveAttendance={handleSaveAttendance}
              onEditSession={(sess) => {
                setEditingSession(sess);
                setSessionModalOpen(true);
              }}
              onLaunchOnlineClass={launchOnlineClass}
            />
          </div>
        </div>
      )}

      <SessionFormModal
        open={sessionModalOpen}
        onClose={() => {
          setSessionModalOpen(false);
          setEditingSession(null);
        }}
        groups={groups}
        defaultGroupId={selectedGroupId !== 'ALL' ? selectedGroupId : groups[0]?._id || ''}
        editingSession={editingSession}
        onSaved={handleSessionSaved}
      />

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={getUserDisplayName(user)}
      />
    </div>
  );
};

export default TeacherSessionsAttendancePage;
