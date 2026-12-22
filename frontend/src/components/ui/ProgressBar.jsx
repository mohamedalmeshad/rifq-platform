const BAR_TONES = {
  emerald: 'bg-brand',
  amber: 'bg-status-warning',
  rose: 'bg-status-danger',
  slate: 'bg-ink-muted',
};

export const ProgressBar = ({
  value = 0,
  max = 100,
  tone = 'emerald',
  size = 'md',
  className = '',
}) => {
  const safeMax = Number(max) > 0 ? Number(max) : 100;
  const safeVal = Math.max(0, Number(value) || 0);
  const percent = Math.min(100, Math.max(0, (safeVal / safeMax) * 100));
  const barTone = BAR_TONES[tone] || BAR_TONES.emerald;
  const heightClass = size === 'sm' ? 'h-1.5' : 'h-2';

  return (
    <div
      className={`w-full ${heightClass} bg-hairline-subtle rounded-full overflow-hidden ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(percent)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full ${barTone} rounded-full transition-all duration-150`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
};

export default ProgressBar;
