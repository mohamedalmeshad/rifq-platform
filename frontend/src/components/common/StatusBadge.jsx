const TONE_CLASSES = {
  emerald: 'bg-[#EAF7F2] text-[#0D7A5F] border-[#CBEAD9]',
  blue: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#DBEAFE]',
  amber: 'bg-[#FFF8EB] text-[#B45309] border-[#F5DEC0]',
  rose: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const StatusBadge = ({ children, tone = 'emerald', dot = false, className = '' }) => {
  const toneStyle = TONE_CLASSES[tone] || TONE_CLASSES.emerald;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${toneStyle} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />}
      {children}
    </span>
  );
};

export default StatusBadge;
