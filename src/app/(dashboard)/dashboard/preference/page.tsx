"use client"

import { Suspense } from "react"
import { SiteLocalizationEditor } from "@/components/modules/settings/site-localization-editor"

export default function PreferencePage() {
  return (
    <Suspense>
      <SiteLocalizationEditor showStickyHeader />
    </Suspense>
  )
}
