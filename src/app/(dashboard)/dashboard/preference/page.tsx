"use client"

import { FormSkeleton } from "@/components/modules/shared/loading-skeletons"

import { Suspense } from "react"
import { SiteLocalizationEditor } from "@/components/modules/settings/site-localization-editor"

export default function PreferencePage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <SiteLocalizationEditor showStickyHeader />
    </Suspense>
  )
}
