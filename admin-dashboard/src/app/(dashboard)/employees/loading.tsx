import { PageTableSkeleton } from '@/components/ui/skeleton';

export default function EmployeesLoading() {
  return <PageTableSkeleton rows={8} columns={7} showFilterBar />;
}
