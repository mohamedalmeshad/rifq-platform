export const SkeletonBox = ({ className = 'h-4 w-full' }) => (
  <div className={`animate-pulse rounded-lg bg-surface-subtle ${className}`} />
);

export const KpiRowSkeleton = ({ count = 4 }) => {
  const gridCols =
    count === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div className={`grid ${gridCols} gap-4 rifq-skeleton-delayed`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-surface border border-hairline rounded-2xl p-5 flex items-start justify-between gap-3"
        >
          <div className="space-y-2.5 flex-1">
            <SkeletonBox className="h-3.5 w-28" />
            <SkeletonBox className="h-7 w-20" />
            <SkeletonBox className="h-3 w-32" />
          </div>
          <SkeletonBox className="w-10 h-10 rounded-xl shrink-0" />
        </div>
      ))}
    </div>
  );
};

export const CardListSkeleton = ({ rows = 3 }) => (
  <div className="space-y-3 rifq-skeleton-delayed">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-xl border border-hairline-subtle bg-canvas p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between gap-3">
          <SkeletonBox className="h-4 w-44" />
          <SkeletonBox className="h-5 w-20 rounded-full" />
        </div>
        <SkeletonBox className="h-3 w-3/4" />
      </div>
    ))}
  </div>
);

export const TableSkeleton = ({ rows = 4 }) => (
  <div className="space-y-2.5 rifq-skeleton-delayed">
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="flex items-center justify-between gap-4 py-3 px-2 border-b border-hairline-subtle last:border-b-0"
      >
        <SkeletonBox className="h-3.5 w-24" />
        <SkeletonBox className="h-4 w-36" />
        <SkeletonBox className="h-3.5 w-16" />
        <SkeletonBox className="h-6 w-20 rounded-full" />
      </div>
    ))}
  </div>
);

export const MasterDetailSkeleton = () => (
  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start rifq-skeleton-delayed">
    <div className="lg:col-span-7 bg-surface border border-hairline rounded-2xl p-5 space-y-3">
      <SkeletonBox className="h-5 w-32 mb-2" />
      <CardListSkeleton rows={5} />
    </div>
    <div className="lg:col-span-5 bg-surface border border-hairline rounded-2xl p-6 space-y-4">
      <SkeletonBox className="h-4 w-24" />
      <SkeletonBox className="h-6 w-52" />
      <SkeletonBox className="h-3.5 w-32" />
      <SkeletonBox className="h-20 w-full rounded-xl" />
      <SkeletonBox className="h-10 w-full rounded-xl" />
    </div>
  </div>
);
