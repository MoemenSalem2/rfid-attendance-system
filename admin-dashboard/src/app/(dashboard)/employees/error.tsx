'use client';

import ErrorBoundary from '../dashboard/error';

export default function EmployeesError({ error, reset }: { error: Error & { digest?: string }, reset: () => void }) {
  return <ErrorBoundary error={error} reset={reset} />;
}
