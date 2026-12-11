"use client";

export function CategoryTabsSkeleton() {
  return (
    <div
      className="w-full sticky top-0 z-30 bg-[#0B0B0D]/85 backdrop-blur-xl border-b border-white/10 py-3.5 px-4"
      aria-hidden="true"
    >
      <div className="max-w-4xl mx-auto flex items-center gap-2.5 overflow-hidden animate-pulse">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-9 bg-[#141418] border border-white/10 rounded-full shrink-0"
            style={{ width: `${86 + (index % 3) * 26}px` }}
          />
        ))}
      </div>
    </div>
  );
}
