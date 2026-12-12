import { Skeleton } from '@/components/ui/skeleton';

export default function RfidSimulatorLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Skeleton className="h-9 w-48 mb-2" />
        <Skeleton className="h-4 w-80" />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-36" />
          </div>
          <div className="p-6 space-y-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
        <div className="rounded-lg border bg-card overflow-hidden">
          <div className="h-10 bg-muted/60 px-4 flex items-center">
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="p-6 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      </div>
    </div>
  );
}

