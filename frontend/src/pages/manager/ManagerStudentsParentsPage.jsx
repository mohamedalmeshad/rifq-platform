import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link2, Plus, Search, UserCheck, Users } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { managerApi } from '../../api/managerApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { KpiRowSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../components/ui/ToastProvider';
import { StatCard } from '../../components/common/StatCard';
import { StudentFormModal } from '../../components/manager/StudentFormModal';
import { ParentFormModal, ParentLinkingModal } from '../../components/manager/ParentModals';
import {
  ParentsDirectoryTable,
  StudentsDirectoryTable,
  TempCredentialsModal,
} from '../../components/manager/PeopleDirectoryTables';
import { resolveArabicApiError } from '../../utils/formatters';

export const ManagerStudentsParentsPage = () => {
  const toast = useToast();
  const abortRef = useRef(null);

  const [activeTab, setActiveTab] = useState('students');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [students, setStudents] = useState([]);
  const [parents, setParents] = useState([]);
  const [groups, setGroups] = useState([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [parentModalOpen, setParentModalOpen] = useState(false);
  const [linkingParentId, setLinkingParentId] = useState(null);
  const [tempCreds, setTempCreds] = useState(null);

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      managerApi.listStudents({ limit: 100 }, { signal }),
      managerApi.listParents({ limit: 100 }, { signal }),
      managerApi.listGroups({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(
          nonCanceledFailures[0].reason,
          'تعذّر تحميل بيانات الطلاب وأولياء الأمور.'
        )
      );
      setLoading(false);
      return;
    }

    const [studentsRes, parentsRes, groupsRes] = results;
    if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value.items);
    if (parentsRes.status === 'fulfilled') setParents(parentsRes.value.items);
    if (groupsRes.status === 'fulfilled') setGroups(groupsRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadData]);

  const filteredStudents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return students.filter((st) => {
      if (statusFilter !== 'ALL' && st.status !== statusFilter) return false;
      if (term) {
        const nameMatch = String(st.fullName || '').toLowerCase().includes(term);
        const parentMatch = (st.parentIds || []).some((p) =>
          String(p?.fullName || '').toLowerCase().includes(term)
        );
        if (!nameMatch && !parentMatch) return false;
      }
      return true;
    });
  }, [search, statusFilter, students]);

  const filteredParents = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return parents;
    return parents.filter((p) => {
      const nameMatch = String(p.fullName || '').toLowerCase().includes(term);
      const emailMatch = String(p.userId?.email || '').toLowerCase().includes(term);
      const phoneMatch = String(p.phone || '').toLowerCase().includes(term);
      return nameMatch || emailMatch || phoneMatch;
    });
  }, [parents, search]);

  const stats = useMemo(
    () => ({
      totalStudents: students.length,
      minors: students.filter((s) => s.isIndependent === false).length,
      independent: students.filter((s) => s.isIndependent === true).length,
      totalParents: parents.length,
    }),
    [parents.length, students]
  );

  const activeLinkingParent = useMemo(
    () => parents.find((p) => String(p._id) === String(linkingParentId)) || null,
    [linkingParentId, parents]
  );

  const handleSubmitStudent = async (payload, editing) => {
    if (editing) {
      await managerApi.updateStudent(editing._id, payload);
      toast.success('تم تحديث بيانات الطالب بنجاح.');
    } else {
      const created = await managerApi.createStudent(payload);
      toast.success('تم تسجيل الطالب الجديد بنجاح.');
      if (created?.temporaryPassword) {
        setTempCreds({
          name: payload.fullName,
          email: payload.email,
          password: created.temporaryPassword,
        });
      }
    }
    await loadData();
  };

  const handleSubmitParent = async (payload) => {
    const created = await managerApi.createParent(payload);
    toast.success('تم إنشاء حساب ولي الأمر بنجاح.');
    if (created?.temporaryPassword) {
      setTempCreds({
        name: payload.fullName,
        email: payload.email,
        password: created.temporaryPassword,
      });
    }
    await loadData();
  };

  const handleCopyPassword = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('تم نسخ كلمة المرور المؤقتة.');
    } catch {
      toast.info('يرجى نسخ كلمة المرور يدوياً.');
    }
  };

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader
          kicker="إدارة الفرع / الطلاب وأولياء الأمور"
          title="الطلاب وأولياء الأمور"
          subtitle="تسجيل طلاب الفرع وإدارة حسابات أولياء الأمور وربط الأبناء بالحلقات"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="إدارة الفرع / الطلاب وأولياء الأمور"
        title="الطلاب وأولياء الأمور"
        subtitle="تسجيل طلاب الفرع وإدارة حسابات أولياء الأمور وربط الأبناء بالحلقات"
        actions={
          activeTab === 'students' ? (
            <button
              type="button"
              onClick={() => {
                setEditingStudent(null);
                setStudentModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.65} />
              <span>تسجيل طالب جديد</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setParentModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.65} />
              <span>إضافة ولي أمر</span>
            </button>
          )
        }
      />

      {loading ? (
        <KpiRowSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard title="إجمالي طلاب الفرع" value={stats.totalStudents} icon={Users} tone="emerald" />
          <StatCard
            title="طلاب بمتابعة ولي أمر"
            value={stats.minors}
            subtitle="دون ١٨ عاماً"
            icon={UserCheck}
            tone="amber"
          />
          <StatCard
            title="طلاب مستقلون"
            value={stats.independent}
            subtitle="١٨ عاماً فأكثر"
            icon={Users}
            tone="slate"
          />
          <StatCard
            title="حسابات أولياء الأمور"
            value={stats.totalParents}
            subtitle="مرتبطون بطلاب الفرع"
            icon={Link2}
            tone="emerald"
          />
        </div>
      )}

      <div className="bg-surface border border-hairline rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <FilterPills
          ariaLabel="التبديل بين الطلاب وأولياء الأمور"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: 'students', label: 'الطلاب', count: students.length },
            { value: 'parents', label: 'أولياء الأمور', count: parents.length },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px]">
            <label htmlFor="mgr-people-search" className="sr-only">
              بحث
            </label>
            <Search
              className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              strokeWidth={1.65}
            />
            <input
              id="mgr-people-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'students'
                  ? 'ابحث باسم الطالب أو ولي الأمر...'
                  : 'ابحث باسم ولي الأمر أو البريد أو الهاتف...'
              }
              className="w-full ps-9 pe-3 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
            />
          </div>

          {activeTab === 'students' && (
            <select
              aria-label="تصفية حالة الطالب"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
            >
              <option value="ALL">كل الحالات</option>
              <option value="ACTIVE">نشط</option>
              <option value="INACTIVE">غير نشط</option>
            </select>
          )}
        </div>
      </div>

      {activeTab === 'students' ? (
        <StudentsDirectoryTable
          students={filteredStudents}
          loading={loading}
          onEditStudent={(st) => {
            setEditingStudent(st);
            setStudentModalOpen(true);
          }}
        />
      ) : (
        <ParentsDirectoryTable
          parents={filteredParents}
          loading={loading}
          onManageLinks={setLinkingParentId}
        />
      )}

      <StudentFormModal
        open={studentModalOpen}
        onClose={() => {
          setStudentModalOpen(false);
          setEditingStudent(null);
        }}
        editingStudent={editingStudent}
        groups={groups}
        parents={parents}
        onSubmitStudent={handleSubmitStudent}
      />

      <ParentFormModal
        open={parentModalOpen}
        onClose={() => setParentModalOpen(false)}
        students={students}
        onSubmitParent={handleSubmitParent}
      />

      <ParentLinkingModal
        open={Boolean(activeLinkingParent)}
        onClose={() => setLinkingParentId(null)}
        parent={activeLinkingParent}
        allStudents={students}
        onLinkStudent={async (parentId, studentId) => {
          await managerApi.linkParentStudent(parentId, studentId);
          toast.success('تم ربط الطالب بولي الأمر بنجاح.');
          await loadData();
        }}
        onUnlinkStudent={async (parentId, studentId) => {
          await managerApi.unlinkParentStudent(parentId, studentId);
          toast.success('تم فك الارتباط بنجاح.');
          await loadData();
        }}
      />

      <TempCredentialsModal
        credentials={tempCreds}
        onClose={() => setTempCreds(null)}
        onCopy={handleCopyPassword}
      />
    </div>
  );
};

export default ManagerStudentsParentsPage;
