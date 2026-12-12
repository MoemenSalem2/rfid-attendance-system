import { Skeleton } from '@/components/ui/skeleton';

export default function AnalyticsLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-9 w-48 mb-2" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="col-span-2 rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="h-[300px] p-6 flex items-end gap-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton
                key={i}
                className="flex-1 rounded-t-md"
                style={{ height: `${35 + ((i * 17) % 55)}%` }}
              />
            ))}
          </div>
        </div>
        {Array.from({ length: 4 }).map((_, cardIdx) => (
          <div key={cardIdx} className="rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-44" />
            </div>
            <div className="h-[300px] p-6 flex flex-col justify-between">
              <div className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
              <div className="flex items-end gap-3 h-44">
                {Array.from({ length: 5 }).map((_, barIdx) => (
                  <Skeleton
                    key={barIdx}
                    className="flex-1 rounded-t-md"
                    style={{ height: `${30 + ((barIdx * 23) % 65)}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

