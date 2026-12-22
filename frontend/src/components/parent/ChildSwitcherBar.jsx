export const ChildSwitcherBar = ({
  childrenList = [],
  selectedChildId = 'ALL',
  onSelectChild,
  loading = false,
}) => {
  if (loading || childrenList.length === 0) return null;

  return (
    <div
      className="flex items-center flex-wrap gap-2"
      role="tablist"
      aria-label="اختيار الابن للمتابعة"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedChildId === 'ALL'}
        onClick={() => onSelectChild?.('ALL')}
        className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-colors duration-150 ${
          selectedChildId === 'ALL'
            ? 'bg-brand text-ivory border-brand'
            : 'bg-surface text-ink-muted border-hairline hover:bg-canvas hover:text-ink'
        }`}
      >
        كل الأبناء
      </button>

      {childrenList.map((child) => {
        const isActive = String(selectedChildId) === String(child.studentId);
        return (
          <button
            key={child.studentId}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectChild?.(String(child.studentId))}
            className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-colors duration-150 ${
              isActive
                ? 'bg-brand text-ivory border-brand'
                : 'bg-surface text-ink-muted border-hairline hover:bg-canvas hover:text-ink'
            }`}
          >
            {child.fullName}
          </button>
        );
      })}
    </div>
  );
};

export default ChildSwitcherBar;
