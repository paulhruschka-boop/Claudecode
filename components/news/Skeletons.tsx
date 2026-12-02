export function Bone({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded-2xl ${className}`} />;
}

export function TodaySkeleton() {
  return (
    <div className="flex flex-col gap-10" aria-busy="true" aria-label="Nachrichten werden geladen">
      <div className="flex flex-col gap-3">
        <Bone className="h-3 w-40 rounded-full" />
        <Bone className="h-12 w-72 max-w-full" />
        <Bone className="h-4 w-56 rounded-full" />
      </div>
      <Bone className="h-[min(78vh,600px)] rounded-[32px] sm:h-[560px]" />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:auto-rows-[200px] md:grid-cols-4">
        <Bone className="col-span-2 row-span-2 min-h-[340px] rounded-[28px]" />
        <Bone className="min-h-[168px] rounded-[24px]" />
        <Bone className="min-h-[168px] rounded-[24px]" />
        <Bone className="col-span-2 min-h-[170px] rounded-[24px]" />
        <Bone className="row-span-2 min-h-[260px] rounded-[24px]" />
        <Bone className="min-h-[168px] rounded-[24px]" />
        <Bone className="min-h-[168px] rounded-[24px]" />
      </div>
    </div>
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="grid gap-2 md:grid-cols-2" aria-busy="true" aria-label="Wird geladen">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex gap-4 p-3">
          <div className="flex flex-1 flex-col gap-2">
            <Bone className="h-3 w-24 rounded-full" />
            <Bone className="h-4 w-full rounded-lg" />
            <Bone className="h-4 w-4/5 rounded-lg" />
            <Bone className="h-3 w-32 rounded-full" />
          </div>
          <Bone className="h-[84px] w-[84px] shrink-0 sm:h-24 sm:w-32" />
        </div>
      ))}
    </div>
  );
}
