import { useCallback, useEffect, useState } from 'react';
import { Building2, Users, GraduationCap, ShieldAlert } from 'lucide-react';
import axiosClient from '../../api/axiosClient';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';
import { ROLE_ARABIC_LABELS, formatArabicDateTime } from '../../utils/formatters';

export const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState([]);
  const [audits, setAudits] = useState([]);
  const [totals, setTotals] = useState({
    branches: 0,
    users: 0,
    students: 0,
    audits: 0,
  });

  const loadAdminDashboard = useCallback(async () => {
    setLoading(true);
    const [branchesRes, usersRes, studentsRes, auditsRes] = await Promise.allSettled([
      axiosClient.get('/branches?limit=20'),
      axiosClient.get('/users?limit=1'),
      axiosClient.get('/students?limit=1'),
      axiosClient.get('/audits?limit=8'),
    ]);

    const bList = branchesRes.status === 'fulfilled' ? branchesRes.value.data?.data || [] : [];
    const aList = auditsRes.status === 'fulfilled' ? auditsRes.value.data?.data || [] : [];

    setBranches(Array.isArray(bList) ? bList : []);
    setAudits(Array.isArray(aList) ? aList : []);
    setTotals({
      branches:
        branchesRes.status === 'fulfilled'
          ? branchesRes.value.data?.pagination?.totalItems ?? bList.length
          : 0,
      users:
        usersRes.status === 'fulfilled'
          ? usersRes.value.data?.pagination?.totalItems ?? 0
          : 0,
      students:
        studentsRes.status === 'fulfilled'
          ? studentsRes.value.data?.pagination?.totalItems ?? 0
          : 0,
      audits:
        auditsRes.status === 'fulfilled'
          ? auditsRes.value.data?.pagination?.totalItems ?? aList.length
          : 0,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAdminDashboard();
  }, [loadAdminDashboard]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F172A]">
          الحوكمة المركزية للأكاديمية
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          نظرة شاملة عبر كافة الفروع والمستخدمين وسجلات التدقيق الأمني للنظام
        </p>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          loading={loading}
          title="إجمالي فروع الأكاديمية"
          value={totals.branches}
          subtitle="فروع مستقلة النطاق والبيانات"
          subtitleTone="emerald"
          icon={Building2}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="إجمالي الحسابات المسجلة"
          value={totals.users}
          subtitle="مديرون، معلمون، طلاب، وأولياء أمور"
          icon={Users}
          tone="blue"
        />
        <StatCard
          loading={loading}
          title="الطلاب على مستوى الأكاديمية"
          value={totals.students}
          subtitle="عبر جميع الفروع النشطة"
          icon={GraduationCap}
          tone="emerald"
        />
        <StatCard
          loading={loading}
          title="سجلات التدقيق الأمني"
          value={totals.audits}
          subtitle="توثيق فوري للعمليات الحساسة"
          icon={ShieldAlert}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Branches Table */}
        <section className="lg:col-span-6 bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">دليل الفروع المعتمدة</h2>
            <StatusBadge tone="emerald">{branches.length} فروع</StatusBadge>
          </div>

          {loading ? (
            <div className="space-y-3">
              <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-20 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : branches.length === 0 ? (
            <EmptyState icon={Building2} title="لا توجد فروع مضافة بعد" />
          ) : (
            <div className="space-y-3">
              {branches.map((branch) => (
                <div
                  key={branch._id}
                  className="rounded-xl border border-[#E6ECEA] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-bold text-[#0F172A]">{branch.name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {branch.address || 'بدون عنوان مسجل'}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      مدير الفرع:{' '}
                      <span dir="ltr" className="inline-block font-medium text-slate-700">
                        {branch.managerUserId?.email || 'غير معيّن'}
                      </span>
                    </p>
                  </div>
                  <StatusBadge tone={branch.status === 'ACTIVE' ? 'emerald' : 'slate'} dot>
                    {branch.status === 'ACTIVE' ? 'نشط' : 'متوقف'}
                  </StatusBadge>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* System Audits Timeline */}
        <section className="lg:col-span-6 bg-white border border-[#E6ECEA] rounded-2xl p-5 sm:p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F172A]">أحدث سجلات التدقيق (Audits)</h2>
            <StatusBadge tone="amber">رقابة الحوكمة</StatusBadge>
          </div>

          {loading ? (
            <div className="h-44 rounded-xl bg-slate-100 animate-pulse" />
          ) : audits.length === 0 ? (
            <EmptyState icon={ShieldAlert} title="لا توجد سجلات تدقيق مسجلة" />
          ) : (
            <div className="divide-y divide-slate-100">
              {audits.map((audit) => (
                <div key={audit._id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p dir="ltr" className="text-xs font-bold text-[#0F172A] truncate text-start">
                      {audit.action}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      بواسطة:{' '}
                      <span dir="ltr" className="inline-block">
                        {audit.performedBy?.email || 'النظام'}
                      </span>{' '}
                      {audit.performedBy?.role
                        ? `(${ROLE_ARABIC_LABELS[audit.performedBy.role] || audit.performedBy.role})`
                        : ''}
                    </p>
                  </div>
                  <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                    {formatArabicDateTime(audit.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
