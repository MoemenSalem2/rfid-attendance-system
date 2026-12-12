import { PageTableSkeleton } from '@/components/ui/skeleton';

export default function LeavesLoading() {
  return <PageTableSkeleton rows={6} columns={7} showFilterBar={false} />;
}

