import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { isRequestCanceled } from '../../api/axiosClient';
import { adminApi } from '../../api/adminApi';
import { useAuth } from '../../context/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { FilterPills } from '../../components/ui/FilterPills';
import { ErrorState } from '../../components/ui/ErrorState';
import { useToast } from '../../components/ui/ToastProvider';
import { CreateStaffModal } from '../../components/admin/CreateStaffModal';
import { AdminUsersTable } from '../../components/admin/AdminUsersTable';
import { ParentFormModal, ParentLinkingModal } from '../../components/manager/ParentModals';
import {
  ParentsDirectoryTable,
  TempCredentialsModal,
} from '../../components/manager/PeopleDirectoryTables';
import { ROLE_ARABIC_LABELS, resolveArabicApiError } from '../../utils/formatters';

export const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const abortRef = useRef(null);

  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [parents, setParents] = useState([]);
  const [students, setStudents] = useState([]);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [parentModalOpen, setParentModalOpen] = useState(false);
  const [linkingParentId, setLinkingParentId] = useState(null);
  const [togglingUserId, setTogglingUserId] = useState('');
  const [tempCreds, setTempCreds] = useState(null);

  const currentUserId = String(currentUser?._id || currentUser?.id || '');

  const loadData = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    setLoading(true);
    setLoadError('');

    const results = await Promise.allSettled([
      adminApi.listUsers({ limit: 100 }, { signal }),
      adminApi.listBranches({ limit: 100 }, { signal }),
      adminApi.listParents({ limit: 100 }, { signal }),
      adminApi.listStudents({ limit: 100 }, { signal }),
    ]);

    if (signal.aborted) return;

    const nonCanceledFailures = results.filter(
      (r) => r.status === 'rejected' && !isRequestCanceled(r.reason)
    );
    if (results.every((r) => r.status === 'rejected') && nonCanceledFailures.length > 0) {
      setLoadError(
        resolveArabicApiError(nonCanceledFailures[0].reason, 'تعذّر تحميل بيانات المستخدمين.')
      );
      setLoading(false);
      return;
    }

    const [usersRes, branchesRes, parentsRes, studentsRes] = results;
    if (usersRes.status === 'fulfilled') setUsers(usersRes.value.items);
    if (branchesRes.status === 'fulfilled') setBranches(branchesRes.value.items);
    if (parentsRes.status === 'fulfilled') setParents(parentsRes.value.items);
    if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value.items);

    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
    return () => {
      abortRef.current?.abort();
    };
  }, [loadData]);

  const branchNameById = useMemo(
    () => new Map(branches.map((b) => [String(b._id), b.name])),
    [branches]
  );

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter !== 'ALL' && u.status !== statusFilter) return false;
      if (branchFilter !== 'ALL' && String(u.branchId || '') !== String(branchFilter)) return false;
      if (term && !String(u.email || '').toLowerCase().includes(term)) return false;
      return true;
    });
  }, [branchFilter, roleFilter, search, statusFilter, users]);

  const filteredParents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return parents.filter((p) => {
      const pBranch = String(p.userId?.branchId || '');
      if (branchFilter !== 'ALL' && pBranch !== String(branchFilter)) return false;
      if (term) {
        const matchName = String(p.fullName || '').toLowerCase().includes(term);
        const matchEmail = String(p.userId?.email || '').toLowerCase().includes(term);
        if (!matchName && !matchEmail) return false;
      }
      return true;
    });
  }, [branchFilter, parents, search]);

  const activeLinkingParent = useMemo(
    () => parents.find((p) => String(p._id) === String(linkingParentId)) || null,
    [linkingParentId, parents]
  );

  const handleToggleUserStatus = async (targetUser, unlockOnly = false) => {
    if (togglingUserId) return;
    const nextStatus = unlockOnly
      ? 'ACTIVE'
      : targetUser.status === 'ACTIVE'
      ? 'INACTIVE'
      : 'ACTIVE';

    setTogglingUserId(targetUser._id);
    try {
      await adminApi.updateUserStatus(targetUser._id, {
        status: nextStatus,
        unlockAccount: unlockOnly || nextStatus === 'ACTIVE',
      });
      toast.success(
        unlockOnly
          ? 'تم فك قفل الحساب وتفعيله بنجاح.'
          : nextStatus === 'ACTIVE'
          ? 'تم تفعيل الحساب بنجاح.'
          : 'تم إيقاف الحساب بنجاح.'
      );
      await loadData();
    } catch (err) {
      toast.error(resolveArabicApiError(err, 'تعذّر تحديث حالة الحساب.'));
    } finally {
      setTogglingUserId('');
    }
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
          kicker="الإدارة العامة / المستخدمون والأدوار"
          title="إدارة المستخدمين والأدوار"
          subtitle="إدارة حسابات مديري الفروع والمعلمين والطلاب وأولياء الأمور عبر الأكاديمية"
        />
        <ErrorState message={loadError} onRetry={loadData} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="الإدارة العامة / المستخدمون والأدوار"
        title="إدارة المستخدمين والأدوار"
        subtitle="إدارة حسابات مديري الفروع والمعلمين والطلاب وأولياء الأمور عبر الأكاديمية"
        actions={
          activeTab === 'users' ? (
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150"
            >
              <Plus className="w-4 h-4" strokeWidth={1.65} />
              <span>إضافة موظف جديد</span>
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

      <div className="bg-surface border border-hairline rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <FilterPills
            ariaLabel="أقسام إدارة المستخدمين"
            value={activeTab}
            onChange={setActiveTab}
            options={[
              { value: 'users', label: 'المستخدمون والموظفون', count: users.length },
              { value: 'parents', label: 'أولياء الأمور وربط الأبناء', count: parents.length },
            ]}
          />

          <div className="relative min-w-[240px]">
            <label htmlFor="admin-user-search" className="sr-only">
              بحث
            </label>
            <Search
              className="w-4 h-4 text-ink-muted absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              strokeWidth={1.65}
            />
            <input
              id="admin-user-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeTab === 'users'
                  ? 'ابحث بالبريد الإلكتروني...'
                  : 'ابحث باسم ولي الأمر أو البريد...'
              }
              className="w-full ps-9 pe-3 py-2 rounded-xl bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted/70 outline-none focus:border-brand"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-hairline-subtle">
          <select
            aria-label="تصفية حسب الفرع"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
          >
            <option value="ALL">جميع الفروع</option>
            {branches.map((b) => (
              <option key={b._id} value={b._id}>
                {b.name}
              </option>
            ))}
          </select>

          {activeTab === 'users' && (
            <>
              <select
                aria-label="تصفية حسب الدور"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
              >
                <option value="ALL">جميع الأدوار</option>
                {Object.entries(ROLE_ARABIC_LABELS).map(([roleKey, roleLabel]) => (
                  <option key={roleKey} value={roleKey}>
                    {roleLabel}
                  </option>
                ))}
              </select>

              <select
                aria-label="تصفية حسب الحالة"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-surface border border-hairline text-xs font-medium text-ink outline-none focus:border-brand"
              >
                <option value="ALL">جميع الحالات</option>
                <option value="ACTIVE">نشط</option>
                <option value="INACTIVE">متوقف</option>
              </select>
            </>
          )}
        </div>
      </div>

      {activeTab === 'users' ? (
        <AdminUsersTable
          users={filteredUsers}
          loading={loading}
          branchNameById={branchNameById}
          currentUserId={currentUserId}
          togglingUserId={togglingUserId}
          onToggleUserStatus={handleToggleUserStatus}
        />
      ) : (
        <ParentsDirectoryTable
          parents={filteredParents}
          loading={loading}
          branchNameById={branchNameById}
          onManageLinks={setLinkingParentId}
          actionLabel="إدارة الأبناء"
        />
      )}

      <CreateStaffModal
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        branches={branches}
        onCreated={async () => {
          toast.success('تم إنشاء حساب الموظف بنجاح.');
          await loadData();
        }}
      />

      <ParentFormModal
        open={parentModalOpen}
        onClose={() => setParentModalOpen(false)}
        branches={branches}
        students={students}
        allowBranchSelection
        onSubmitParent={async (payload) => {
          const created = await adminApi.createParent(payload);
          toast.success('تم إنشاء حساب ولي الأمر بنجاح.');
          if (created?.temporaryPassword) {
            setTempCreds({
              name: payload.fullName,
              email: payload.email,
              password: created.temporaryPassword,
            });
          }
          await loadData();
        }}
      />

      <ParentLinkingModal
        open={Boolean(activeLinkingParent)}
        onClose={() => setLinkingParentId(null)}
        parent={activeLinkingParent}
        allStudents={students}
        onLinkStudent={async (parentId, studentId) => {
          await adminApi.linkParentStudent(parentId, studentId);
          toast.success('تم ربط الطالب بولي الأمر بنجاح.');
          await loadData();
        }}
        onUnlinkStudent={async (parentId, studentId) => {
          await adminApi.unlinkParentStudent(parentId, studentId);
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

export default AdminUsersPage;
