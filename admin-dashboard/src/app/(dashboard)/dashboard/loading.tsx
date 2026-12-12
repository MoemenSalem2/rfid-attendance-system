import { Skeleton, TableRowsSkeleton } from '@/components/ui/skeleton';

export default function DashboardLoading() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
      <div className="space-y-6 md:col-span-1">
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="p-4 space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-10" />
                </div>
                <Skeleton className="h-2.5 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-44" />
          </div>
          <div className="p-4 space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-12 rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-6 md:col-span-2">
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-56" />
          </div>
          <div className="p-4">
            <TableRowsSkeleton rows={5} columns={5} />
          </div>
        </div>
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-48" />
          </div>
          <div className="p-4">
            <TableRowsSkeleton rows={5} columns={4} />
          </div>
        </div>
      </div>
    </div>
  );
}
