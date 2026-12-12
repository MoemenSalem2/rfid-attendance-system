import { PageTableSkeleton } from '@/components/ui/skeleton';

export default function AuditLoading() {
  return <PageTableSkeleton rows={8} columns={5} showFilterBar={false} />;
}
