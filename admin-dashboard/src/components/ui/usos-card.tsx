'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';

interface UsosCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  headerColor?: 'blue' | 'green' | 'gray';
}

export function UsosCard({ title, headerColor = 'blue', className, children, ...props }: UsosCardProps) {
  const headerBgClass =
    headerColor === 'blue'
      ? 'bg-university-blue'
      : headerColor === 'green'
      ? 'bg-emerald-700'
      : 'bg-slate-700';

  return (
    <div className={cn('bg-card text-card-foreground border rounded shadow-sm overflow-hidden flex flex-col transition-colors', className)} {...props}>
      <div className={cn(
        'px-4 py-3 font-semibold text-white tracking-wide',
        headerBgClass
      )}>
        {title}
      </div>
      <div className="p-0 flex-1 flex flex-col">
        {children}
      </div>
    </div>
  );
}

interface StatRowProps {
  label: string;
  value: string | number;
}

export function StatRow({ label, value }: StatRowProps) {
  return (
    <div className="flex justify-between items-center py-3 px-4 border-b last:border-0 hover:bg-muted/50 transition-colors">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <span className="font-bold text-lg">{value}</span>
    </div>
  );
}
