'use client';

import React, { createContext, useContext } from "react"
import { cn } from "@/lib/utils"

interface NavTransitionContextValue {
  activePath: string
  isTransitioning: boolean
  startRouteTransition: (href: string) => void
}

const NavTransitionContext = createContext<NavTransitionContextValue>({
  activePath: "",
  isTransitioning: false,
  startRouteTransition: () => {},
})

export function useNavTransition() {
  return useContext(NavTransitionContext)
}

export { NavTransitionContext }

function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800/80 skeleton-shimmer",
        className
      )}
      {...props}
    />
  )
}

function TableRowsSkeleton({
  rows = 6,
  columns = 5,
}: {
  rows?: number
  columns?: number
}) {
  const widths = ["w-24", "w-36", "w-28", "w-16", "w-20", "w-32", "w-14"]
  return (
    <div className="w-full space-y-3 p-4">
      <div className="grid gap-4 pb-3 border-b" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={`head-${c}`} className="h-4 w-20" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div
          key={`row-${r}`}
          className="grid gap-4 py-2.5 border-b border-border/50 items-center"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((_, c) => (
            <Skeleton
              key={`cell-${r}-${c}`}
              className={cn(
                "h-5",
                c === columns - 1 ? "rounded-full w-16" : widths[(r + c) % widths.length]
              )}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function PageTableSkeleton({
  titleWidth = "w-48",
  subtitleWidth = "w-80",
  columns = 6,
  rows = 8,
  showActionButtons = true,
  showFilterBar = true,
}: {
  titleWidth?: string
  subtitleWidth?: string
  columns?: number
  rows?: number
  showActionButtons?: boolean
  showFilterBar?: boolean
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-end gap-4">
        <div className="space-y-2">
          <Skeleton className={cn("h-9", titleWidth)} />
          <Skeleton className={cn("h-4", subtitleWidth)} />
        </div>
        {showActionButtons && (
          <div className="flex gap-2">
            <Skeleton className="h-10 w-36 rounded-md" />
            <Skeleton className="h-10 w-36 rounded-md" />
          </div>
        )}
      </div>

      <div className="rounded-lg border bg-card shadow-sm overflow-hidden">
        <div className="h-11 bg-slate-200/70 dark:bg-slate-800/70 px-4 flex items-center">
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="p-4 space-y-4">
          {showFilterBar && (
            <div className="flex justify-between items-center gap-4">
              <Skeleton className="h-9 w-64 rounded-md" />
              <div className="flex gap-2">
                <Skeleton className="h-9 w-28 rounded-md" />
                <Skeleton className="h-9 w-28 rounded-md" />
              </div>
            </div>
          )}
          <TableRowsSkeleton rows={rows} columns={columns} />
        </div>
      </div>
    </div>
  )
}

function RouteSkeleton({ pathname }: { pathname: string }) {
  if (pathname === "/dashboard") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        <div className="space-y-6 md:col-span-1">
          <div className="rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="p-4 space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-4 w-10" />
                  </div>
                  <Skeleton className="h-2.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-44" />
            </div>
            <div className="p-4 space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="flex justify-between items-center py-2 border-b last:border-0">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-6 w-12 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-6 md:col-span-2">
          <div className="rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-56" />
            </div>
            <div className="p-4">
              <TableRowsSkeleton rows={5} columns={5} />
            </div>
          </div>
          <div className="rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="p-4">
              <TableRowsSkeleton rows={5} columns={4} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (pathname === "/analytics") {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-9 w-48 mb-2" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="col-span-2 rounded-lg border bg-card overflow-hidden">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-48" />
            </div>
            <div className="h-[300px] p-6 flex items-end gap-4">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="flex-1 rounded-t-md"
                  style={{ height: `${35 + ((i * 17) % 55)}%` }}
                />
              ))}
            </div>
          </div>
          {Array.from({ length: 4 }).map((_, cardIdx) => (
            <div key={cardIdx} className="rounded-lg border bg-card overflow-hidden">
              <div className="h-10 bg-muted/60 px-4 flex items-center">
                <Skeleton className="h-4 w-44" />
              </div>
              <div className="h-[300px] p-6 flex flex-col justify-between">
                <div className="space-y-3">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <div className="flex items-end gap-3 h-44">
                  {Array.from({ length: 5 }).map((_, barIdx) => (
                    <Skeleton
                      key={barIdx}
                      className="flex-1 rounded-t-md"
                      style={{ height: `${30 + ((barIdx * 23) % 65)}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (pathname.startsWith("/employees/")) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-40 mb-4" />
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-lg border bg-card overflow-hidden md:col-span-1">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-36" />
            </div>
            <div className="p-6 flex flex-col items-center space-y-4">
              <Skeleton className="h-24 w-24 rounded-full" />
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-4 w-28" />
              <div className="w-full space-y-3 pt-4 border-t">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </div>
              <Skeleton className="h-10 w-full mt-4" />
            </div>
          </div>
          <div className="rounded-lg border bg-card overflow-hidden md:col-span-2">
            <div className="h-10 bg-muted/60 px-4 flex items-center">
              <Skeleton className="h-4 w-40" />
            </div>
            <div className="p-4">
              <TableRowsSkeleton rows={6} columns={5} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (pathname === "/reports") {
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
    )
  }

  if (pathname === "/shifts") {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-end">
          <div>
            <Skeleton className="h-9 w-56 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="rounded-lg border bg-card overflow-hidden">
              <div className="h-10 bg-muted/60 px-4 flex items-center">
                <Skeleton className="h-4 w-36" />
              </div>
              <div className="p-4 space-y-4">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (pathname === "/settings") {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-9 w-56 mb-2" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-lg border bg-card overflow-hidden">
              <div className="h-10 bg-muted/60 px-4 flex items-center">
                <Skeleton className="h-4 w-44" />
              </div>
              <div className="p-6 space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (pathname === "/manual-attendance") {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-9 w-56 mb-2" />
          <Skeleton className="h-4 w-80" />
        </div>
        <div className="max-w-2xl rounded-lg border bg-card p-6 space-y-5">
          <div className="space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-72" />
          </div>
          <Skeleton className="h-10 w-full" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-36" />
        </div>
      </div>
    )
  }

  if (pathname === "/rfid-simulator") {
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
    )
  }

  return <PageTableSkeleton rows={7} columns={6} />
}

export { Skeleton, TableRowsSkeleton, PageTableSkeleton, RouteSkeleton }
