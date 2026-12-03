"use client"

import { useTranslation } from "react-i18next"
import { Skeleton } from "@/components/ui/skeleton"
import { TableCell, TableRow } from "@/components/ui/table"

export function FormSkeleton() {
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-label={t("common.loading")}
      aria-busy="true"
      className="space-y-6 rounded-xl border bg-card p-5"
    >
      <div className="space-y-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3 w-2/3 max-w-sm" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {[0, 1, 2, 3].map((field) => (
          <div key={field} className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
      <Skeleton className="h-20 w-full" />
    </div>
  )
}

export function TableLoadingRows({ columns }: { columns: number }) {
  const { t } = useTranslation()
  return (
    <>
      {[0, 1, 2, 3].map((row) => (
        <TableRow key={row} aria-busy="true" aria-label={t("common.loading")}>
          {Array.from({ length: columns }, (_, col) => (
            <TableCell key={col} className="h-14">
              <Skeleton className="h-3 w-3/4 min-w-4 max-w-48" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  )
}

export function DashboardShellSkeleton() {
  return (
    <div aria-busy="true" className="flex min-h-svh gap-4 bg-background p-3">
      <div
        aria-hidden="true"
        className="hidden w-60 shrink-0 space-y-5 rounded-xl bg-muted/40 p-4 md:block"
      >
        <Skeleton className="mb-10 h-8 w-2/3" />
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} className="h-5 w-3/4" />
        ))}
      </div>
      <div className="min-w-0 flex-1 space-y-6 p-3">
        <Skeleton className="h-8 w-1/4" />
        <div className="space-y-5 rounded-xl border p-6">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
    </div>
  )
}
