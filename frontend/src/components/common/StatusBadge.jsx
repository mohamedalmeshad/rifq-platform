const TONE_CLASSES = {
  emerald: 'bg-status-success-bg text-status-success border-status-success-border',
  success: 'bg-status-success-bg text-status-success border-status-success-border',
  blue: 'bg-brand-soft text-brand border-brand-border',
  amber: 'bg-status-warning-bg text-status-warning border-status-warning-border',
  warning: 'bg-status-warning-bg text-status-warning border-status-warning-border',
  rose: 'bg-status-danger-bg text-status-danger border-status-danger-border',
  danger: 'bg-status-danger-bg text-status-danger border-status-danger-border',
  slate: 'bg-status-neutral-bg text-status-neutral border-status-neutral-border',
  neutral: 'bg-status-neutral-bg text-status-neutral border-status-neutral-border',
};

export const StatusBadge = ({ children, tone = 'emerald', dot = false, className = '' }) => {
  const toneStyle = TONE_CLASSES[tone] || TONE_CLASSES.emerald;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${toneStyle} ${className}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current opacity-85" />}
      {children}
    </span>
  );
};

export default StatusBadge;
