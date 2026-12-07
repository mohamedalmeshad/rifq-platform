import { Inbox } from 'lucide-react';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'لا توجد بيانات متاحة حالياً',
  description = 'سيتم إظهار السجلات هنا فور إضافتها.',
  action = null,
}) => (
  <div className="rounded-2xl border border-dashed border-[#D5E0DD] bg-[#F7F9F8]/70 px-5 py-8 text-center flex flex-col items-center justify-center">
    <div className="w-11 h-11 rounded-2xl bg-[#EAF7F2] text-[#0D7A5F] flex items-center justify-center mb-3">
      <Icon className="w-5 h-5" />
    </div>
    <p className="text-sm font-semibold text-[#0F172A]">{title}</p>
    {description && (
      <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed">{description}</p>
    )}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export default EmptyState;
