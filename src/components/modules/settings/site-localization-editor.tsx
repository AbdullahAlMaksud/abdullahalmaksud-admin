"use client"

import { FormSkeleton } from "@/components/modules/shared/loading-skeletons"

import React, { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import {
  IconBook,
  IconBraces,
  IconHome,
  IconId,
  IconMail,
  IconCheck,
  IconCode,
  IconForms,
  IconLanguage,
  IconLoader2,
  IconPlus,
  IconRefresh,
  IconSettings,
  IconTrash,
} from "@tabler/icons-react"
import Link from "next/link"
import { PageSubHeader, StickyActionFooter } from "@/components/dashboard-01/components/sticky-action-bar"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ImageUpload } from "@/components/ui/image-upload"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { DashboardTabsList, useDashboardTab } from "@/components/modules/settings/dashboard-tabs"
import { HeroPromoSlidesEditor } from "@/components/modules/settings/hero-promo-slides-editor"
import { AboutPageEditor } from "@/components/modules/settings/about-page-editor"
import { getAllSiteLocales, resetSiteData, updateSiteData } from "@/lib/api/site"
import type { SiteLocaleData, SupportedLocale } from "@/lib/api/types"

const PREFERENCE_TABS = ["home", "about", "contact", "projects", "studies", "writings", "layout"] as const

const listingFields = {
  "projects": [
    "projectTitle",
    "projectSubtitle",
    "projectSearch",
    "projectAll",
    "projectDetails",
    "projectBadge",
    "projectLive",
    "projectSource",
    "projectNoMatches",
    "projectEmpty",
    "projectFeatures",
    "projectMissing",
    "projectMissingHint",
    "projectGallery",
    "projectImage",
    "projectPrevious",
    "projectNext",
    "projectStatusLive",
    "projectStatusPrototype",
    "projectStatusBuilding",
    "projectStatusStudy"
  ],
  "studies": [
    "studyTitle",
    "studySubtitle",
    "studySearch",
    "studyAll",
    "studyDetails",
    "studyBadge",
    "studyNoMatches",
    "studyEmpty",
    "studyChallenge",
    "studySolution",
    "studyRelated"
  ],
  "shared": [
    "gridView",
    "listView",
    "otherLanguage",
    "opensNewTab",
    "moreTags",
    "translationTitle",
    "translationHint",
    "sortLabel",
    "sortNewest",
    "sortOldest",
    "sortReadTime",
    "sortTitle",
    "clearSearch",
    "stackLabel",
    "metricsLabel"
  ]
} as const

type EditorMode = "form" | "json"

