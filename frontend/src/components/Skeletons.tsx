export function MovieCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#17171B] animate-pulse">
      <div className="aspect-[2/3] w-full bg-[#101013]" />
      <div className="space-y-2.5 p-3.5">
        <div className="h-4 w-3/4 rounded bg-white/10" />
        <div className="h-3 w-1/2 rounded bg-white/5" />
      </div>
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-white/[0.09] bg-[#17171B]"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-80 rounded-xl border border-white/[0.09] bg-[#17171B]" />
        <div className="h-80 rounded-xl border border-white/[0.09] bg-[#17171B]" />
      </div>
    </div>
  );
}
