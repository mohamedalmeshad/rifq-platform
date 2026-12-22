import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Circle, ClipboardCheck, Loader2, RefreshCw } from 'lucide-react';
import { teacherApi } from '../../api/teacherApi';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { ProgressBar } from '../ui/ProgressBar';
import { CardListSkeleton } from '../ui/Skeleton';
import { DraftPlanEditorCard, SurahPriorityAnalyticsCard } from './RevisionPlanCards';
import {
  getRpiPriorityMeta,
  getSurahArabicName,
  getSurahTotalAyahs,
} from '../../utils/quranSurahs';
import {
  REVISION_PLAN_STATUS_LABELS,
  formatArabicDate,
  resolveArabicApiError,
} from '../../utils/formatters';

const PLAN_STATUS_TONES = {
  DRAFT: 'warning',
  APPROVED: 'blue',
  ACTIVE: 'success',
  COMPLETED: 'neutral',
  CANCELLED: 'danger',
};

export const RevisionPlanWorkspace = ({
  student,
  plans = [],
  weaknessAnalytics = null,
  loading = false,
  onPlansChanged,
  onNotify,
}) => {
  const [maxItems, setMaxItems] = useState(5);
  const [busyAction, setBusyAction] = useState('');
  const [draftItems, setDraftItems] = useState([]);
  const [draftError, setDraftError] = useState('');

  const draftPlan = useMemo(() => plans.find((p) => p.status === 'DRAFT') || null, [plans]);
  const approvedPlan = useMemo(() => plans.find((p) => p.status === 'APPROVED') || null, [plans]);
  const activePlan = useMemo(() => plans.find((p) => p.status === 'ACTIVE') || null, [plans]);
  const archivedPlans = useMemo(
    () => plans.filter((p) => p.status === 'COMPLETED' || p.status === 'CANCELLED'),
    [plans]
  );

  useEffect(() => {
    if (draftPlan) {
      setDraftItems(
        (draftPlan.items || []).map((item) => ({
          surah: Number(item.surah),
          startAyah: Number(item.startAyah),
          endAyah: Number(item.endAyah),
          priorityIndex: Number(item.priorityIndex) || 0,
          isCompleted: Boolean(item.isCompleted),
        }))
      );
    } else {
      setDraftItems([]);
    }
    setDraftError('');
  }, [draftPlan]);

  const handleGenerateDraft = async () => {
    if (!student || busyAction) return;
    setBusyAction('generate');
    try {
      await teacherApi.generateRevisionPlan({
        studentId: student._id,
        maxItems: Number(maxItems) || 5,
      });
      onNotify?.('success', 'تم توليد مسودة خطة المراجعة بناءً على سجلات التسميع.');
      await onPlansChanged?.();
    } catch (err) {
      onNotify?.('error', resolveArabicApiError(err, 'تعذّر توليد مسودة خطة المراجعة.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleAddDraftItem = ({ surah, startAyah, endAyah }) => {
    const total = getSurahTotalAyahs(surah);
    if (
      !Number.isInteger(startAyah) ||
      !Number.isInteger(endAyah) ||
      startAyah < 1 ||
      endAyah < startAyah ||
      endAyah > total
    ) {
      setDraftError(`يرجى إدخال نطاق آيات صحيح بين 1 و ${total}.`);
      return;
    }
    setDraftError('');
    setDraftItems((prev) => [
      ...prev,
      { surah, startAyah, endAyah, priorityIndex: 20, isCompleted: false },
    ]);
  };

  const handleSaveDraft = async () => {
    if (!draftPlan || busyAction) return;
    if (draftItems.length === 0) {
      setDraftError('يجب أن تحتوي الخطة على مقطع واحد على الأقل قبل الحفظ.');
      return;
    }
    setBusyAction('save-draft');
    setDraftError('');
    try {
      await teacherApi.updateDraftRevisionPlan(draftPlan._id, draftItems);
      onNotify?.('success', 'تم حفظ تعديلات مسودة خطة المراجعة.');
      await onPlansChanged?.();
    } catch (err) {
      setDraftError(resolveArabicApiError(err, 'تعذّر حفظ تعديلات المسودة.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleActivateDraft = async () => {
    if (!draftPlan || busyAction) return;
    if (draftItems.length === 0) {
      setDraftError('أضف مقطعاً واحداً على الأقل قبل اعتماد وتفعيل الخطة.');
      return;
    }
    setBusyAction('activate-draft');
    setDraftError('');
    try {
      await teacherApi.updateDraftRevisionPlan(draftPlan._id, draftItems);
      await teacherApi.approveAndActivateRevisionPlan(draftPlan._id);
      onNotify?.('success', 'تم اعتماد وتفعيل خطة المراجعة للطالب وإشعاره بها.');
      await onPlansChanged?.();
    } catch (err) {
      onNotify?.('error', resolveArabicApiError(err, 'تعذّر اعتماد وتفعيل الخطة.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleStatusTransition = async (planId, targetStatus, successMsg) => {
    if (busyAction) return;
    setBusyAction(`${planId}:${targetStatus}`);
    try {
      await teacherApi.transitionRevisionPlanStatus(planId, targetStatus);
      onNotify?.('success', successMsg);
      await onPlansChanged?.();
    } catch (err) {
      onNotify?.('error', resolveArabicApiError(err, 'تعذّر تحديث حالة خطة المراجعة.'));
    } finally {
      setBusyAction('');
    }
  };

  const handleToggleActiveItem = async (planId, itemId) => {
    if (busyAction) return;
    setBusyAction(`toggle:${itemId}`);
    try {
      const updated = await teacherApi.toggleRevisionPlanItem(planId, itemId);
      onNotify?.(
        'success',
        updated?.status === 'COMPLETED'
          ? 'اكتملت جميع مقاطع الخطة وتم إغلاقها بنجاح.'
          : 'تم تحديث حالة إنجاز المقطع.'
      );
      await onPlansChanged?.();
    } catch (err) {
      onNotify?.('error', resolveArabicApiError(err, 'تعذّر تحديث حالة المقطع.'));
    } finally {
      setBusyAction('');
    }
  };

  if (!student) {
    return (
      <section className="bg-surface border border-hairline rounded-2xl p-6">
        <EmptyState
          icon={ClipboardCheck}
          title="اختر طالباً لإدارة خطط المراجعة"
          description="حدد طالباً من القائمة لتوليد مسودة خطة مراجعة مبنية على أدائه أو متابعة خطته النشطة."
        />
      </section>
    );
  }

  if (loading) {
    return <CardListSkeleton rows={4} />;
  }

  const activeItems = activePlan?.items || [];
  const activeCompleted = activeItems.filter((i) => i.isCompleted).length;
  const activePercent =
    activeItems.length > 0 ? Math.round((activeCompleted / activeItems.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink">خطط مراجعة {student.fullName}</h2>
          <p className="text-xs text-ink-muted mt-0.5">
            تُرتّب المقاطع تلقائياً وفق آخر تاريخ مراجعة ودرجات الحفظ والتجويد وعدد الأخطاء
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor="plan-max-items" className="text-xs font-medium text-ink-muted">
              عدد المقاطع
            </label>
            <select
              id="plan-max-items"
              value={maxItems}
              onChange={(e) => setMaxItems(Number(e.target.value))}
              className="px-2.5 py-2 rounded-xl bg-surface border border-hairline text-xs font-semibold text-ink outline-none focus:border-brand"
            >
              {[3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={handleGenerateDraft}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-ivory text-xs font-semibold transition-colors duration-150 disabled:opacity-60"
          >
            {busyAction === 'generate' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.65} />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.65} />
            )}
            <span>توليد مسودة خطة</span>
          </button>
        </div>
      </section>

      {draftPlan && (
        <DraftPlanEditorCard
          draftPlan={draftPlan}
          draftItems={draftItems}
          draftError={draftError}
          busyAction={busyAction}
          onAddItem={handleAddDraftItem}
          onRemoveItem={(idx) => setDraftItems((prev) => prev.filter((_, i) => i !== idx))}
          onSaveDraft={handleSaveDraft}
          onActivateDraft={handleActivateDraft}
          onCancelDraft={(planId) =>
            handleStatusTransition(planId, 'CANCELLED', 'تم إلغاء المسودة.')
          }
        />
      )}

      {approvedPlan && (
        <section className="bg-surface border border-hairline rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">خطة معتمدة بانتظار التفعيل</h3>
              <StatusBadge tone="blue">{REVISION_PLAN_STATUS_LABELS.APPROVED}</StatusBadge>
            </div>
            <p className="text-xs text-ink-muted">
              تتضمن{' '}
              <span dir="ltr" className="inline-block tabular-nums font-semibold text-ink">
                {approvedPlan.items?.length || 0}
              </span>{' '}
              مقاطع مراجعة
            </p>
          </div>
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() =>
              handleStatusTransition(approvedPlan._id, 'ACTIVE', 'تم تفعيل خطة المراجعة للطالب.')
            }
            className="px-4 py-2 rounded-xl border border-brand-border bg-brand-soft hover:bg-brand hover:text-ivory text-brand text-xs font-semibold transition-colors duration-150 disabled:opacity-50"
          >
            تفعيل الخطة الآن
          </button>
        </section>
      )}

      <section className="bg-surface border border-hairline rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-bold text-ink">خطة المراجعة النشطة حالياً</h3>
            {activePlan && (
              <StatusBadge tone="success">
                {REVISION_PLAN_STATUS_LABELS.ACTIVE} —{' '}
                <span dir="ltr" className="inline-block tabular-nums">
                  {activePercent}%
                </span>
              </StatusBadge>
            )}
          </div>

          {activePlan && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  handleStatusTransition(activePlan._id, 'COMPLETED', 'تم إغلاق الخطة كمكتملة.')
                }
                className="px-3 py-1.5 rounded-lg border border-hairline bg-surface hover:bg-canvas text-xs font-semibold text-ink transition-colors duration-150 disabled:opacity-50"
              >
                إنهاء كمكتملة
              </button>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() =>
                  handleStatusTransition(activePlan._id, 'CANCELLED', 'تم إلغاء الخطة النشطة.')
                }
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-status-danger hover:bg-status-danger-bg transition-colors duration-150 disabled:opacity-50"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>

        {!activePlan ? (
          <EmptyState
            icon={ClipboardCheck}
            title="لا توجد خطة مراجعة نشطة لهذا الطالب"
            description="ولّد مسودة خطة مراجعة جديدة ثم اعتمدها وفعّلها لتظهر للطالب مباشرة."
          />
        ) : (
          <div className="space-y-4">
            <ProgressBar value={activeCompleted} max={activeItems.length || 1} />
            <div className="space-y-2">
              {activeItems.map((item) => {
                const priorityMeta = getRpiPriorityMeta(item.priorityIndex);
                const togglingThis = busyAction === `toggle:${item._id}`;
                return (
                  <button
                    key={item._id}
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => handleToggleActiveItem(activePlan._id, item._id)}
                    className={`w-full text-start rounded-xl border px-4 py-3 flex items-center justify-between gap-3 transition-colors duration-150 ${
                      item.isCompleted
                        ? 'bg-status-success-bg/50 border-status-success-border'
                        : 'bg-canvas border-hairline-subtle hover:border-brand-border'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {togglingThis ? (
                        <Loader2 className="w-4 h-4 animate-spin text-brand shrink-0" strokeWidth={1.65} />
                      ) : item.isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-status-success shrink-0" strokeWidth={1.65} />
                      ) : (
                        <Circle className="w-4 h-4 text-ink-muted shrink-0" strokeWidth={1.65} />
                      )}
                      <div className="min-w-0">
                        <p
                          className={`font-quran text-base font-bold leading-snug ${
                            item.isCompleted ? 'line-through text-ink-muted' : 'text-ink'
                          }`}
                        >
                          {getSurahArabicName(item.surah)}
                        </p>
                        <p className="text-xs text-ink-muted">
                          الآيات{' '}
                          <span dir="ltr" className="inline-block tabular-nums">
                            {item.startAyah} – {item.endAyah}
                          </span>
                        </p>
                      </div>
                    </div>

                    <StatusBadge tone={item.isCompleted ? 'success' : priorityMeta.tone}>
                      {item.isCompleted ? 'مكتمل' : priorityMeta.label}
                    </StatusBadge>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <SurahPriorityAnalyticsCard surahs={weaknessAnalytics?.surahs || []} />

      {archivedPlans.length > 0 && (
        <section className="bg-surface border border-hairline rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-ink">الخطط السابقة</h3>
          <div className="divide-y divide-hairline-subtle">
            {archivedPlans.slice(0, 5).map((plan) => (
              <div
                key={plan._id}
                className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-ink-muted">
                  {formatArabicDate(plan.createdAt)} —{' '}
                  <span dir="ltr" className="inline-block tabular-nums font-medium text-ink">
                    {plan.items?.length || 0}
                  </span>{' '}
                  مقاطع
                </span>
                <StatusBadge tone={PLAN_STATUS_TONES[plan.status] || 'neutral'}>
                  {REVISION_PLAN_STATUS_LABELS[plan.status] || plan.status}
                </StatusBadge>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default RevisionPlanWorkspace;
