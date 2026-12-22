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
          <div className="lg:col-span-8 bg-surface border border-hairline rounded-2xl p-6">
            <CardListSkeleton rows={3} />
          </div>
          <div className="lg:col-span-4 bg-surface border border-hairline rounded-2xl p-6">
            <CardListSkeleton rows={2} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-5">
            <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-ink">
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
                <div className="rounded-xl border border-hairline-subtle bg-canvas grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-hairline-subtle">
                  <div className="p-3.5">
                    <p className="text-[11px] text-ink-muted">الموعد</p>
                    <p className="text-xs font-bold text-ink mt-1">
                      {formatArabicDateTime(featuredClass.scheduledAt)}
                    </p>
                  </div>

                  <div className="p-3.5">
                    <p className="text-[11px] text-ink-muted">المسار والحلقة</p>
                    <p className="text-xs font-bold text-ink mt-1">
                      {featuredClass.groupId?.name || featuredTrack.label}
                    </p>
                  </div>

                  <div className="p-3.5">
                    <p className="text-[11px] text-ink-muted">مكان اللقاء</p>
                    <p className="text-xs font-bold text-ink mt-1">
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
              <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-brand" strokeWidth={1.65} />
                  <h3 className="text-sm font-bold text-ink">راجع قبل الانضمام</h3>
                </div>
                <p className="text-xs text-ink-muted">
                  من خطة مراجعتك النشطة، لتدخل الحلقة أكثر استعداداً
                </p>

                <div className="rounded-xl border border-brand-border bg-brand-soft p-4">
                  <p className="font-quran text-lg font-bold text-brand">
                    {getSurahArabicName(topRevisionHint.surah)} — الآيات{' '}
                    <span dir="ltr" className="inline-block tabular-nums">
                      {topRevisionHint.startAyah}–{topRevisionHint.endAyah}
                    </span>
                  </p>
                  <p className="text-xs text-ink mt-1">
                    راجع مواضع التردد واضبط مخارج الحروف وأحكام المد قبل بدء التسميع.
                  </p>
                </div>
              </section>
            )}

            <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-3.5">
              <h3 className="text-sm font-bold text-ink">قبل دخول الحلقة</h3>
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
                      className="w-6 h-6 rounded-full bg-brand-soft text-brand text-xs font-bold flex items-center justify-center shrink-0 tabular-nums mt-0.5"
                    >
                      {item.num}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">{item.title}</p>
                      <p className="text-[11px] text-ink-muted mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-brand-soft text-brand flex items-center justify-center mx-auto">
                <Video className="w-5 h-5" strokeWidth={1.65} />
              </div>

              <div>
                <h3 className="text-base font-bold text-ink">
                  {featuredClass ? 'جاهز للانضمام؟' : 'غرفة اللقاء المباشر'}
                </h3>
                <p className="text-xs text-ink-muted mt-1">
                  {featuredClass
                    ? formatArabicDateTime(featuredClass.scheduledAt)
                    : 'لا يوجد لقاء نشط في هذه اللحظة'}
                </p>
              </div>

              {featuredClass && (
                <button
                  type="button"
                  onClick={() => onLaunchClass(featuredClass)}
                  className="w-full py-2.5 px-4 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
                >
                  انضمام إلى الحصة
                </button>
              )}

              <p className="text-[11px] text-ink-muted leading-relaxed">
                قد يطلب منك المعلم الانتظار لحظات قبل بدء دورك في الحلقة.
              </p>
            </section>

            <section className="bg-surface border border-hairline rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-ink">حلقاتي المسجّل بها</h3>

              {groups.length === 0 ? (
                <p className="text-xs text-ink-muted">لم يتم إدراجك في حلقات بعد.</p>
              ) : (
                <div className="divide-y divide-hairline-subtle">
                  {groups.map((grp) => {
                    const track =
                      TRACK_TYPE_LABELS[grp.trackType] ||
                      TRACK_TYPE_LABELS.QURAN_MEMORIZATION;
                    return (
                      <div key={grp._id} className="py-3 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-ink">{grp.name}</p>
                          <StatusBadge tone={track.tone}>{track.label}</StatusBadge>
                        </div>
                        {grp.teacherId?.fullName && (
                          <p className="text-[11px] text-ink-muted">
                            المعلم: {grp.teacherId.fullName}
                          </p>
                        )}
                        {grp.schedule?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {grp.schedule.map((slot, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-lg bg-canvas border border-hairline text-[11px] text-ink-muted"
                              >
                                {formatScheduleDay(slot.day)} —{' '}
                                <span dir="ltr" className="inline-block tabular-nums text-ink">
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
              <section className="bg-surface border border-hairline rounded-2xl p-5 space-y-2.5">
                <h3 className="text-sm font-bold text-ink">جميع اللقاءات المرئية</h3>
                {onlineClasses.slice(0, 5).map((cls) => {
                  const selected = String(featuredClass?._id) === String(cls._id);
                  return (
                    <button
                      key={cls._id}
                      type="button"
                      onClick={() => onSelectClass(cls._id)}
                      aria-pressed={selected}
                      className={`w-full text-start rounded-xl border p-3 transition-colors duration-150 ${
                        selected
                          ? 'bg-brand-soft border-brand-border'
                          : 'bg-canvas border-hairline-subtle hover:bg-surface'
                      }`}
                    >
                      <p className="text-xs font-bold text-ink truncate">{cls.title}</p>
                      <p className="text-[11px] text-ink-muted mt-0.5">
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

      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-bold text-ink">سجل جلسات الحلقات المنعقدة</h2>
          <p className="text-xs text-ink-muted mt-0.5">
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
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-ink-muted">
                  <th className="py-3 px-3 font-semibold text-start rounded-s-xl">التاريخ</th>
                  <th className="py-3 px-3 font-semibold text-start">الحلقة</th>
                  <th className="py-3 px-3 font-semibold text-start">نوع الجلسة</th>
                  <th className="py-3 px-3 font-semibold text-start">طريقة الانعقاد</th>
                  <th className="py-3 px-3 font-semibold text-start rounded-e-xl">ملاحظات الجلسة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-subtle">
                {sessions.map((sess) => {
                  const isOnline = sess.type === 'ONLINE' || Boolean(sess.onlineClassId);
                  return (
                    <tr key={sess._id} className="hover:bg-canvas transition-colors duration-150">
                      <td className="py-3.5 px-3 text-ink-muted whitespace-nowrap">
                        {formatArabicDate(sess.date)}
                      </td>
                      <td className="py-3.5 px-3 font-bold text-ink">
                        {sess.groupId?.name || 'حلقة'}
                      </td>
                      <td className="py-3.5 px-3 text-ink-muted">
                        {SESSION_TYPE_LABELS[sess.type] || 'جلسة'}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge tone={isOnline ? 'blue' : 'slate'}>
                          {isOnline ? 'عن بُعد' : 'حضوري'}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 px-3 text-ink-muted">{sess.notes || '—'}</td>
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
