import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ClipboardCheck, Mic } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { studentApi } from '../../api/studentApi';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PageHeader } from '../../components/ui/PageHeader';
import { ErrorState } from '../../components/ui/ErrorState';
import { getRpiPriorityMeta, getSurahArabicName } from '../../utils/quranSurahs';
import { resolveArabicApiError } from '../../utils/formatters';

export const StudentAiStudioPage = () => {
  const { user } = useAuth();
  const studentId = user?.profileId;
  const abortRef = useRef(null);

  const [loadError, setLoadError] = useState('');
  const [activePlan, setActivePlan] = useState(null);
  const [latestProgress, setLatestProgress] = useState([]);

  const loadContext = useCallback(async () => {
    abortRef.current?.abort();
    if (!studentId) return;

    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoadError('');

    const results = await Promise.allSettled([
      studentApi.listRevisionPlans(studentId, { status: 'ACTIVE' }, { signal }),
      studentApi.listQuranProgress(studentId, { limit: 10 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    const anyFulfilled = results.some((r) => r.status === 'fulfilled');

    if (!anyFulfilled && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات الورد المقترح حالياً.'
        )
      );
      return;
    }

    const [plansRes, progRes] = results;

    if (plansRes.status === 'fulfilled') {
      setActivePlan(plansRes.value.find((p) => p.status === 'ACTIVE') || null);
    }
    if (progRes.status === 'fulfilled') {
      setLatestProgress(progRes.value);
    }
  }, [studentId]);

  useEffect(() => {
    loadContext();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadContext]);

  const suggestedWard = useMemo(() => {
    const items = activePlan?.items || [];
    if (items.length > 0) {
      const sorted = [...items].sort(
        (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
      );
      const next = sorted.find((i) => !i.isCompleted) || sorted[0];
      return {
        surah: next.surah,
        startAyah: next.startAyah,
        endAyah: next.endAyah,
        priorityLabel: getRpiPriorityMeta(next.priorityIndex).label,
      };
    }

    if (latestProgress.length > 0) {
      const first = latestProgress[0];
      return {
        surah: first.surah,
        startAyah: first.startAyah,
        endAyah: first.endAyah,
        priorityLabel: 'من سجل التلاوة',
      };
    }

    return null;
  }, [activePlan, latestProgress]);

  const teacherNote = useMemo(() => {
    if (suggestedWard) {
      const bySurah = latestProgress.find(
        (r) => Number(r.surah) === Number(suggestedWard.surah) && r.notes?.trim()
      );
      if (bySurah) return bySurah.notes.trim();
    }
    const anyWithNote = latestProgress.find((r) => r.notes?.trim());
    return anyWithNote ? anyWithNote.notes.trim() : null;
  }, [latestProgress, suggestedWard]);

  const backAction = (
    <Link
      to="/student"
      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-xs font-semibold text-[#0D7A5F] transition-colors"
    >
      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.65} />
      <span>العودة للرئيسية</span>
    </Link>
  );

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="الرئيسية / استوديو التسميع الذكي"
          title="استوديو التسميع الذكي"
          subtitle="تدرّب بثقة واستعد لتسميع وردك بإشراف واعتماد معلم الحلقة"
          actions={backAction}
        />
        <ErrorState message={loadError} onRetry={loadContext} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="الرئيسية / استوديو التسميع الذكي"
        title="استوديو التسميع الذكي"
        subtitle="تدرّب بثقة واستعد لتسميع وردك بإشراف واعتماد معلم الحلقة"
        actions={backAction}
      />

      <div className="bg-white border border-[#E3EAE6] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            step: '1',
            title: 'الاستعداد',
            desc: 'تحديد الورد وتجهيز الميكروفون',
            active: true,
          },
          {
            step: '2',
            title: 'التسميع',
            desc: 'قراءة الآيات بصوت واضح وطمأنينة',
            active: false,
          },
          {
            step: '3',
            title: 'المراجعة والاعتماد',
            desc: 'مراجعة الملاحظات بإشراف معلم الحلقة',
            active: false,
          },
        ].map((item) => (
          <div
            key={item.step}
            className={`rounded-xl p-3 flex items-center gap-3 ${
              item.active
                ? 'bg-[#EAF7F2]/60 border border-[#CBEAD9]'
                : 'bg-[#F8FAF9] border border-[#EBF0EE]'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                item.active ? 'bg-[#0D7A5F] text-white' : 'bg-[#E3EAE6] text-[#64748B]'
              }`}
            >
              <span dir="ltr" className="inline-block tabular-nums">
                {item.step}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#0F172A]">{item.title}</p>
              <p className="text-[11px] text-[#64748B] truncate">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-5">
          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F172A]">ورد المراجعة المقترح</h2>
              <p className="text-xs text-[#64748B] mt-0.5">مرتبط بخطتك النشطة وسجل تلاوتك</p>
            </div>

            {suggestedWard ? (
              <div className="divide-y divide-[#EBF0EE] text-xs">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748B]">السورة</span>
                  <span className="font-quran text-base font-bold text-[#0F172A]">
                    {getSurahArabicName(suggestedWard.surah)}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748B]">نطاق التسميع</span>
                  <span className="font-bold text-[#0F172A]">
                    الآيات{' '}
                    <span dir="ltr" className="inline-block tabular-nums">
                      {suggestedWard.startAyah} إلى {suggestedWard.endAyah}
                    </span>
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748B]">أولوية المراجعة</span>
                  <span className="font-bold text-[#0D7A5F]">
                    {suggestedWard.priorityLabel}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#64748B] leading-relaxed py-2">
                لا يوجد ورد مراجعة مسجّل بعد في خطتك الحالية.
              </p>
            )}
          </section>

          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-[#0F172A]">قبل أن تبدأ</h2>

            {[
              {
                num: '1',
                title: 'اختر مكاناً هادئاً',
                desc: 'قلّل الضوضاء المحيطة لتسجيل أوضح لتلاوتك.',
              },
              {
                num: '2',
                title: 'اقرأ بصوت طبيعي ومتأنٍّ',
                desc: 'حافظ على مخارج الحروف وأحكام التجويد.',
              },
              {
                num: '3',
                title: 'اعتماد المعلم هو الأساس',
                desc: 'تُراجَع التلاوات دائماً من معلم الحلقة لضمان دقة التوجيه.',
              },
            ].map((tip) => (
              <div key={tip.num} className="flex items-start gap-3">
                <span
                  dir="ltr"
                  className="w-6 h-6 rounded-full bg-[#EAF7F2] text-[#0D7A5F] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5"
                >
                  {tip.num}
                </span>
                <div>
                  <p className="text-xs font-bold text-[#0F172A]">{tip.title}</p>
                  <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">
                    {tip.desc}
                  </p>
                </div>
              </div>
            ))}
          </section>

          {teacherNote && (
            <section className="rounded-2xl border border-[#F5DEC0] bg-[#FFF8EB] p-5 space-y-1.5">
              <p className="text-xs font-bold text-[#B45309]">تذكير من معلمك</p>
              <p className="text-xs text-[#78350F] leading-relaxed">{teacherNote}</p>
              <p className="text-[11px] text-[#B45309]/80 pt-1">
                من ملاحظات جلساتك السابقة
              </p>
            </section>
          )}
        </div>

        <section className="lg:col-span-8 bg-white border border-[#E3EAE6] rounded-2xl p-6 sm:p-10 flex flex-col items-center justify-center text-center min-h-[380px]">
          <StatusBadge tone="emerald">قريباً</StatusBadge>

          <div className="w-16 h-16 rounded-2xl bg-[#EAF7F2] border border-[#CBEAD9] text-[#0D7A5F] flex items-center justify-center mt-5 mb-4">
            <Mic className="w-7 h-7" strokeWidth={1.65} />
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-[#0F172A]">
            مساحة التسميع الذاتي الذكي قيد الإطلاق
          </h2>

          <p className="text-xs sm:text-sm text-[#64748B] max-w-lg mt-2.5 leading-relaxed">
            ستتيح لك هذه المساحة قريباً تسميع وردك صوتياً والحصول على ملاحظات فورية تساعدك على تثبيت الحفظ والتجويد قبل عرض التلاوة على معلم الحلقة لاعتمادها.
          </p>

          <div className="mt-6 rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] px-5 py-3.5 max-w-md w-full">
            <p className="text-xs text-[#475569] leading-relaxed">
              يمكنك الآن تسجيل وتلاوة واجبات التسميع المطلوبة منك مباشرة عبر صفحة الواجبات، أو متابعة مقاطع خطة المراجعة النشطة.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/student/assignments"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
            >
              <BookOpen className="w-4 h-4" strokeWidth={1.65} />
              <span>الانتقال إلى واجبات التسميع</span>
            </Link>

            <Link
              to="/student/revision-plan"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E3EAE6] bg-white hover:bg-[#F8FAF9] text-[#0F172A] text-xs font-semibold transition-colors"
            >
              <ClipboardCheck className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
              <span>استعراض خطة المراجعة</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
};

export default StudentAiStudioPage;
