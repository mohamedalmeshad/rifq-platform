import { useEffect, useMemo, useState } from 'react';
import { CheckCheck, Loader2, Pencil, Save, Users, Video } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { TableSkeleton } from '../ui/Skeleton';
import { SESSION_TYPE_LABELS, formatArabicDateTime } from '../../utils/formatters';

const STATUS_OPTIONS = [
  {
    value: 'PRESENT',
    label: 'حاضر',
    activeClass: 'bg-status-success-bg text-status-success border-status-success-border font-semibold',
  },
  {
    value: 'LATE',
    label: 'متأخر',
    activeClass: 'bg-status-warning-bg text-status-warning border-status-warning-border font-semibold',
  },
  {
    value: 'EXCUSED',
    label: 'بعذر',
    activeClass: 'bg-brand-soft text-brand border-brand-border font-semibold',
  },
  {
    value: 'ABSENT',
    label: 'غائب',
    activeClass: 'bg-status-danger-bg text-status-danger border-status-danger-border font-semibold',
  },
];

export const AttendanceSheetPanel = ({
  session,
  students = [],
  existingRecords = [],
  loading = false,
  isSaving = false,
  onSaveAttendance,
  onEditSession,
  onLaunchOnlineClass,
}) => {
  const [draftRows, setDraftRows] = useState([]);

  useEffect(() => {
    const existingMap = new Map(
      (existingRecords || []).map((rec) => [String(rec.studentId?._id || rec.studentId), rec])
    );

    const rows = (students || []).map((student) => {
      const id = String(student._id);
      const saved = existingMap.get(id);
      return {
        studentId: id,
        fullName: student.fullName || saved?.studentId?.fullName || 'طالب',
        isIndependent: student.isIndependent,
        status: saved?.status || 'PRESENT',
        notes: saved?.notes || '',
      };
    });

    setDraftRows(rows);
  }, [existingRecords, session?._id, students]);

  const counts = useMemo(() => {
    const tally = { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 };
    draftRows.forEach((row) => {
      if (tally[row.status] !== undefined) tally[row.status] += 1;
    });
    return tally;
  }, [draftRows]);

  const hasSavedSheet = existingRecords.length > 0;

  const handleStatusChange = (studentId, nextStatus) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, status: nextStatus } : row))
    );
  };

  const handleNoteChange = (studentId, nextNote) => {
    setDraftRows((prev) =>
      prev.map((row) => (row.studentId === studentId ? { ...row, notes: nextNote } : row))
    );
  };

  const handleMarkAllPresent = () => {
    setDraftRows((prev) => prev.map((row) => ({ ...row, status: 'PRESENT' })));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isSaving || draftRows.length === 0) return;
    onSaveAttendance?.(
      draftRows.map((row) => ({
        studentId: row.studentId,
        status: row.status,
        notes: row.notes.trim(),
      }))
    );
  };

  if (!session) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-6">
        <EmptyState
          icon={Users}
          title="اختر جلسة لعرض كشف الحضور"
          description="حدد إحدى جلسات الحلقة من القائمة أو أنشئ جلسة جديدة لبدء رصد حضور الطلاب."
        />
      </section>
    );
  }

  const isOnlineSession = session.type === 'ONLINE' || Boolean(session.onlineClassId);

  return (
    <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-hairline-subtle">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center flex-wrap gap-2">
            <h2 className="text-base font-bold text-ink">
              {session.notes || session.groupId?.name || 'كشف حضور الجلسة'}
            </h2>
            <StatusBadge tone={isOnlineSession ? 'blue' : 'neutral'}>
              {isOnlineSession
                ? 'عن بُعد'
                : `حضوري — ${SESSION_TYPE_LABELS[session.type] || session.type}`}
            </StatusBadge>
            <StatusBadge tone={hasSavedSheet ? 'success' : 'warning'}>
              {hasSavedSheet ? 'كشف مرصود' : 'بانتظار الحفظ'}
            </StatusBadge>
          </div>
          <p className="text-xs text-ink-muted">
            {session.groupId?.name} — {formatArabicDateTime(session.date)}
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2 shrink-0">
          {session.onlineClassId?.meetingUrl && (
            <button
              type="button"
              onClick={() => onLaunchOnlineClass?.(session.onlineClassId)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand text-xs font-semibold transition-colors duration-150"
            >
              <Video className="w-3.5 h-3.5" strokeWidth={1.65} />
              <span>دخول اللقاء</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditSession?.(session)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-medium text-ink-muted hover:text-ink transition-colors duration-150"
          >
            <Pencil className="w-3.5 h-3.5" strokeWidth={1.65} />
            <span>تعديل الجلسة</span>
          </button>
        </div>
      </div>

      {/* Live Attendance Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center flex-wrap gap-2">
          <StatusBadge tone="success">
            حاضر:{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {counts.PRESENT}
            </span>
          </StatusBadge>
          <StatusBadge tone="warning">
            متأخر:{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {counts.LATE}
            </span>
          </StatusBadge>
          <StatusBadge tone="blue">
            بعذر:{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {counts.EXCUSED}
            </span>
          </StatusBadge>
          <StatusBadge tone="danger">
            غائب:{' '}
            <span dir="ltr" className="inline-block tabular-nums">
              {counts.ABSENT}
            </span>
          </StatusBadge>
        </div>

        {draftRows.length > 0 && (
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-hairline bg-canvas hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150"
          >
            <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.65} />
            <span>تحديد الكل كحاضر</span>
          </button>
        )}
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : draftRows.length === 0 ? (
        <EmptyState
          icon={Users}
          title="لا يوجد طلاب مسجلون في هذه الحلقة"
          description="أضف طلاباً إلى الحلقة أولاً لتتمكن من رصد كشف الحضور."
        />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline text-xs font-semibold text-ink-muted">
                  <th className="py-3 px-2 text-start">الطالب</th>
                  <th className="py-3 px-2 text-start">حالة الحضور</th>
                  <th className="py-3 px-2 text-start min-w-[180px]">ملاحظة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle">
                {draftRows.map((row) => (
                  <tr key={row.studentId} className="align-middle">
                    <td className="py-3.5 px-2">
                      <p className="text-sm font-semibold text-ink">{row.fullName}</p>
                      {typeof row.isIndependent === 'boolean' && (
                        <p className="text-[11px] text-ink-muted mt-0.5">
                          {row.isIndependent ? 'طالب مستقل' : 'بمتابعة ولي الأمر'}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-2">
                      <div className="flex items-center flex-wrap gap-1.5" role="group" aria-label={`حالة حضور ${row.fullName}`}>
                        {STATUS_OPTIONS.map((opt) => {
                          const isSelected = row.status === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => handleStatusChange(row.studentId, opt.value)}
                              className={`px-3 py-1.5 rounded-lg border text-xs transition-colors duration-150 ${
                                isSelected
                                  ? opt.activeClass
                                  : 'bg-surface text-ink-muted border-hairline hover:bg-canvas hover:text-ink font-medium'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </td>

                    <td className="py-3.5 px-2">
                      <label htmlFor={`att-note-${row.studentId}`} className="sr-only">
                        ملاحظة حضور {row.fullName}
                      </label>
                      <input
                        id={`att-note-${row.studentId}`}
                        type="text"
                        maxLength={500}
                        value={row.notes}
                        onChange={(e) => handleNoteChange(row.studentId, e.target.value)}
                        placeholder="ملاحظة اختيارية..."
                        className="w-full px-3 py-1.5 rounded-lg bg-surface border border-hairline text-xs text-ink placeholder:text-ink-muted/60 outline-none focus:border-brand focus:ring-2 focus:ring-brand/10 transition-colors duration-150"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-end pt-2 border-t border-hairline-subtle">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 disabled:opacity-60"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
              ) : (
                <Save className="w-4 h-4" strokeWidth={1.65} />
              )}
              <span>{hasSavedSheet ? 'تحديث كشف الحضور' : 'حفظ كشف الحضور'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
};

export default AttendanceSheetPanel;
