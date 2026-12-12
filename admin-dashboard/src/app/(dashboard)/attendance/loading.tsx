import { PageTableSkeleton } from '@/components/ui/skeleton';

export default function AttendanceLoading() {
  return <PageTableSkeleton rows={8} columns={8} showFilterBar />;
}
