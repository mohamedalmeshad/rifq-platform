import { BookOpen, Calendar, Video } from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { getDeliveryModeLabel } from '../ui/OnlineClassRoomModal';
import { CardListSkeleton, TableSkeleton } from '../ui/Skeleton';
import { getSurahArabicName } from '../../utils/quranSurahs';
import {
  SESSION_TYPE_LABELS,
  TRACK_TYPE_LABELS,
  formatArabicDate,
  formatArabicDateTime,
  formatScheduleDay,
} from '../../utils/formatters';

export const StudentClassesTabView = ({
  loading,
  featuredClass,
  onlineClasses,
  groups,
  sessions,
  topRevisionHint,
  onSelectClass,
  onLaunchClass,
}) => {
  const featuredTrack =
    TRACK_TYPE_LABELS[featuredClass?.groupId?.trackType] ||
    TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
  const isFeaturedUpcoming =
    featuredClass && new Date(featuredClass.scheduledAt).getTime() >= Date.now();

  return (
    <div className="space-y-6">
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
                  onClick={() => onLaunchClass(featuredClass)}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0D7A5F] hover:bg-[#0A644E] text-white text-xs font-semibold transition-colors"
                >
                  انضمام إلى الحصة
                </button>
              )}

              <div className="rounded-xl bg-[#F8FAF9] border border-[#EBF0EE] p-3 text-[11px] text-[#64748B]">
                قد يطلب منك المعلم الانتظار لحظات قبل بدء دورك في الحلقة.
              </div>
            </section>

            <section className="bg-white border border-[#E3EAE6] rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A]">حلقاتي المسجّل بها</h3>

              {groups.length === 0 ? (
                <p className="text-xs text-[#64748B]">لم يتم إدراجك في حلقات بعد.</p>
              ) : (
                <div className="space-y-2.5">
                  {groups.map((grp) => {
                    const track =
                      TRACK_TYPE_LABELS[grp.trackType] ||
                      TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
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
                      onClick={() => onSelectClass(cls._id)}
                      aria-pressed={selected}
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
  );
};

export default StudentClassesTabView;
