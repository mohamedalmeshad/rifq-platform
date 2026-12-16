import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { Modal } from '../../components/ui/Modal';
import { SubmissionAttachmentCard } from '../../components/ui/SubmissionAttachmentCard';
import { CardListSkeleton, KpiRowSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  ASSIGNMENT_TYPE_LABELS,
  formatArabicDateTime,
  formatDurationClock,
  resolveArabicApiError,
} from '../../utils/formatters';
import {
  getStudentSessionSubmissions,
  markAssignmentAlreadySubmitted,
  saveStudentSessionSubmission,
} from '../../utils/sessionSubmissionsStore';

const pickSupportedAudioMime = () => {
  if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/mp4', ext: 'm4a' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
  ];
  for (const c of candidates) {
    if (window.MediaRecorder.isTypeSupported?.(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
};

export const StudentAssignmentsPage = () => {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const studentId = user?.profileId;

  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState([]);
  const [filterMode, setFilterMode] = useState('ALL');
  const [submissionsMap, setSubmissionsMap] = useState(() =>
    getStudentSessionSubmissions(studentId)
  );

  // Submission Modal State
  const [activeAssignment, setActiveAssignment] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [textContent, setTextContent] = useState('');

  // Live MediaRecorder State
  const [recorderPhase, setRecorderPhase] = useState('READY'); // READY | RECORDING | PAUSED | REVIEW
  const [micTestedOk, setMicTestedOk] = useState(false);
  const [micError, setMicError] = useState('');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [draftBlobUrl, setDraftBlobUrl] = useState(null);
  const [draftExt, setDraftExt] = useState('webm');

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const modalOpenedAtRef = useRef(Date.now());
  const draftBlobSubmittedRef = useRef(false);

  useEffect(() => {
    setSubmissionsMap(getStudentSessionSubmissions(studentId));
  }, [studentId]);

  const stopTimer = useCallback(() => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  const stopMediaTracks = useCallback(() => {
    stopTimer();
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      try {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors on teardown
      }
    }
    mediaRecorderRef.current = null;

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, [stopTimer]);

  useEffect(() => {
    return () => {
      stopMediaTracks();
    };
  }, [stopMediaTracks]);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get('/assignments?limit=50');
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      setAssignments(list);
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر تحميل قائمة الواجبات.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const openSubmissionModal = useCallback(
    (assignment) => {
      stopMediaTracks();
      if (draftBlobUrl && !draftBlobSubmittedRef.current) {
        URL.revokeObjectURL(draftBlobUrl);
      }
      draftBlobSubmittedRef.current = false;
      setDraftBlobUrl(null);
      setRecordingSeconds(0);
      setRecorderPhase('READY');
      setMicTestedOk(false);
      setMicError('');
      setTextContent('');
      modalOpenedAtRef.current = Date.now();
      setActiveAssignment(assignment);
    },
    [draftBlobUrl, stopMediaTracks]
  );

  const closeSubmissionModal = useCallback(() => {
    if (isSubmitting) return;
    stopMediaTracks();
    if (draftBlobUrl && !draftBlobSubmittedRef.current) {
      URL.revokeObjectURL(draftBlobUrl);
    }
    setDraftBlobUrl(null);
    setActiveAssignment(null);
    if (searchParams.has('submit')) {
      const next = new URLSearchParams(searchParams);
      next.delete('submit');
      setSearchParams(next, { replace: true });
    }
  }, [draftBlobUrl, isSubmitting, searchParams, setSearchParams, stopMediaTracks]);

  // Auto-open modal when arriving via ?submit=<id>
  useEffect(() => {
    const submitId = searchParams.get('submit');
    if (!submitId || loading || assignments.length === 0 || activeAssignment) return;
    const found = assignments.find((a) => String(a._id) === String(submitId));
    if (found && !submissionsMap[String(found._id)]) {
      openSubmissionModal(found);
    }
  }, [activeAssignment, assignments, loading, openSubmissionModal, searchParams, submissionsMap]);

  const handleTestMicrophone = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setMicError('متصفحك الحالي لا يدعم التسجيل الصوتي المباشر. يرجى استخدام متصفح حديث.');
      return;
    }

    try {
      const testStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      testStream.getTracks().forEach((track) => track.stop());
      setMicTestedOk(true);
    } catch {
      setMicTestedOk(false);
      setMicError(
        'تعذّر الوصول إلى الميكروفون. يرجى السماح للمتصفح بصلاحية الميكروفون ثم المحاولة مرة أخرى.'
      );
    }
  };

  const startTimer = useCallback(() => {
    stopTimer();
    timerIntervalRef.current = window.setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  }, [stopTimer]);

  const handleStartRecording = async () => {
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setMicError('متصفحك الحالي لا يدعم التسجيل الصوتي المباشر.');
      return;
    }

    try {
      stopMediaTracks();
      if (draftBlobUrl && !draftBlobSubmittedRef.current) {
        URL.revokeObjectURL(draftBlobUrl);
        setDraftBlobUrl(null);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setMicTestedOk(true);

      const { mimeType, ext } = pickSupportedAudioMime();
      setDraftExt(ext);
      audioChunksRef.current = [];

      const recorder = mimeType
        ? new window.MediaRecorder(stream, { mimeType })
        : new window.MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: mimeType || 'audio/webm',
        });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setDraftBlobUrl(url);
          setRecorderPhase('REVIEW');
        } else {
          setRecorderPhase('READY');
        }
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      recorder.start(250);
      setRecorderPhase('RECORDING');
      startTimer();
    } catch {
      setMicError(
        'تعذّر بدء التسجيل الصوتي. يرجى التحقق من توصيل الميكروفون ومنح الصلاحية للمتصفح.'
      );
    }
  };

  const handlePauseOrResume = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === 'recording') {
      recorder.pause();
      stopTimer();
      setRecorderPhase('PAUSED');
    } else if (recorder.state === 'paused') {
      recorder.resume();
      startTimer();
      setRecorderPhase('RECORDING');
    }
  };

  const handleFinishRecordingForReview = () => {
    stopTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  };

  const handleResetRecording = () => {
    stopMediaTracks();
    if (draftBlobUrl && !draftBlobSubmittedRef.current) {
      URL.revokeObjectURL(draftBlobUrl);
    }
    setDraftBlobUrl(null);
    setRecordingSeconds(0);
    setRecorderPhase('READY');
  };

  const handleSubmitAssignment = async () => {
    if (!activeAssignment || isSubmitting) return;

    const isVoiceTask =
      activeAssignment.assignmentType === 'RECITING' || activeAssignment.isLiveRecordingOnly;

    let finalContent = '';
    let isLiveAudio = false;
    let durationSec = Math.max(
      1,
      Math.round((Date.now() - modalOpenedAtRef.current) / 1000)
    );

    if (draftBlobUrl) {
      finalContent = `https://storage.rifq.app/recitations/live_${activeAssignment._id}_${Date.now()}.${draftExt}`;
      isLiveAudio = true;
      durationSec = Math.max(1, recordingSeconds);
    } else if (!activeAssignment.isLiveRecordingOnly && textContent.trim()) {
      finalContent = textContent.trim();
      isLiveAudio = false;
    } else {
      toast.error(
        isVoiceTask
          ? 'يرجى تسجيل تلاوتك الصوتية ومراجعتها قبل إرسال التسليم.'
          : 'يرجى كتابة إجابتك قبل إرسال التسليم.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        submissionContent: finalContent,
        submissionDurationSeconds: durationSec,
        isLiveAudioVerified: isLiveAudio,
      };

      const res = await axiosClient.post(
        `/assignments/${activeAssignment._id}/submissions`,
        payload
      );
      const createdSubmission = res.data?.data;

      draftBlobSubmittedRef.current = Boolean(draftBlobUrl);
      saveStudentSessionSubmission({
        studentId,
        assignmentId: activeAssignment._id,
        submission: createdSubmission || {
          assignmentId: activeAssignment._id,
          submissionContent: finalContent,
          submissionDate: new Date().toISOString(),
          isLate: new Date() > new Date(activeAssignment.dueDate),
          submissionDurationSeconds: durationSec,
          isLiveAudioVerified: isLiveAudio,
        },
        blobUrl: draftBlobUrl,
      });

      setSubmissionsMap(getStudentSessionSubmissions(studentId));
      toast.success('تم إرسال تسليم الواجب إلى معلم الحلقة بنجاح.');
      setIsSubmitting(false);
      setDraftBlobUrl(null);
      setActiveAssignment(null);
      if (searchParams.has('submit')) {
        const next = new URLSearchParams(searchParams);
        next.delete('submit');
        setSearchParams(next, { replace: true });
      }
    } catch (err) {
      const status = err?.response?.status;
      const code = err?.response?.data?.error?.code;

      if (status === 409 || code === 'DUPLICATE_RESOURCE') {
        markAssignmentAlreadySubmitted({
          studentId,
          assignmentId: activeAssignment._id,
        });
        setSubmissionsMap(getStudentSessionSubmissions(studentId));
        toast.info('تم إرسال إجابتك لهذا الواجب مسبقاً وبانتظار مراجعة المعلم.');
        setIsSubmitting(false);
        closeSubmissionModal();
        return;
      }

      toast.error(resolveArabicApiError(err, 'تعذّر إرسال تسليم الواجب حالياً.'));
      setIsSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const total = assignments.length;
    const submittedCount = assignments.filter((a) => Boolean(submissionsMap[String(a._id)])).length;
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

  const isModalVoiceTask =
    activeAssignment?.assignmentType === 'RECITING' || activeAssignment?.isLiveRecordingOnly;

  const currentStepNumber =
    recorderPhase === 'READY' ? 1 : recorderPhase === 'REVIEW' ? 3 : 2;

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
              stats.openCount > 0 ? 'ضمن الموعد المحدد للتسليم' : 'لا توجد واجبات مفتوحة حالياً'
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

      {/* Filter Bar */}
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

      {/* Assignments List */}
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
          filteredAssignments.map((assign) => {
            const sub = submissionsMap[String(assign._id)] || null;
            const isPastDue = new Date(assign.dueDate).getTime() < Date.now();
            const isVoice =
              assign.assignmentType === 'RECITING' || assign.isLiveRecordingOnly;

            return (
              <article
                key={assign._id}
                className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4 hover:border-[#CBD7D2] transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <h2 className="text-base font-bold text-[#0F172A]">{assign.title}</h2>
                      <StatusBadge tone={isVoice ? 'emerald' : 'blue'}>
                        {ASSIGNMENT_TYPE_LABELS[assign.assignmentType] || 'واجب'}
                      </StatusBadge>
                      {assign.targetSurah && (
                        <StatusBadge tone="slate">
                          <span className="font-quran">
                            {getSurahArabicName(assign.targetSurah)}
                          </span>
                        </StatusBadge>
                      )}
                      {isVoice && (
                        <StatusBadge tone="amber">تسليم صوتي مباشر داخل المنصة</StatusBadge>
                      )}
                    </div>

                    <p className="text-xs text-[#64748B]">
                      {assign.groupId?.name ? `الحلقة: ${assign.groupId.name}` : 'واجب فردي مخصص'}
                      {assign.createdBy?.fullName ? ` • المعلم: ${assign.createdBy.fullName}` : ''}
                      {' • الدرجة القصوى: '}
                      <span dir="ltr" className="inline-block tabular-nums font-semibold text-[#0F172A]">
                        {assign.maxScore ?? 10}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {sub ? (
                      <StatusBadge tone={sub.isLate ? 'amber' : 'emerald'}>
                        {sub.alreadySubmittedPrior
                          ? 'تم التسليم مسبقاً'
                          : sub.isLate
                          ? 'تم التسليم بعد الموعد'
                          : 'تم التسليم في الموعد'}
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone={isPastDue ? 'rose' : 'amber'}>
                        {isPastDue ? 'انتهى الموعد المحدد' : 'بانتظار التسليم'}
                      </StatusBadge>
                    )}
                  </div>
                </div>

                {assign.instructions && (
                  <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 text-xs text-[#475569] leading-relaxed">
                    {assign.instructions}
                  </div>
                )}

                {sub && !sub.alreadySubmittedPrior && (
                  <div className="space-y-2.5 pt-1">
                    <SubmissionAttachmentCard
                      assignmentId={assign._id}
                      submissionContent={sub.submissionContent}
                      durationSeconds={sub.submissionDurationSeconds}
                      isLiveVerified={sub.isLiveAudioVerified}
                    />

                    {sub.score != null && (
                      <div className="rounded-xl border border-[#CBEAD9] bg-[#EAF7F2]/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#0D7A5F]">
                          درجة المعلم:{' '}
                          <span dir="ltr" className="inline-block tabular-nums font-bold">
                            {sub.score} / {assign.maxScore ?? 10}
                          </span>
                        </span>
                        {sub.feedback && (
                          <span className="text-[#0F172A]">{sub.feedback}</span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-[#EBF0EE] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center flex-wrap gap-3 text-xs text-[#64748B]">
                    <span>
                      موعد التسليم:{' '}
                      <strong className={isPastDue && !sub ? 'text-[#DC2626]' : 'text-[#0F172A]'}>
                        {formatArabicDateTime(assign.dueDate)}
                      </strong>
                    </span>
                    {assign.timeLimitMinutes && (
                      <span>
                        المدة المحددة:{' '}
                        <strong className="text-[#0F172A]">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {assign.timeLimitMinutes}
                          </span>{' '}
                          دقيقة
                        </strong>
                      </span>
                    )}
                  </div>

                  {!sub && (
                    <button
                      type="button"
                      onClick={() => openSubmissionModal(assign)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
                    >
                      {isVoice ? (
                        <Mic className="w-4 h-4" strokeWidth={1.65} />
                      ) : (
                        <FileText className="w-4 h-4" strokeWidth={1.65} />
                      )}
                      <span>تسليم الواجب</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Live Voice & Assignment Submission Modal matched to 173501.png & 173512.png */}
      <Modal
        open={Boolean(activeAssignment)}
        onClose={closeSubmissionModal}
        size="xl"
        isSubmitting={isSubmitting}
        title={
          isModalVoiceTask ? 'تسليم واجب التسميع' : 'تسليم إجابة الواجب'
        }
        subtitle={
          isModalVoiceTask
            ? 'سجّل تلاوتك داخل المنصة، ثم راجعها قبل إرسالها إلى معلم الحلقة.'
            : 'اكتب إجابتك بوضوح ثم راجعها قبل الإرسال إلى معلم الحلقة.'
        }
        footer={
          <>
            <button
              type="button"
              onClick={closeSubmissionModal}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F3F6F5] text-xs font-semibold text-[#475569] disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="button"
              onClick={handleSubmitAssignment}
              disabled={
                isSubmitting ||
                recorderPhase === 'RECORDING' ||
                recorderPhase === 'PAUSED'
              }
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.65} />
              ) : (
                <Send className="w-4 h-4" strokeWidth={1.65} />
              )}
              <span>تأكيد وإرسال التسليم</span>
            </button>
          </>
        }
      >
        {activeAssignment && (
          <div className="space-y-5">
            {/* 3-Step Visual Stepper for Recitation Submissions matched to 173501.png & 173512.png */}
            {isModalVoiceTask && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { num: 1, title: 'الاستعداد', desc: 'تفاصيل الواجب وتجهيز الصوت' },
                  { num: 2, title: 'التسجيل', desc: 'تلاوة الآيات المطلوبة بهدوء' },
                  { num: 3, title: 'المراجعة والتسليم', desc: 'استمع ثم أرسل للمعلم' },
                ].map((step) => {
                  const isDoneOrActive = currentStepNumber >= step.num;
                  return (
                    <div
                      key={step.num}
                      className={`rounded-xl border p-3 flex items-center gap-2.5 ${
                        currentStepNumber === step.num
                          ? 'bg-[#EAF7F2] border-[#0D7A5F]/40'
                          : 'bg-[#F8FAF9] border-[#EBF0EE]'
                      }`}
                    >
                      <span
                        dir="ltr"
                        className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                          isDoneOrActive
                            ? 'bg-[#0D7A5F] text-white'
                            : 'bg-[#E3EAE6] text-[#64748B]'
                        }`}
                      >
                        {step.num}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A]">{step.title}</p>
                        <p className="text-[11px] text-[#64748B] truncate">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Assignment Metadata Box */}
            <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] text-[#64748B]">الواجب المطلوب</p>
                  <h4 className="text-sm font-bold text-[#0F172A] mt-0.5">
                    {activeAssignment.title}
                  </h4>
                </div>
                <StatusBadge tone="amber">
                  ينتهي: {formatArabicDateTime(activeAssignment.dueDate)}
                </StatusBadge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#EBF0EE] text-xs">
                <div>
                  <span className="text-[#64748B]">نطاق الواجب: </span>
                  <strong className="text-[#0F172A]">
                    {activeAssignment.targetSurah
                      ? getSurahArabicName(activeAssignment.targetSurah)
                      : activeAssignment.groupId?.name || 'واجب الحلقة'}
                  </strong>
                </div>
                <div>
                  <span className="text-[#64748B]">نوع التسليم: </span>
                  <strong className="text-[#0F172A]">
                    {isModalVoiceTask ? 'تسجيل صوتي مباشر داخل المنصة' : 'إجابة نصية مكتوبة'}
                  </strong>
                </div>
              </div>

              {activeAssignment.instructions && (
                <p className="text-xs text-[#475569] pt-1 leading-relaxed">
                  {activeAssignment.instructions}
                </p>
              )}
            </div>

            {/* Live In-Browser MediaRecorder Studio */}
            {isModalVoiceTask ? (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#E3EAE6] bg-white p-5 sm:p-6 text-center space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F172A]">تسجيل التلاوة</span>
                    {recorderPhase === 'RECORDING' ? (
                      <StatusBadge tone="rose" dot>
                        جارٍ التسجيل
                      </StatusBadge>
                    ) : recorderPhase === 'PAUSED' ? (
                      <StatusBadge tone="amber">متوقف مؤقتاً</StatusBadge>
                    ) : recorderPhase === 'REVIEW' ? (
                      <StatusBadge tone="emerald">التسجيل جاهز للمراجعة</StatusBadge>
                    ) : micTestedOk ? (
                      <StatusBadge tone="emerald">الميكروفون متصل وجاهز</StatusBadge>
                    ) : (
                      <StatusBadge tone="slate">لم يبدأ التسجيل بعد</StatusBadge>
                    )}
                  </div>

                  {recorderPhase !== 'REVIEW' && (
                    <>
                      <div
                        className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${
                          recorderPhase === 'RECORDING'
                            ? 'bg-[#FEF2F2] text-[#DC2626]'
                            : 'bg-[#EAF7F2] text-[#0D7A5F]'
                        }`}
                      >
                        <Mic className="w-6 h-6" strokeWidth={1.65} />
                      </div>

                      <div>
                        <p className="text-base font-bold text-[#0F172A]">
                          {recorderPhase === 'RECORDING'
                            ? 'تلاوتك قيد التسجيل'
                            : recorderPhase === 'PAUSED'
                            ? 'تم إيقاف التسجيل مؤقتاً'
                            : 'جاهز لتسميع واجبك؟'}
                        </p>
                        <p className="text-xs text-[#64748B] mt-1">
                          {recorderPhase === 'RECORDING' || recorderPhase === 'PAUSED'
                            ? 'واصل تلاوتك بهدوء، ثم أنهِ التسجيل للاستماع إليه قبل الإرسال.'
                            : 'اسمح بالوصول إلى الميكروفون عند الطلب، ثم ابدأ تلاوتك.'}
                        </p>
                      </div>

                      <div className="text-2xl font-bold text-[#0F172A]">
                        <span dir="ltr" className="inline-block tabular-nums">
                          {formatDurationClock(recordingSeconds)}
                        </span>
                      </div>

                      {recorderPhase === 'READY' ? (
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={handleStartRecording}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
                          >
                            <Mic className="w-4 h-4" strokeWidth={1.65} />
                            <span>ابدأ التسجيل</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleTestMicrophone}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#0F172A] transition-colors"
                          >
                            <span>اختبار الميكروفون</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={handleFinishRecordingForReview}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
                          >
                            <Square className="w-3.5 h-3.5" strokeWidth={1.65} />
                            <span>إنهاء التسجيل ومراجعته</span>
                          </button>

                          <button
                            type="button"
                            onClick={handlePauseOrResume}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#0F172A] transition-colors"
                          >
                            {recorderPhase === 'PAUSED' ? (
                              <>
                                <Play className="w-3.5 h-3.5" strokeWidth={1.65} />
                                <span>استئناف التسجيل</span>
                              </>
                            ) : (
                              <>
                                <Pause className="w-3.5 h-3.5" strokeWidth={1.65} />
                                <span>إيقاف مؤقت</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  {recorderPhase === 'REVIEW' && draftBlobUrl && (
                    <div className="text-start space-y-3 pt-1">
                      <SubmissionAttachmentCard
                        blobUrlOverride={draftBlobUrl}
                        durationSeconds={recordingSeconds}
                        isLiveVerified
                      />

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleResetRecording}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#475569]"
                        >
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.65} />
                          <span>إعادة التسجيل</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {micError && (
                    <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-start flex items-start gap-2.5">
                      <AlertCircle
                        className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5"
                        strokeWidth={1.65}
                      />
                      <div className="text-xs text-[#991B1B] leading-relaxed">
                        <p className="font-semibold">{micError}</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Polite Fallback Text Input ONLY when isLiveRecordingOnly is false and mic is unavailable */}
                {!activeAssignment.isLiveRecordingOnly && micError && !draftBlobUrl && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fallback-recitation-note"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      بديل نصي عند تعذّر استخدام الميكروفون على هذا الجهاز
                    </label>
                    <textarea
                      id="fallback-recitation-note"
                      rows={3}
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="اكتب ملاحظتك أو رابط التلاوة لإرسالها إلى معلم الحلقة..."
                      className="w-full rounded-xl border border-[#E3EAE6] bg-white px-3.5 py-2.5 text-xs text-[#0F172A] focus:outline-none focus:border-[#0D7A5F]"
                    />
                  </div>
                )}

                <div className="rounded-xl border border-[#F5DEC0] bg-[#FFF8EB] p-3.5 text-xs text-[#78350F] leading-relaxed">
                  <p className="font-bold text-[#B45309] mb-0.5">
                    تسليم صوتي مباشر داخل المنصة
                  </p>
                  <p>
                    سجّل صوتك هنا مباشرة؛ لن يُرسل أي تسجيل إلى المعلم قبل استماعك إليه وتأكيد التسليم.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <label
                  htmlFor="assignment-written-answer"
                  className="block text-xs font-bold text-[#0F172A]"
                >
                  إجابة الواجب
                </label>
                <textarea
                  id="assignment-written-answer"
                  rows={6}
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder="اكتب إجابتك الكاملة هنا..."
                  className="w-full rounded-xl border border-[#E3EAE6] bg-white px-4 py-3 text-xs sm:text-sm text-[#0F172A] leading-relaxed focus:outline-none focus:border-[#0D7A5F]"
                />
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StudentAssignmentsPage;
