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
        className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-colors ${
          selectedChildId === 'ALL'
            ? 'bg-[#0D7A5F] text-white border-[#0D7A5F]'
            : 'bg-white text-[#475569] border-[#E3EAE6] hover:bg-[#F8FAF9]'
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
            className={`px-4 py-2 rounded-2xl text-xs font-bold border transition-colors ${
              isActive
                ? 'bg-[#0D7A5F] text-white border-[#0D7A5F]'
                : 'bg-white text-[#475569] border-[#E3EAE6] hover:bg-[#F8FAF9]'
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
