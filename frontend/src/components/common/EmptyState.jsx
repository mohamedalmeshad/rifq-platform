import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'لا توجد بيانات متاحة حالياً',
  description = 'ستظهر السجلات هنا فور توفرها.',
  action = null,
}) => (
  <div className="rounded-2xl border border-dashed border-[#D5E0DD] bg-[#F8FAF9] px-5 py-8 text-center flex flex-col items-center justify-center">
    <div className="w-10 h-10 rounded-xl bg-[#EAF7F2] text-[#0D7A5F] flex items-center justify-center mb-3">
      <Icon className="w-5 h-5" strokeWidth={1.65} />
    </div>
    <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
    {description && (
      <p className="text-xs text-[#64748B] mt-1 max-w-sm leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
