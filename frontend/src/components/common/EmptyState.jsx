import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'لا توجد بيانات متاحة حالياً',
  description = 'ستظهر السجلات هنا فور توفرها.',
  action = null,
}) => (
  <div className="rounded-2xl border border-dashed border-hairline bg-canvas px-5 py-8 text-center flex flex-col items-center justify-center">
    <div className="w-10 h-10 rounded-xl bg-brand-soft text-brand flex items-center justify-center mb-3">
      <Icon className="w-5 h-5" strokeWidth={1.65} />
    </div>
    <p className="text-sm font-semibold text-ink">{title}</p>
    {description && (
      <p className="text-xs text-ink-muted mt-1 max-w-sm leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
