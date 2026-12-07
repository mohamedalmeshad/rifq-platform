import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Users, GraduationCap, ShieldCheck } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { TRACK_TYPE_LABELS } from '../../utils/formatters';

export const ManagerDashboard = () => {
  const { branchMeta } = useAuth();
  const [loading, setLoading] = useState(true);
  const [groups, setGroups] = useState([]);
  const [students, setStudents] = useState([]);
  const [totals, setTotals] = useState({ groups: 0, students: 0, teachers: 0 });

  const loadManagerDashboard = useCallback(async () => {
    setLoading(true);
    const [groupsRes, studentsRes, teachersRes] = await Promise.allSettled([
      axiosClient.get('/groups?limit=10'),
      axiosClient.get('/students?limit=10'),
      axiosClient.get('/teachers?limit=10'),
    ]);

    const gData = groupsRes.status === 'fulfilled' ? groupsRes.value.data?.data || [] : [];
    const sData = studentsRes.status === 'fulfilled' ? studentsRes.value.data?.data || [] : [];
    const tTotal =
      teachersRes.status === 'fulfilled'
        ? teachersRes.value.data?.pagination?.totalItems ??
          (teachersRes.value.data?.data?.length || 0)
        : 0;

    setGroups(Array.isArray(gData) ? gData : []);
    setStudents(Array.isArray(sData) ? sData : []);
    setTotals({
      groups:
        groupsRes.status === 'fulfilled'
          ? groupsRes.value.data?.pagination?.totalItems ?? gData.length
          : 0,
      students:
        studentsRes.status === 'fulfilled'
          ? studentsRes.value.data?.pagination?.totalItems ?? sData.length
          : 0,
      teachers: tTotal,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    loadManagerDashboard();
  }, [loadManagerDashboard]);

  const minorCount = students.filter((s) => s.isIndependent === false).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          لوحة إدارة {branchMeta?.name || 'الفرع'}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          إشراف كامل على الحلقات القرآنية والمعلمين والطلاب المسجلين داخل نطاق الفرع
        </p>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="الحلقات النشطة بالفرع"
          value={totals.groups}
          subtitle="مسارات القرآن والتجويد والعلوم الشرعية"
          subtitleTone="emerald"
          icon={BookOpen}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="الطلاب المقيدون بالفرع"
          value={totals.students}
          subtitle={`${minorCount} طلاب قُصّر مرتبطين بأولياء أمور`}
          icon={Users}
          tone="blue"
        />
        <StatCard
          loading={loading}
          title="هيئة المعلمين بالفرع"
          value={totals.teachers}
          subtitle="معلمون ومُراجعون معتمدون"
          icon={GraduationCap}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="نطاق عزل الفرع"
          value="مُفعّل"
          subtitle={branchMeta?.name || 'حماية متعددة الفروع'}
          subtitleTone="emerald"
          icon={ShieldCheck}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Branch Groups */}
        <section className="lg:col-span-5 bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">حلقات الفرع</h2>
            <StatusBadge tone="emerald">{groups.length} حلقات</StatusBadge>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-16 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : groups.length === 0 ? (
            <EmptyState icon={BookOpen} title="لا توجد حلقات مسجلة في هذا الفرع" />
          ) : (
            <div className="space-y-3">
              {groups.map((g) => {
                const track = TRACK_TYPE_LABELS[g.trackType] || {
                  label: g.trackType,
                  tone: 'emerald',
                };
                return (
                  <div
                    key={g._id}
                    className="rounded-xl border border-[#E6ECEA] p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0F172A] truncate">{g.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        المعلم: {g.teacherId?.fullName || 'غير معيّن'} •{' '}
                        {g.studentIds?.length || 0} طلاب
                      </p>
                    </div>
                    <StatusBadge tone={track.tone}>{track.label}</StatusBadge>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Branch Students Directory */}
        <section className="lg:col-span-7 bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">سجل طلاب الفرع وحالة الولاية</h2>
            <StatusBadge tone="blue">{students.length} طالباً</StatusBadge>
          </div>

          {loading ? (
            <div className="h-40 rounded-xl bg-slate-100 animate-pulse" />
          ) : students.length === 0 ? (
            <EmptyState icon={Users} title="لا يوجد طلاب مسجلون في هذا الفرع بعد" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-[#E6ECEA] text-xs font-semibold text-slate-500 bg-[#F7F9F8]">
                    <th className="py-3 px-4 text-start rounded-s-xl">اسم الطالب</th>
                    <th className="py-3 px-4 text-start">الحلقة الأساسية</th>
                    <th className="py-3 px-4 text-start">تصنيف العمر / الولاية</th>
                    <th className="py-3 px-4 text-start rounded-e-xl">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((st) => (
                    <tr key={st._id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-bold text-[#0F172A]">{st.fullName}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-600">
                        {st.primaryGroupId?.name || 'غير مسكن'}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge tone={st.isIndependent ? 'blue' : 'amber'}>
                          {st.isIndependent
                            ? 'طالب مستقل (+18)'
                            : `بمتابعة ولي أمر (${st.parentIds?.length || 1})`}
                        </StatusBadge>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge tone={st.status === 'ACTIVE' ? 'emerald' : 'slate'} dot>
                          {st.status === 'ACTIVE' ? 'نشط' : 'غير نشط'}
                        </StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default ManagerDashboard;
