import { PageTableSkeleton } from '@/components/ui/skeleton';

export default function UsersLoading() {
  return <PageTableSkeleton rows={6} columns={6} showFilterBar={false} />;
}

