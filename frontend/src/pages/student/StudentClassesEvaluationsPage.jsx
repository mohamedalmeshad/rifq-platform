import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Users,
  Video,
} from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import {
  OnlineClassRoomModal,
  getDeliveryModeLabel,
  useOnlineClassLauncher,
} from '../../components/ui/OnlineClassRoomModal';
import { CardListSkeleton, KpiRowSkeleton, TableSkeleton } from '../../components/ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  EVALUATION_TYPE_LABELS,
  QURAN_PROGRESS_TYPE_LABELS,
  QURAN_SOURCE_LABELS,
  SESSION_TYPE_LABELS,
  TRACK_TYPE_LABELS,
  VERIFICATION_STATUS_META,
  formatArabicDate,
  formatArabicDateTime,
  formatScheduleDay,
  getUserDisplayName,
} from '../../utils/formatters';

export const StudentClassesEvaluationsPage = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const studentId = user?.profileId;
  const userDisplayName = getUserDisplayName(user);
  const { activeJitsiClass, launchOnlineClass, closeJitsiModal } = useOnlineClassLauncher();

  const initialTab = searchParams.get('tab') === 'records' ? 'RECORDS' : 'CLASSES';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [loading, setLoading] = useState(true);
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [groups, setGroups] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [evaluations, setEvaluations] = useState([]);
  const [quranProgress, setQuranProgress] = useState([]);
  const [activePlan, setActivePlan] = useState(null);
  const [selectedClassId, setSelectedClassId] = useState(null);
  const [quranTypeFilter, setQuranTypeFilter] = useState('ALL');

  const loadAll = useCallback(async () => {
    if (!studentId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const [onlineRes, groupsRes, sessionsRes, attRes, evalRes, progRes, plansRes] =
      await Promise.allSettled([
        axiosClient.get('/online-classes?limit=30'),
        axiosClient.get('/groups?limit=20'),
        axiosClient.get('/sessions?limit=30'),
        axiosClient.get(`/students/${studentId}/attendance-summary`),
        axiosClient.get(`/students/${studentId}/evaluations?limit=20`),
        axiosClient.get(`/students/${studentId}/quran-progress?limit=50`),
        axiosClient.get(`/students/${studentId}/revision-plans?status=ACTIVE`),
      ]);

    if (onlineRes.status === 'fulfilled') {
      const list = Array.isArray(onlineRes.value.data?.data) ? onlineRes.value.data.data : [];
      setOnlineClasses(list);
    }

    if (groupsRes.status === 'fulfilled') {
      setGroups(Array.isArray(groupsRes.value.data?.data) ? groupsRes.value.data.data : []);
    }

    if (sessionsRes.status === 'fulfilled') {
      setSessions(
        Array.isArray(sessionsRes.value.data?.data) ? sessionsRes.value.data.data : []
      );
    }

    if (attRes.status === 'fulfilled') {
      setAttendance(attRes.value.data?.data || null);
    }

    if (evalRes.status === 'fulfilled') {
      setEvaluations(Array.isArray(evalRes.value.data?.data) ? evalRes.value.data.data : []);
    }

    if (progRes.status === 'fulfilled') {
      setQuranProgress(
        Array.isArray(progRes.value.data?.data) ? progRes.value.data.data : []
      );
    }

    if (plansRes.status === 'fulfilled') {
      const plans = Array.isArray(plansRes.value.data?.data) ? plansRes.value.data.data : [];
      setActivePlan(plans.find((p) => p.status === 'ACTIVE') || null);
    }

    setLoading(false);
  }, [studentId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const { upcomingClasses, pastClasses } = useMemo(() => {
    const now = Date.now();
    const upcoming = onlineClasses
      .filter((c) => new Date(c.scheduledAt).getTime() >= now)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
    const past = onlineClasses
      .filter((c) => new Date(c.scheduledAt).getTime() < now)
      .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
    return { upcomingClasses: upcoming, pastClasses: past };
  }, [onlineClasses]);

  const featuredClass = useMemo(() => {
    if (selectedClassId) {
      const match = onlineClasses.find((c) => String(c._id) === String(selectedClassId));
      if (match) return match;
    }
    return upcomingClasses[0] || pastClasses[0] || null;
  }, [onlineClasses, pastClasses, selectedClassId, upcomingClasses]);

  const topRevisionHint = useMemo(() => {
    const items = activePlan?.items || [];
    if (!items.length) return null;
    const sorted = [...items].sort(
      (a, b) => (Number(b.priorityIndex) || 0) - (Number(a.priorityIndex) || 0)
    );
    return sorted.find((i) => !i.isCompleted) || sorted[0];
  }, [activePlan]);

  const filteredQuranRecords = useMemo(() => {
    if (quranTypeFilter === 'ALL') return quranProgress;
    return quranProgress.filter((r) => r.type === quranTypeFilter);
  }, [quranProgress, quranTypeFilter]);

  const handleSwitchTab = (tabValue) => {
    setActiveTab(tabValue);
    const next = new URLSearchParams(searchParams);
    if (tabValue === 'RECORDS') {
      next.set('tab', 'records');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const featuredTrack =
    TRACK_TYPE_LABELS[featuredClass?.groupId?.trackType] || TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
  const isFeaturedUpcoming =
    featuredClass && new Date(featuredClass.scheduledAt).getTime() >= Date.now();

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="بوابة الطالب / الحصص والتقييمات"
        title="الحصص المباشرة والتقييمات"
        subtitle="تفاصيل حلقاتك وروابط اللقاءات المباشرة، مع سجل الحضور والتقييمات المعتمدة"
        actions={
          <FilterPills
            value={activeTab}
            onChange={handleSwitchTab}
            options={[
              { value: 'CLASSES', label: 'الحصص المباشرة والحلقات' },
              { value: 'RECORDS', label: 'التقييمات والسجل القرآني' },
            ]}
          />
        }
      />

      {activeTab === 'CLASSES' ? (
        <div className="space-y-6">
          {/* Featured Class 2-Column View matched to 173856.png */}
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 bg-white border border-[#E3EAE6] rounded-2xl p-6">
                <CardListSkeleton rows={3} />
              </div>
              <div className="lg:col-span-4 bg-white border border-[#E3EAE6] rounded-2xl p-6">
                <CardListSkeleton rows={2} />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Right Main Details Column (8 cols) */}
              <div className="lg:col-span-8 space-y-5">
                <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#0F172A]">
                      {featuredClass
                        ? featuredClass.title
                        : groups[0]?.name || 'تفاصيل الحصة القادمة'}
                    </h2>
                    {featuredClass && (
                      <StatusBadge tone={isFeaturedUpcoming ? 'emerald' : 'slate'}>
                        {isFeaturedUpcoming ? 'حصة قادمة' : 'حصة سابقة'}
                      </StatusBadge>
                    )}
                  </div>

                  {featuredClass ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
                        <p className="text-[11px] text-[#64748B]">الموعد</p>
                        <p className="text-xs font-bold text-[#0F172A] mt-1">
                          {formatArabicDateTime(featuredClass.scheduledAt)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
                        <p className="text-[11px] text-[#64748B]">المسار والحلقة</p>
                        <p className="text-xs font-bold text-[#0F172A] mt-1">
                          {featuredClass.groupId?.name || featuredTrack.label}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5">
                        <p className="text-[11px] text-[#64748B]">مكان اللقاء</p>
                        <p className="text-xs font-bold text-[#0F172A] mt-1">
                          {getDeliveryModeLabel({ meetingUrl: featuredClass.meetingUrl })}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <EmptyState
                      icon={Video}
                      title="لا توجد حصة مرئية مجدولة حالياً"
                      description="يمكنك متابعة مواعيد حلقاتك الأسبوعية وسجل الجلسات المنعقدة أدناه."
                    />
                  )}
                </section>

                {/* Review Before Joining Card matched to 173856.png */}
                {topRevisionHint && (
                  <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-3">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-[#0D7A5F]" strokeWidth={1.65} />
                      <h3 className="text-sm font-bold text-[#0F172A]">راجع قبل الانضمام</h3>
                    </div>
                    <p className="text-xs text-[#64748B]">
                      من خطة مراجعتك النشطة، لتدخل الحلقة أكثر استعداداً
                    </p>

                    <div className="rounded-xl border border-[#CBEAD9] bg-[#EAF7F2]/65 p-4">
                      <p className="font-quran text-lg font-bold text-[#0D7A5F]">
                        {getSurahArabicName(topRevisionHint.surah)} — الآيات{' '}
                        <span dir="ltr" className="inline-block tabular-nums">
                          {topRevisionHint.startAyah}–{topRevisionHint.endAyah}
                        </span>
                      </p>
                      <p className="text-xs text-[#0F172A] mt-1">
                        راجع مواضع التردد واضبط مخارج الحروف وأحكام المد قبل بدء التسميع.
                      </p>
                    </div>
                  </section>
                )}

                {/* Before Entering Checklist matched to 173856.png */}
                <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 space-y-3.5">
                  <h3 className="text-sm font-bold text-[#0F172A]">قبل دخول الحلقة</h3>
                  <div className="space-y-3">
                    {[
                      {
                        num: '1',
                        title: 'جهّز المصحف وملاحظات المراجعة',
                        desc: 'اختر مكاناً هادئاً يساعدك على التركيز أثناء التلاوة.',
                      },
                      {
                        num: '2',
                        title: 'تأكد من اتصالك بالإنترنت',
                        desc: 'استخدم سماعة رأس لتسمع توجيهات المعلم بوضوح.',
                      },
                      {
                        num: '3',
                        title: 'ادخل باسمك المسجّل في المنصة',
                        desc: 'أبقِ الميكروفون مغلقاً حتى يحين دورك في التسميع.',
                      },
                    ].map((item) => (
                      <div key={item.num} className="flex items-start gap-3">
                        <span
                          dir="ltr"
                          className="w-6 h-6 rounded-full bg-[#EAF7F2] text-[#0D7A5F] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5"
                        >
                          {item.num}
                        </span>
                        <div>
                          <p className="text-xs font-bold text-[#0F172A]">{item.title}</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Left Action Column (4 cols) matched to 173856.png */}
              <aside className="lg:col-span-4 space-y-5">
                <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#EAF7F2] text-[#0D7A5F] flex items-center justify-center mx-auto">
                    <Video className="w-5 h-5" strokeWidth={1.65} />
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-[#0F172A]">
                      {featuredClass ? 'جاهز للانضمام؟' : 'غرفة اللقاء المباشر'}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-1">
                      {featuredClass
                        ? formatArabicDateTime(featuredClass.scheduledAt)
                        : 'لا يوجد لقاء نشط في هذه اللحظة'}
                    </p>
                  </div>

                  {featuredClass && (
                    <button
                      type="button"
                      onClick={() => launchOnlineClass(featuredClass)}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
                    >
                      انضمام إلى الحصة
                    </button>
                  )}

                  <div className="rounded-xl bg-[#F8FAF9] border border-[#EBF0EE] p-3 text-[11px] text-[#64748B]">
                    قد يطلب منك المعلم الانتظار لحظات قبل بدء دورك في الحلقة.
                  </div>
                </section>

                {/* Other Scheduled / Enrolled Groups List */}
                <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#0F172A]">حلقاتي المسجّل بها</h3>

                  {groups.length === 0 ? (
                    <p className="text-xs text-[#64748B]">لم يتم إدراجك في حلقات بعد.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {groups.map((grp) => {
                        const track =
                          TRACK_TYPE_LABELS[grp.trackType] || TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
                        return (
                          <div
                            key={grp._id}
                            className="rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3.5 space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-[#0F172A]">{grp.name}</p>
                              <StatusBadge tone={track.tone}>{track.label}</StatusBadge>
                            </div>
                            {grp.teacherId?.fullName && (
                              <p className="text-[11px] text-[#64748B]">
                                المعلم: {grp.teacherId.fullName}
                              </p>
                            )}
                            {grp.schedule?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-1">
                                {grp.schedule.map((slot, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-lg bg-white border border-[#E3EAE6] text-[11px] text-[#475569]"
                                  >
                                    {formatScheduleDay(slot.day)} •{' '}
                                    <span dir="ltr" className="inline-block tabular-nums">
                                      {slot.time}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {onlineClasses.length > 1 && (
                  <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-2.5">
                    <h3 className="text-sm font-bold text-[#0F172A]">جميع اللقاءات المرئية</h3>
                    {onlineClasses.slice(0, 5).map((cls) => {
                      const selected = String(featuredClass?._id) === String(cls._id);
                      return (
                        <button
                          key={cls._id}
                          type="button"
                          onClick={() => setSelectedClassId(cls._id)}
                          className={`w-full text-start rounded-xl border p-3 transition-colors ${
                            selected
                              ? 'bg-[#DDF2E9] border-[#0D7A5F]'
                              : 'bg-[#F8FAF9] border-[#EBF0EE] hover:bg-white'
                          }`}
                        >
                          <p className="text-xs font-bold text-[#0F172A] truncate">{cls.title}</p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">
                            {formatArabicDateTime(cls.scheduledAt)}
                          </p>
                        </button>
                      );
                    })}
                  </section>
                )}
              </aside>
            </div>
          )}

          {/* Conducted Sessions History Table */}
          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
            <div className="mb-4">
              <h2 className="text-base font-bold text-[#0F172A]">سجل جلسات الحلقات المنعقدة</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                جميع جلسات الحفظ والمراجعة المنعقدة في حلقاتك الحضورية وعن بُعد
              </p>
            </div>

            {loading ? (
              <TableSkeleton rows={4} />
            ) : sessions.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="لا توجد جلسات مسجلة بعد"
                description="ستظهر جلسات حلقاتك هنا فور تسجيلها من معلم الحلقة."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-[#EBF0EE] bg-[#F8FAF9] text-[#64748B]">
                      <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                      <th className="py-3 px-3 font-semibold text-start">الحلقة</th>
                      <th className="py-3 px-3 font-semibold text-start">نوع الجلسة</th>
                      <th className="py-3 px-3 font-semibold text-start">طريقة الانعقاد</th>
                      <th className="py-3 px-3 font-semibold text-start rounded-e-xl">ملاحظات الجلسة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF0EE]">
                    {sessions.map((sess) => {
                      const isOnline = sess.type === 'ONLINE' || Boolean(sess.onlineClassId);
                      return (
                        <tr key={sess._id} className="hover:bg-[#F8FAF9]">
                          <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                            {formatArabicDate(sess.date)}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-[#0F172A]">
                            {sess.groupId?.name || 'حلقة'}
                          </td>
                          <td className="py-3.5 px-3 text-[#475569]">
                            {SESSION_TYPE_LABELS[sess.type] || 'جلسة'}
                          </td>
                          <td className="py-3.5 px-3">
                            <StatusBadge tone={isOnline ? 'blue' : 'slate'}>
                              {isOnline ? 'عن بُعد' : 'حضوري'}
                            </StatusBadge>
                          </td>
                          <td className="py-3.5 px-3 text-[#475569]">{sess.notes || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Attendance Summary KPIs */}
          {loading ? (
            <KpiRowSkeleton count={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                title="نسبة الحضور العامة"
                value={
                  attendance?.attendancePercentage != null
                    ? `${attendance.attendancePercentage}%`
                    : '—'
                }
                ltrValue
                subtitle={`إجمالي ${attendance?.totalSessions ?? 0} جلسات`}
                subtitleTone="emerald"
                icon={CheckCircle2}
                tone="emerald"
              />
              <StatCard
                title="مرات الحضور المنتظم"
                value={attendance?.counts?.PRESENT ?? 0}
                subtitle={`بالإضافة إلى ${attendance?.counts?.EXCUSED ?? 0} بعذر مقبول`}
                icon={Users}
                tone="emerald"
              />
              <StatCard
                title="تأخر أو غياب"
                value={(attendance?.counts?.LATE ?? 0) + (attendance?.counts?.ABSENT ?? 0)}
                subtitle={`${attendance?.counts?.LATE ?? 0} تأخر • ${
                  attendance?.counts?.ABSENT ?? 0
                } غياب`}
                icon={Clock}
                tone={(attendance?.counts?.ABSENT ?? 0) > 0 ? 'rose' : 'slate'}
              />
              <StatCard
                title="بطاقات التقييم الصادرة"
                value={evaluations.length}
                subtitle="تقييمات دورية ونهائية معتمدة"
                icon={Award}
                tone="blue"
              />
            </div>
          )}

          {/* Evaluation Cards */}
          <section className="space-y-3">
            <h2 className="text-base font-bold text-[#0F172A]">بطاقات التقييم</h2>

            {loading ? (
              <CardListSkeleton rows={2} />
            ) : evaluations.length === 0 ? (
              <div className="bg-white border border-[#E3EAE6] rounded-2xl p-6">
                <EmptyState
                  icon={Award}
                  title="لم تصدر بطاقات تقييم بعد"
                  description="ستظهر التقييمات الدورية والنهائية هنا فور إصدارها من معلم الحلقة."
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {evaluations.map((ev) => (
                  <article
                    key={ev._id}
                    className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#0F172A]">
                          {EVALUATION_TYPE_LABELS[ev.type] || 'تقييم'} •{' '}
                          {ev.groupId?.name || 'الحلقة'}
                        </h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {ev.teacherId?.fullName ? `المعلم: ${ev.teacherId.fullName} • ` : ''}
                          {formatArabicDate(ev.createdAt)}
                        </p>
                      </div>
                      <StatusBadge tone={ev.type === 'FINAL' ? 'blue' : 'emerald'}>
                        {ev.type === 'FINAL' ? 'نهائي' : 'دوري'}
                      </StatusBadge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#EBF0EE] bg-[#F8FAF9] p-3 text-center">
                      <div>
                        <p className="text-[11px] text-[#64748B]">التقييم العام</p>
                        <p className="text-sm font-bold text-[#0D7A5F] mt-0.5">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {Number(ev.overallScore).toFixed(1)} / 10
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#64748B]">نسبة الحضور</p>
                        <p className="text-sm font-bold text-[#0F172A] mt-0.5">
                          <span dir="ltr" className="inline-block tabular-nums">
                            {ev.attendancePercentage != null ? `${ev.attendancePercentage}%` : '—'}
                          </span>
                        </p>
                      </div>
                    </div>

                    {ev.comments && (
                      <p className="text-xs text-[#475569] leading-relaxed">{ev.comments}</p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Complete Quran Progress Log */}
          <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
              <h2 className="text-base font-bold text-[#0F172A]">السجل القرآني</h2>
              <FilterPills
                size="sm"
                variant="soft"
                value={quranTypeFilter}
                onChange={setQuranTypeFilter}
                options={[
                  { value: 'ALL', label: 'الكل', count: quranProgress.length },
                  { value: 'NEW_MEMORIZATION', label: 'حفظ جديد' },
                  { value: 'REVISION', label: 'مراجعة' },
                ]}
              />
            </div>

            {loading ? (
              <TableSkeleton rows={5} />
            ) : filteredQuranRecords.length === 0 ? (
              <EmptyState
                icon={BookOpen}
                title="لا توجد سجلات تلاوة مطابقة"
                description="ستظهر سجلات الحفظ الجديد والمراجعة هنا فور رصدها."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-start">
                  <thead>
                    <tr className="border-b border-[#EBF0EE] bg-[#F8FAF9] text-[#64748B]">
                      <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                      <th className="py-3 px-3 font-semibold text-start">السورة والآيات</th>
                      <th className="py-3 px-3 font-semibold text-start">النوع</th>
                      <th className="py-3 px-3 font-semibold text-start">الحفظ</th>
                      <th className="py-3 px-3 font-semibold text-start">التجويد</th>
                      <th className="py-3 px-3 font-semibold text-start">الأخطاء</th>
                      <th className="py-3 px-3 font-semibold text-start">ملاحظات المعلم</th>
                      <th className="py-3 px-3 font-semibold text-start rounded-e-xl">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EBF0EE]">
                    {filteredQuranRecords.map((rec) => {
                      const verifyMeta =
                        VERIFICATION_STATUS_META[rec.verificationStatus] ||
                        VERIFICATION_STATUS_META.VERIFIED;

                      return (
                        <tr key={rec._id} className="hover:bg-[#F8FAF9]">
                          <td className="py-3.5 px-3 text-[#64748B] whitespace-nowrap">
                            {formatArabicDate(rec.createdAt)}
                          </td>
                          <td className="py-3.5 px-3 font-quran text-base font-bold text-[#0F172A] whitespace-nowrap">
                            {getSurahArabicName(rec.surah, rec.arabicName)} • الآيات{' '}
                            <span dir="ltr" className="inline-block tabular-nums text-xs font-sans">
                              {rec.startAyah}–{rec.endAyah}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 font-semibold text-[#0D7A5F]">
                            {QURAN_PROGRESS_TYPE_LABELS[rec.type] || 'تسميع'}
                          </td>
                          <td className="py-3.5 px-3 font-bold text-[#0F172A] whitespace-nowrap">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {Number(rec.score).toFixed(1)} / 10
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-[#475569] whitespace-nowrap">
                            {rec.tajweedScore != null ? (
                              <span dir="ltr" className="inline-block tabular-nums">
                                {Number(rec.tajweedScore).toFixed(1)} / 10
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="py-3.5 px-3 text-[#475569]">
                            <span dir="ltr" className="inline-block tabular-nums">
                              {rec.mistakeCount ?? 0}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-[#475569] max-w-xs">
                            {rec.notes || '—'}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <div className="flex flex-col items-start gap-1">
                              <span className="text-[11px] text-[#64748B]">
                                {QURAN_SOURCE_LABELS[rec.source] || 'تقييم المعلم'}
                              </span>
                              <StatusBadge tone={verifyMeta.tone}>{verifyMeta.label}</StatusBadge>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      <OnlineClassRoomModal
        open={Boolean(activeJitsiClass)}
        onClose={closeJitsiModal}
        onlineClass={activeJitsiClass}
        userDisplayName={userDisplayName}
      />
    </div>
  );
};

export default StudentClassesEvaluationsPage;
