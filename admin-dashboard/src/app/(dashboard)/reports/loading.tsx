import { Skeleton, TableRowsSkeleton } from '@/components/ui/skeleton';

export default function ReportsLoading() {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Skeleton className="h-9 w-56 mb-2" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="p-4 space-y-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
        <div className="md:col-span-2 rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-44" />
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-4">
              <Skeleton className="h-9 flex-1" />
              <Skeleton className="h-9 flex-1" />
              <Skeleton className="h-9 flex-1" />
            </div>
            <TableRowsSkeleton rows={6} columns={6} />
          </div>
        </div>
      </div>
    </div>
  );
}

