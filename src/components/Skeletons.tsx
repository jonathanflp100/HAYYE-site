import React from 'react';

export const ProductGridSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-2 gap-3.5">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-[20px] bg-[#F6EFE3] overflow-hidden animate-pulse p-3 space-y-3"
      >
        <div className="aspect-[4/3] w-full rounded-[14px] bg-[#E8DEC9]" />
        <div className="h-3.5 w-3/4 rounded bg-[#E8DEC9]" />
        <div className="h-4 w-1/2 rounded bg-[#E8DEC9]" />
        <div className="h-9 w-full rounded-[12px] bg-[#E8DEC9]" />
      </div>
    ))}
  </div>
);

export const ListSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, idx) => (
      <div key={idx} className="h-24 rounded-[20px] bg-[#F6EFE3] animate-pulse p-4 space-y-2.5">
        <div className="h-4 w-2/5 rounded bg-[#E8DEC9]" />
        <div className="h-3 w-4/5 rounded bg-[#E8DEC9]" />
        <div className="h-3 w-1/3 rounded bg-[#E8DEC9]" />
      </div>
    ))}
  </div>
);
