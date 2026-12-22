import { Copy, Link2, Pencil, UserCheck, Users } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { TableSkeleton } from '../ui/Skeleton';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { calculateAgeYears } from '../../utils/formatters';

export const StudentsDirectoryTable = ({ students, loading, onEditStudent }) => (
  <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
    {loading ? (
      <div className="p-5">
        <TableSkeleton rows={5} />
      </div>
    ) : students.length === 0 ? (
      <div className="p-6">
        <EmptyState
          icon={Users}
          title="لا يوجد طلاب مطابقون"
          description="سجّل أول طالب في الفرع أو غيّر عبارة البحث."
        />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
              <th className="py-3.5 px-4 text-start">الطالب</th>
              <th className="py-3.5 px-4 text-start">العمر والتصنيف</th>
              <th className="py-3.5 px-4 text-start">ولي الأمر المرتبط</th>
              <th className="py-3.5 px-4 text-start">الحلقة الأساسية</th>
              <th className="py-3.5 px-4 text-start">الحالة</th>
              <th className="py-3.5 px-4 text-start">تعديل</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-subtle text-xs">
            {students.map((st) => {
              const age = calculateAgeYears(st.dateOfBirth);
              const parentNames = (st.parentIds || []).map((p) => p?.fullName).filter(Boolean);

              return (
                <tr
                  key={st._id}
                  className="hover:bg-canvas transition-colors duration-150 align-middle"
                >
                  <td className="py-3.5 px-4 font-bold text-ink text-sm">{st.fullName}</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center flex-wrap gap-2">
                      {age != null && (
                        <span className="text-ink-muted">
                          <span dir="ltr" className="inline-block tabular-nums font-medium text-ink">
                            {age}
                          </span>{' '}
                          سنة
                        </span>
                      )}
                      <StatusBadge tone={st.isIndependent ? 'neutral' : 'warning'}>
                        {st.isIndependent ? 'مستقل (+١٨)' : 'دون ١٨ عاماً'}
                      </StatusBadge>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-ink-muted">
                    {parentNames.length > 0 ? parentNames.join('، ') : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-ink">
                    {st.primaryGroupId?.name || 'غير مسكّن'}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge tone={st.status === 'ACTIVE' ? 'success' : 'neutral'} dot>
                      {st.status === 'ACTIVE' ? 'نشط' : 'غير نشط'}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => onEditStudent(st)}
                      aria-label={`تعديل ملف ${st.fullName}`}
                      className="p-1.5 rounded-lg border border-hairline bg-surface hover:bg-canvas text-ink-muted hover:text-ink transition-colors duration-150"
                    >
                      <Pencil className="w-3.5 h-3.5" strokeWidth={1.65} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export const ParentsDirectoryTable = ({
  parents,
  loading,
  branchNameById = null,
  onManageLinks,
  actionLabel = 'ربط / إدارة الأبناء',
}) => (
  <section className="bg-surface border border-hairline rounded-2xl overflow-hidden">
    {loading ? (
      <div className="p-5">
        <TableSkeleton rows={4} />
      </div>
    ) : parents.length === 0 ? (
      <div className="p-6">
        <EmptyState
          icon={UserCheck}
          title="لا توجد حسابات أولياء أمور مطابقة"
          description="أنشئ حساب ولي أمر ثم اربطه بملفات أبنائه المسجلين."
        />
      </div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-hairline bg-canvas text-xs font-semibold text-ink-muted">
              <th className="py-3.5 px-4 text-start">ولي الأمر</th>
              {branchNameById && <th className="py-3.5 px-4 text-start">الفرع</th>}
              <th className="py-3.5 px-4 text-start">رقم الهاتف</th>
              <th className="py-3.5 px-4 text-start">الأبناء المرتبطون</th>
              <th className="py-3.5 px-4 text-start">إدارة الارتباط</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-subtle text-xs">
            {parents.map((parent) => {
              const linkedNames = (parent.studentIds || []).map((s) => s?.fullName).filter(Boolean);

              return (
                <tr
                  key={parent._id}
                  className="hover:bg-canvas transition-colors duration-150 align-middle"
                >
                  <td className="py-3.5 px-4">
                    <p className="text-sm font-bold text-ink">{parent.fullName}</p>
                    <p dir="ltr" className="text-[11px] text-ink-muted mt-0.5 text-start">
                      {parent.userId?.email || '—'}
                    </p>
                  </td>
                  {branchNameById && (
                    <td className="py-3.5 px-4 text-ink-muted">
                      {parent.userId?.branchId
                        ? branchNameById.get(String(parent.userId.branchId)) || '—'
                        : '—'}
                    </td>
                  )}
                  <td className="py-3.5 px-4 text-ink-muted">
                    <span dir="ltr" className="inline-block tabular-nums">
                      {parent.phone || '—'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-ink">
                    {linkedNames.length > 0 ? linkedNames.join('، ') : 'لا يوجد أبناء مرتبطون'}
                  </td>
                  <td className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => onManageLinks(parent._id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-brand-soft hover:border-brand-border text-xs font-semibold text-ink hover:text-brand transition-colors duration-150"
                    >
                      <Link2 className="w-3.5 h-3.5" strokeWidth={1.65} />
                      <span>{actionLabel}</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </section>
);

export const TempCredentialsModal = ({ credentials, onClose, onCopy }) => (
  <Modal
    open={Boolean(credentials)}
    onClose={onClose}
    title="بيانات الدخول المؤقتة"
    subtitle="احتفظ بكلمة المرور المؤقتة لتسليمها للمستخدم — لن تُعرض مرة أخرى"
    size="sm"
  >
    {credentials && (
      <div className="space-y-4">
        <div className="rounded-xl border border-hairline bg-canvas p-4 space-y-2 text-xs">
          <p className="font-bold text-ink">{credentials.name}</p>
          <p className="text-ink-muted">
            البريد:{' '}
            <span dir="ltr" className="inline-block font-semibold text-ink">
              {credentials.email}
            </span>
          </p>
          <p className="text-ink-muted">
            كلمة المرور المؤقتة:{' '}
            <span dir="ltr" className="inline-block font-bold text-brand tabular-nums">
              {credentials.password}
            </span>
          </p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onCopy(credentials.password)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink"
          >
            <Copy className="w-3.5 h-3.5" strokeWidth={1.65} />
            <span>نسخ كلمة المرور</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold"
          >
            تم
          </button>
        </div>
      </div>
    )}
  </Modal>
);
