"use client"

import type { ComponentType } from "react"
import { useSearchParams } from "next/navigation"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"

export function useDashboardTab<T extends string>(values: readonly T[], defaultTab: T) {
  const current = useSearchParams().get("tab")
  const value = values.find((item) => item === current) ?? defaultTab

  function changeTab(next: string) {
    if (next === value) return
    const url = new URL(window.location.href)
    url.searchParams.set("tab", next)
    url.hash = ""
    window.history.pushState(null, "", url)
  }

  return [value, changeTab] as const
}

export function DashboardTabsList({ label, tabs }: {
  label: string
  tabs: { value: string; label: string; icon: ComponentType<{ className?: string }> }[]
}) {
  return (
    <div className="min-w-0 overflow-x-auto p-1">
      <TabsList aria-label={label} className="h-auto! min-w-max justify-start gap-1 rounded-xl border bg-muted/50 p-1">
        {tabs.map(({ value, label: tabLabel, icon: Icon }) => (
          <TabsTrigger key={value} value={value}
            className="h-auto min-h-10 flex-none justify-start rounded-lg px-3 py-2 text-xs transition-colors data-[state=active]:border-border data-[state=active]:bg-background data-[state=active]:shadow-sm motion-reduce:transition-none sm:px-4 sm:text-sm">
            <Icon className="size-4" />
            {tabLabel}
          </TabsTrigger>
        ))}
      </TabsList>
    </div>
  )
}