export function SiteLocalizationEditor({ showStickyHeader = false }: { showStickyHeader?: boolean }) {
  const { t } = useTranslation()
  const [activePanel, setActivePanel] = useDashboardTab(PREFERENCE_TABS, "home")

  const [activeLocale, setActiveLocale] = useState<SupportedLocale>("en")
  const [editorMode, setEditorMode] = useState<EditorMode>("form")
  const [localesData, setLocalesData] = useState<Record<SupportedLocale, SiteLocaleData | null>>({
    en: null,
    bn: null,
  })
  const [rawJsonText, setRawJsonText] = useState<string>("")
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [isSaving, setIsSaving] = useState<boolean>(false)
  const [isResetting, setIsResetting] = useState<boolean>(false)

  const currentData = localesData[activeLocale]

  useEffect(() => {
    if (!isLoading && window.location.hash === "#home-content-sections") {
      document.getElementById("home-content-sections")?.scrollIntoView({ block: "start" })
    }
  }, [isLoading])

  const syncJsonFromData = useCallback((data: SiteLocaleData | null) => {
    if (!data) {
      setRawJsonText("")
      return
    }
    const { id: _id, ...clean } = data as SiteLocaleData & { id?: string }
    setRawJsonText(JSON.stringify(clean, null, 2))
    setJsonError(null)
  }, [])

  const loadLocales = useCallback(async () => {
    try {
      setIsLoading(true)
      const res = await getAllSiteLocales()
      if (res?.data) {
        setLocalesData({
          en: res.data.en,
          bn: res.data.bn,
        })
        syncJsonFromData(res.data[activeLocale])
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load site localization"
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }, [activeLocale, syncJsonFromData])

  useEffect(() => {
    loadLocales()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLocaleSwitch = (nextLocale: SupportedLocale) => {
    if (nextLocale === activeLocale) return
    if (editorMode === "json" && currentData) {
      try {
        const parsed = JSON.parse(rawJsonText) as SiteLocaleData
        setLocalesData((prev) => ({ ...prev, [activeLocale]: parsed }))
      } catch {
        // Keep existing state if JSON is temporarily invalid
      }
    }
    setActiveLocale(nextLocale)
    syncJsonFromData(localesData[nextLocale])
  }

  const handleModeSwitch = (nextMode: EditorMode) => {
    if (nextMode === editorMode) return
    if (nextMode === "json") {
      syncJsonFromData(currentData)
      setEditorMode("json")
      return
    }

    try {
      const parsed = JSON.parse(rawJsonText) as SiteLocaleData
      setLocalesData((prev) => ({ ...prev, [activeLocale]: parsed }))
      setJsonError(null)
      setEditorMode("form")
    } catch (err: unknown) {
      setJsonError(err instanceof Error ? err.message : "Invalid JSON syntax")
      toast.error(t("settings.invalidJsonError") || "Fix JSON syntax errors before switching mode.")
    }
  }

  const updateSectionField = <K extends keyof SiteLocaleData>(
    section: K,
    updater: (prev: SiteLocaleData[K]) => SiteLocaleData[K]
  ) => {
    setLocalesData((prev) => {
      const existing = prev[activeLocale]
      if (!existing) return prev
      const nextLocaleData: SiteLocaleData = {
        ...existing,
        [section]: updater(existing[section]),
      }
      return {
        ...prev,
        [activeLocale]: nextLocaleData,
      }
    })
  }

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(rawJsonText)
      setRawJsonText(JSON.stringify(parsed, null, 2))
      setJsonError(null)
      toast.success("JSON formatted")
    } catch (err: unknown) {
      setJsonError(err instanceof Error ? err.message : "Invalid JSON")
    }
  }

  const handleSave = async () => {
    let payloadToSave: SiteLocaleData | null = currentData

    if (editorMode === "json") {
      try {
        payloadToSave = JSON.parse(rawJsonText) as SiteLocaleData
        setJsonError(null)
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Invalid JSON syntax"
        setJsonError(msg)
        toast.error(msg)
        return
      }
    }

    if (!payloadToSave) return

    try {
      setIsSaving(true)
      const res = await updateSiteData(activeLocale, payloadToSave)
      const savedDoc = res?.data || payloadToSave
      setLocalesData((prev) => ({ ...prev, [activeLocale]: savedDoc }))
      syncJsonFromData(savedDoc)
      toast.success(
        t("settings.siteSaved") ||
          `Web configuration (${activeLocale.toUpperCase()}) saved to server!`
      )
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to save site configuration")
    } finally {
      setIsSaving(false)
    }
  }

  const handleReset = async () => {
    try {
      setIsResetting(true)
      const res = await resetSiteData(activeLocale)
      const resetDoc = res?.data as SiteLocaleData
      if (resetDoc) {
        setLocalesData((prev) => ({ ...prev, [activeLocale]: resetDoc }))
        syncJsonFromData(resetDoc)
      }
      toast.success(`Reset ${activeLocale.toUpperCase()} localization to default template.`)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to reset localization")
    } finally {
      setIsResetting(false)
    }
  }

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-md border bg-muted p-0.5">
        {(["en", "bn"] as const).map((loc) => (
          <button
            key={loc}
            type="button"
            aria-pressed={activeLocale === loc}
            disabled={isLoading || !currentData}
            onClick={() => handleLocaleSwitch(loc)}
            className={`rounded-sm px-3 py-1 text-xs font-semibold uppercase transition-colors ${
              activeLocale === loc
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t(loc === "en" ? "aboutEditor.languageEn" : "aboutEditor.languageBn")}
          </button>
        ))}
      </div>

      {activePanel !== "about" && <div className="inline-flex rounded-md border bg-muted p-0.5">
        <button
          type="button"
          aria-pressed={editorMode === "form"} disabled={isLoading || !currentData}
          onClick={() => handleModeSwitch("form")}
          className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-xs font-medium transition-colors ${
            editorMode === "form"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <IconForms className="size-3.5" />
          <span>{t("aboutEditor.prefEditor")}</span>
        </button>
        <button
          type="button"
          aria-pressed={editorMode === "json"} disabled={isLoading || !currentData}
          onClick={() => handleModeSwitch("json")}
          className={`inline-flex items-center gap-1.5 rounded-sm px-3 py-1 text-xs font-medium transition-colors ${
            editorMode === "json"
              ? "bg-background text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <IconBraces className="size-3.5" />
          <span>{t("aboutEditor.prefJson")}</span>
        </button>
      </div>}
    </div>
  )
  const detailsRow = showStickyHeader
    ? <PageSubHeader description={t("aboutEditor.prefDescription")} right={controls} className="[&>div:first-child]:basis-full md:[&>div:first-child]:basis-0 [&>div:last-child]:ml-auto [&>div:last-child]:max-w-full" />
    : controls

  if (isLoading) return <>{detailsRow}<div className="p-4 lg:p-6"><FormSkeleton /></div></>

  if (!currentData) {
    return (
      <>{detailsRow}<Card>
        <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
          <p className="text-sm text-muted-foreground">
            Could not load site localization from server. Verify MongoDB connection and retry.
          </p>
          <Button variant="outline" onClick={loadLocales} className="gap-2">
            <IconRefresh className="size-4" />
            <span>Retry</span>
          </Button>
        </CardContent>
      </Card></>
    )
  }

  return (
    <div className="flex flex-1 min-w-0 flex-col w-full">
      {detailsRow}
      <div className={showStickyHeader ? "flex-1 min-w-0 p-4 lg:p-6 space-y-4" : "space-y-4"}>
        <Tabs value={activePanel} onValueChange={setActivePanel} className="w-full">
          <DashboardTabsList label={t("aboutEditor.prefTabs")} tabs={[
            { value: "home", label: t("aboutEditor.prefHome"), icon: IconHome },
            { value: "about", label: t("aboutEditor.prefAbout"), icon: IconId },
            { value: "contact", label: t("aboutEditor.prefContact"), icon: IconMail },
            { value: "projects", label: t("listingEditor.projects"), icon: IconCode },
            { value: "studies", label: t("listingEditor.studies"), icon: IconForms },
            { value: "writings", label: t("aboutEditor.prefWritings"), icon: IconBook },
            { value: "layout", label: t("aboutEditor.prefLayout"), icon: IconLanguage },
          ]} />

        {editorMode === "json" && activePanel !== "about" ? (
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <IconCode className="size-4" />
                    <span>Full Site Schema JSON ({activeLocale.toUpperCase()})</span>
                  </CardTitle>
                  <CardDescription>
                    Edit the raw JSON document directly for full control over every key.
                  </CardDescription>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={handleFormatJson}>
                  Format JSON
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {jsonError && (
                <div className="rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  JSON Error: {jsonError}
                </div>
              )}
              <textarea
                value={rawJsonText}
                onChange={(e) => {
                  setRawJsonText(e.target.value)
                  if (jsonError) setJsonError(null)
                }}
                rows={26}
                spellCheck={false}
                className="w-full rounded-md border bg-muted/30 p-4 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="pt-6">
                {/* TAB 1: HOME PAGE */}
                <TabsContent value="home" className="space-y-6">
                  {/* Section 1: Hero Banner (Only fields visible on banner) */}
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                        1. Hero Banner (Identity &amp; Portrait)
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Name, designation, description, action buttons, and portrait shown on the first hero view.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Hero Line 1</Label>
                        <Input
                          value={currentData.identity.firstNameLine}
                          onChange={(e) =>
                            updateSectionField("identity", (p) => ({
                              ...p,
                              firstNameLine: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Hero Line 2</Label>
                        <Input
                          value={currentData.identity.lastNameLine}
                          onChange={(e) =>
                            updateSectionField("identity", (p) => ({
                              ...p,
                              lastNameLine: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Role / Designation</Label>
                        <Input
                          value={currentData.identity.role}
                          onChange={(e) =>
                            updateSectionField("identity", (p) => ({ ...p, role: e.target.value }))
                          }
                          placeholder="AI Powered Software Developer"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Full Name (Watermark &amp; Alt)</Label>
                        <Input
                          value={currentData.identity.name}
                          onChange={(e) =>
                            updateSectionField("identity", (p) => ({ ...p, name: e.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Hero Description / Tagline</Label>
                        <textarea
                          rows={2}
                          value={currentData.identity.tagline}
                          onChange={(e) =>
                            updateSectionField("identity", (p) => ({
                              ...p,
                              tagline: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Primary Action Button</Label>
                        <Input
                          value={currentData.advisory.primaryCta}
                          onChange={(e) =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              primaryCta: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">CV / Resume Link Label</Label>
                        <Input
                          value={currentData.nav.downloadCv}
                          onChange={(e) =>
                            updateSectionField("nav", (p) => ({
                              ...p,
                              downloadCv: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">CV / Resume PDF URL</Label>
                        <Input
                          value={currentData.meta.cvUrl}
                          onChange={(e) =>
                            updateSectionField("meta", (p) => ({ ...p, cvUrl: e.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <ImageUpload
                          label="Hero Portrait Image"
                          value={currentData.identity.portraitUrl || ""}
                          onChange={(path) =>
                            updateSectionField("identity", (p) => ({
                              ...p,
                              portraitUrl: path,
                            }))
                          }
                          module="site"
                          folderKey="identity"
                        />
                      </div>
                    </div>

                    {/* 3-Column Dark Discipline Bar */}
                    <div className="space-y-3 border-t pt-4">
                      <div className="flex items-center justify-between">
                        <h5 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Hero Bottom Discipline Bar (3 Columns)
                        </h5>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              pillars: [
                                ...p.pillars,
                                {
                                  number: `0${p.pillars.length + 1}`,
                                  title: "",
                                  description: "",
                                },
                              ],
                            }))
                          }
                        >
                          <IconPlus className="mr-1 size-3.5" />
                          Add Pillar
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {currentData.advisory.pillars.map((pillar, idx) => (
                          <div key={idx} className="space-y-2 rounded-md border bg-background p-3">
                            <div className="flex items-center gap-2">
                              <Input
                                className="w-16"
                                value={pillar.number}
                                onChange={(e) =>
                                  updateSectionField("advisory", (p) => ({
                                    ...p,
                                    pillars: p.pillars.map((it, i) =>
                                      i === idx ? { ...it, number: e.target.value } : it
                                    ),
                                  }))
                                }
                              />
                              <Input
                                value={pillar.title}
                                onChange={(e) =>
                                  updateSectionField("advisory", (p) => ({
                                    ...p,
                                    pillars: p.pillars.map((it, i) =>
                                      i === idx ? { ...it, title: e.target.value } : it
                                    ),
                                  }))
                                }
                                placeholder="Title"
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  updateSectionField("advisory", (p) => ({
                                    ...p,
                                    pillars: p.pillars.filter((_, i) => i !== idx),
                                  }))
                                }
                              >
                                <IconTrash className="size-4 text-destructive" />
                              </Button>
                            </div>
                            <textarea
                              rows={2}
                              value={pillar.description}
                              onChange={(e) =>
                                updateSectionField("advisory", (p) => ({
                                  ...p,
                                  pillars: p.pillars.map((it, i) =>
                                    i === idx ? { ...it, description: e.target.value } : it
                                  ),
                                }))
                              }
                              className="w-full rounded-md border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Hero Book / Promo Slides */}
                  <HeroPromoSlidesEditor
                    slides={currentData.identity.heroSlides || []}
                    transitionSeconds={currentData.identity.heroTransitionSeconds ?? 6}
                    onChangeSlides={(slides) =>
                      updateSectionField("identity", (p) => ({ ...p, heroSlides: slides }))
                    }
                    onChangeTransitionSeconds={(seconds) =>
                      updateSectionField("identity", (p) => ({
                        ...p,
                        heroTransitionSeconds: seconds,
                      }))
                    }
                  />

                  {/* Section 3: About / Practice Intro Section */}
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      3. Home About / Practice Intro Section
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Section Headline</Label>
                        <Input
                          value={currentData.advisory.headline}
                          onChange={(e) =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              headline: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Statement</Label>
                        <textarea
                          rows={2}
                          value={currentData.advisory.statement}
                          onChange={(e) =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              statement: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Home Content Sections */}
                  <div id="home-content-sections" className="scroll-mt-6 space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      {t("homepageSections.contentSections")}
                    </h4>
                    <div className="space-y-2">
                      <Label htmlFor={`case-studies-title-${activeLocale}`} className="text-xs">{t("homepageSections.caseStudyTitle")}</Label>
                      <Input id={`case-studies-title-${activeLocale}`} value={currentData.sections.caseStudiesTitle}
                        onChange={e => updateSectionField("sections", p => ({ ...p, caseStudiesTitle: e.target.value }))} />
                      <p className="text-xs text-muted-foreground">{t("homepageSections.help")}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" asChild><Link href="/dashboard/case-studies">{t("homepageSections.manage")}</Link></Button>
                        <Button size="sm" variant="outline" asChild><Link href="/dashboard/settings?tab=featured">{t("homepageSections.featured")}</Link></Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {(
                        [
                          ["caseStudyModalLabel", "Case Study Modal Label"],
                          ["projectsTitle", "Projects Section Title"],
                          ["projectModalLabel", "Project Modal Label"],
                          ["bookLabel", "Book Card Label"],
                          ["viewBookDetails", "Book Details Button"],
                          ["writingModalLabel", "Blog Card Read Label"],
                          ["viewAllWritings", "View All Writings Button"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1.5">
                          <Label className="text-xs">{label}</Label>
                          <Input
                            value={currentData.sections[key]}
                            onChange={(e) =>
                              updateSectionField("sections", (p) => ({
                                ...p,
                                [key]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Section 5: Bottom CTA Section */}
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      5. Home Bottom CTA Section
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">CTA Title</Label>
                        <Input
                          value={currentData.advisory.ctaTitle}
                          onChange={(e) =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              ctaTitle: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Copy Email Button</Label>
                        <Input
                          value={currentData.advisory.copyEmailCta}
                          onChange={(e) =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              copyEmailCta: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Email Copied Label</Label>
                        <Input
                          value={currentData.advisory.emailCopiedCta}
                          onChange={(e) =>
                            updateSectionField("advisory", (p) => ({
                              ...p,
                              emailCopiedCta: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* TAB 2: ABOUT PAGE */}
                <TabsContent value="about">
                  <AboutPageEditor locale={activeLocale} />
                </TabsContent>

                {(["projects", "studies"] as const).map((panel) => (
                  <TabsContent key={panel} value={panel} className="space-y-6">
                    {([panel, "shared"] as const).map((group) => (
                      <fieldset key={group} className="space-y-4 rounded-lg border p-4">
                        <legend className="px-2 text-sm font-semibold">{t(`listingEditor.${group}`)}</legend>
                        <div className="grid gap-4 sm:grid-cols-2">
                          {listingFields[group].map((key) => (
                            <div key={key} className="space-y-1.5">
                              <Label htmlFor={`${panel}-${key}`}>{t(`listingEditor.${key}`)}</Label>
                              <Input id={`${panel}-${key}`} value={currentData.ui[key] ?? ""}
                                onChange={(event) => updateSectionField("ui", (ui) => ({ ...ui, [key]: event.target.value }))} />
                            </div>
                          ))}
                        </div>
                      </fieldset>
                    ))}
                  </TabsContent>
                ))}
                {/* TAB 3: BLOG & BOOKS PAGES */}
                <TabsContent value="writings" className="space-y-6">
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      1. Blog Listing &amp; Reader Page
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {(
                        [
                          ["blogTitle", "Blog Page Title"],
                          ["blogSubtitle", "Blog Page Subtitle"],
                          ["searchPlaceholder", "Search Placeholder"],
                          ["writtenByLabel", "Written By Label"],
                          ["authorName", "Author Display Name"],
                          ["contactAuthor", "Contact Author Button"],
                          ["emptyBlogsTitle", "Empty State Title"],
                          ["emptyBlogsSubtitle", "Empty State Subtitle"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1.5">
                          <Label className="text-xs">{label}</Label>
                          <Input
                            value={currentData.ui[key]}
                            onChange={(e) =>
                              updateSectionField("ui", (p) => ({ ...p, [key]: e.target.value }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      2. Book Detail Page Labels
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {(
                        [
                          ["bookSpecLabel", "Book Spec Header Label"],
                          ["bookAuthorLabel", "Author Label"],
                          ["bookPublisherLabel", "Publisher Label"],
                          ["bookYearLabel", "Year Label"],
                          ["bookLanguageLabel", "Language Label"],
                          ["bookPagesLabel", "Pages Label"],
                          ["bookIsbnLabel", "ISBN Label"],
                          ["bookSynopsisLabel", "Synopsis Heading"],
                          ["bookThemesLabel", "Themes Heading"],
                          ["bookQuotesLabel", "Quotes Heading"],
                          ["bookChaptersLabel", "Chapters Heading"],
                          ["bookAuthorNoteLabel", "Author Note Heading"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1.5">
                          <Label className="text-xs">{label}</Label>
                          <Input
                            value={currentData.ui[key]}
                            onChange={(e) =>
                              updateSectionField("ui", (p) => ({ ...p, [key]: e.target.value }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                {/* TAB 4: CONTACT PAGE */}
                <TabsContent value="contact" className="space-y-6">
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      1. Contact Page Header &amp; Info
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Direct Email</Label>
                        <Input
                          value={currentData.contact.email}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({ ...p, email: e.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Response Time</Label>
                        <Input
                          value={currentData.contact.responseTimeValue}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({
                              ...p,
                              responseTimeValue: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Availability</Label>
                        <Input
                          value={currentData.contact.availabilityValue}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({
                              ...p,
                              availabilityValue: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">CV Button Label</Label>
                        <Input
                          value={currentData.contact.cvButtonLabel}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({
                              ...p,
                              cvButtonLabel: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Contact Page Headline</Label>
                        <Input
                          value={currentData.contact.headline}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({
                              ...p,
                              headline: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Contact Page Intro</Label>
                        <textarea
                          rows={3}
                          value={currentData.contact.intro}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({ ...p, intro: e.target.value }))
                          }
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Quick Subject Chips (comma-separated)</Label>
                        <Input
                          value={currentData.contact.quickSubjects.join(", ")}
                          onChange={(e) =>
                            updateSectionField("contact", (p) => ({
                              ...p,
                              quickSubjects: e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

                {/* TAB 5: HEADER, FOOTER & SEO */}
                <TabsContent value="layout" className="space-y-6">
                  {/* Header Navigation */}
                  <div className="space-y-3 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      1. Header Navigation Labels
                    </h4>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {(
                        [
                          ["home", "Home"],
                          ["about", "About"],
                          ["work", "Work"],
                          ["blog", "Blog / Writing"],
                          ["books", "Books"],
                          ["contact", "Contact"],
                          ["backToHome", "Back to Home"],
                          ["allWritings", "All Writings"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1.5">
                          <Label className="text-xs">{label}</Label>
                          <Input
                            value={currentData.nav[key]}
                            onChange={(e) =>
                              updateSectionField("nav", (p) => ({ ...p, [key]: e.target.value }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer & Social Links */}
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      2. Footer &amp; Social Links
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Copyright Line</Label>
                        <Input
                          value={currentData.footer.copyright}
                          onChange={(e) =>
                            updateSectionField("footer", (p) => ({
                              ...p,
                              copyright: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Rights Line</Label>
                        <Input
                          value={currentData.footer.rights}
                          onChange={(e) =>
                            updateSectionField("footer", (p) => ({ ...p, rights: e.target.value }))
                          }
                        />
                      </div>
                    </div>

                    <div className="space-y-3 border-t pt-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Social Links
                        </Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateSectionField("footer", (p) => ({
                              ...p,
                              socials: [
                                ...p.socials,
                                { label: "Link", url: "https://", isExternal: true },
                              ],
                            }))
                          }
                        >
                          <IconPlus className="mr-1 size-3.5" />
                          Add Social
                        </Button>
                      </div>

                      <div className="space-y-2">
                        {currentData.footer.socials.map((soc, idx) => (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center gap-2 rounded-md border bg-background p-2.5"
                          >
                            <Input
                              className="w-32"
                              value={soc.label}
                              onChange={(e) =>
                                updateSectionField("footer", (p) => ({
                                  ...p,
                                  socials: p.socials.map((s, i) =>
                                    i === idx ? { ...s, label: e.target.value } : s
                                  ),
                                }))
                              }
                              placeholder="GitHub"
                            />
                            <Input
                              className="flex-1 min-w-[200px]"
                              value={soc.url}
                              onChange={(e) =>
                                updateSectionField("footer", (p) => ({
                                  ...p,
                                  socials: p.socials.map((s, i) =>
                                    i === idx ? { ...s, url: e.target.value } : s
                                  ),
                                }))
                              }
                              placeholder="https://github.com/..."
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                updateSectionField("footer", (p) => ({
                                  ...p,
                                  socials: p.socials.filter((_, i) => i !== idx),
                                }))
                              }
                            >
                              <IconTrash className="size-4 text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* SEO & Error UI */}
                  <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      3. Global SEO &amp; Error UI
                    </h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Site Name</Label>
                        <Input
                          value={currentData.meta.siteName}
                          onChange={(e) =>
                            updateSectionField("meta", (p) => ({ ...p, siteName: e.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Default Page Title</Label>
                        <Input
                          value={currentData.meta.defaultTitle}
                          onChange={(e) =>
                            updateSectionField("meta", (p) => ({
                              ...p,
                              defaultTitle: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Meta Description</Label>
                        <textarea
                          rows={2}
                          value={currentData.meta.description}
                          onChange={(e) =>
                            updateSectionField("meta", (p) => ({
                              ...p,
                              description: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">SEO Keywords</Label>
                        <Input
                          value={currentData.meta.keywords}
                          onChange={(e) =>
                            updateSectionField("meta", (p) => ({ ...p, keywords: e.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2 border-t pt-3">
                        <Label className="text-xs">Network Error Page Title</Label>
                        <Input
                          value={currentData.ui.errorTitle}
                          onChange={(e) =>
                            updateSectionField("ui", (p) => ({ ...p, errorTitle: e.target.value }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Network Error Page Description</Label>
                        <textarea
                          rows={2}
                          value={currentData.ui.errorDescription}
                          onChange={(e) =>
                            updateSectionField("ui", (p) => ({
                              ...p,
                              errorDescription: e.target.value,
                            }))
                          }
                          className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>

              {!showStickyHeader && activePanel !== "about" && (
                <div className="mt-6 flex items-center justify-between border-t pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleReset}
                    disabled={isResetting || isSaving}
                  >
                    {isResetting ? (
                      <IconLoader2 className="mr-1.5 size-4 animate-spin" />
                    ) : (
                      <IconRefresh className="mr-1.5 size-4" />
                    )}
                    <span>Reset {activeLocale.toUpperCase()} Defaults</span>
                  </Button>

                  <Button type="button" onClick={handleSave} disabled={isSaving}>
                    {isSaving ? (
                      <IconLoader2 className="mr-1.5 size-4 animate-spin" />
                    ) : (
                      <IconCheck className="mr-1.5 size-4" />
                    )}
                    <span>Save {activeLocale.toUpperCase()} Settings</span>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        </Tabs>
      </div>

      {showStickyHeader && activePanel !== "about" && (
        <StickyActionFooter
          left={
            <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5">
              <Link href="/dashboard/settings">
                <IconSettings className="size-3.5" />
                <span>{t("aboutEditor.prefSystem")}</span>
              </Link>
            </Button>
          }
          right={
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleReset}
                disabled={isResetting || isSaving}
                className="h-8 text-xs gap-1.5"
              >
                {isResetting ? (
                  <IconLoader2 className="size-3.5 animate-spin" />
                ) : (
                  <IconRefresh className="size-3.5" />
                )}
                <span>{t("aboutEditor.prefReset", { locale: activeLocale.toUpperCase() })}</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSave}
                disabled={isSaving}
                className="h-8 text-xs gap-1.5 font-medium"
              >
                {isSaving ? (
                  <IconLoader2 className="size-3.5 animate-spin" />
                ) : (
                  <IconCheck className="size-3.5" />
                )}
                <span>{t("aboutEditor.prefSave", { locale: activeLocale.toUpperCase() })}</span>
              </Button>
            </>
          }
        />
      )}
    </div>
  )
}
