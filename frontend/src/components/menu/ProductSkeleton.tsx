"use client";

export function ProductSkeleton() {
  return (
    <div
      className="w-full overflow-hidden bg-[#141418] border border-white/10 rounded-2xl p-3.5 sm:p-4 flex items-stretch justify-between gap-3.5 animate-pulse"
      aria-hidden="true"
    >
      <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 space-y-2.5">
        <div className="space-y-2">
          <div className="h-4 bg-white/10 rounded-md w-3/5" />
          <div className="h-3 bg-white/[0.06] rounded-md w-11/12" />
          <div className="h-3 bg-white/[0.06] rounded-md w-2/3" />
        </div>
        <div className="h-5 bg-amber-500/20 rounded-md w-20" />
      </div>

      <div className="w-24 h-24 sm:w-28 sm:h-28 bg-white/[0.06] rounded-xl shrink-0" />
    </div>
  );
}

export function MenuSkeletonList() {
  return (
    <div
      className="max-w-4xl mx-auto px-4 py-6 space-y-5"
      aria-label="Carregando cardápio"
      role="status"
    >
      <div className="flex items-center gap-3 animate-pulse">
        <div className="h-7 bg-white/10 rounded-md w-40" />
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
        {Array.from({ length: 6 }).map((_, index) => (
          <ProductSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
