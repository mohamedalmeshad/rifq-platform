export const PageHeader = ({ kicker = null, title, subtitle = null, actions = null }) => (
  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
    <div className="min-w-0">
      {kicker && <p className="text-xs font-medium text-ink-muted mb-1">{kicker}</p>}
      <h1 className="text-xl sm:text-2xl font-bold text-ink leading-snug">{title}</h1>
      {subtitle && (
        <p className="text-xs sm:text-sm text-ink-muted mt-1 leading-relaxed">{subtitle}</p>
      )}
    </div>

    {actions && <div className="flex items-center flex-wrap gap-2 shrink-0">{actions}</div>}
  </div>
);

export default PageHeader;
