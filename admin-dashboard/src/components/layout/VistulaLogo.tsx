import React from 'react';
import { cn } from '@/lib/utils';

export function VistulaLogo({
  className,
  size = 64,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <div
      style={{ width: size, height: size }}
      className={cn(
        'relative shrink-0 rounded-xl bg-white p-1.5 shadow-md flex items-center justify-center overflow-hidden',
        className
      )}
    >
      <img
        src="/vistula-logo.png"
        alt="Vistula University Logo"
        className="w-full h-full object-contain select-none"
        draggable={false}
      />
    </div>
  );
}
