"use client"

import React, { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { IconCheck, IconLoader2, IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getAboutData, updateAboutData } from "@/lib/api/site"
import type { AboutData, AboutPillar, AboutPrinciple, SupportedLocale } from "@/lib/api/types"

const createEmptyAbout = (locale: SupportedLocale): AboutData => ({
  locale,
  header: {
    badge: locale === "bn" ? "জীবনবৃত্তান্ত ও পরিচিতি" : "Biography & Curriculum Vitae",
    name: locale === "bn" ? "আব্দুল্লাহ আল মাকসুদ" : "Abdullah Al Maksud",
    role:
      locale === "bn"
        ? "ফ্রন্টএন্ড ইঞ্জিনিয়ার · লেখালেখি · অনুবাদ · ডিজাইন"
        : "AI Powered Software Developer",
    headline: "",
    intro: "",
    bioSecondary: "",
    signature: locale === "bn" ? "মাকসুদ" : "Maksud",
    experienceYears: "",
    cvUrl: "/CV-of-Abdullah-Al-Maksud.pdf",
  },
  pillars: [],
  principles: [],
})

export function AboutPageEditor({ locale }: { locale: SupportedLocale }) {
  const [aboutData, setAboutData] = useState<AboutData>(() => createEmptyAbout(locale))
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const loadAbout = useCallback(async (loc: SupportedLocale) => {
    try {
      setIsLoading(true)
      const res = await getAboutData(loc)
      if (res) {
        setAboutData({
          locale: loc,
          header: {
            badge: res.header?.badge || "",
            name: res.header?.name || "",
            role: res.header?.role || "",
            headline: res.header?.headline || "",
            intro: res.header?.intro || "",
            bioSecondary: res.header?.bioSecondary || "",
            signature: res.header?.signature || "",
            experienceYears: res.header?.experienceYears || "",
            cvUrl: res.header?.cvUrl || "/CV-of-Abdullah-Al-Maksud.pdf",
          },
          pillars: Array.isArray(res.pillars) ? res.pillars : [],
          principles: Array.isArray(res.principles) ? res.principles : [],
        })
      }
    } catch {
      toast.error(`Failed to load About page data (${loc.toUpperCase()})`)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAbout(locale)
  }, [locale, loadAbout])

  const updatePillar = (idx: number, patch: Partial<AboutPillar>) => {
    setAboutData((prev) => ({
      ...prev,
      pillars: prev.pillars.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }))
  }

  const updatePrinciple = (idx: number, patch: Partial<AboutPrinciple>) => {
    setAboutData((prev) => ({
      ...prev,
      principles: (prev.principles || []).map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    }))
  }

  const handleSaveAbout = async () => {
    try {
      setIsSaving(true)
      await updateAboutData(aboutData, locale)
      toast.success(`About Page (${locale.toUpperCase()}) saved!`)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Failed to save About page")
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-12 text-xs text-muted-foreground">
        <IconLoader2 className="size-4 animate-spin" />
        <span>Loading About Page ({locale.toUpperCase()})...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Section 1: About Hero & Biography */}
      <div className="space-y-4 rounded-lg border bg-muted/15 p-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
          1. About Hero & Biography
        </h4>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Display Name</Label>
            <Input
              value={aboutData.header.name || ""}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, name: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Role Subtitle</Label>
            <Input
              value={aboutData.header.role || ""}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, role: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Page Badge Label</Label>
            <Input
              value={aboutData.header.badge}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, badge: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Resume / CV PDF URL</Label>
            <Input
              value={aboutData.header.cvUrl || ""}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, cvUrl: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Headline</Label>
            <Input
              value={aboutData.header.headline}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, headline: e.target.value },
                }))
              }
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Primary Biography</Label>
            <textarea
              rows={3}
              value={aboutData.header.intro}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, intro: e.target.value },
                }))
              }
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Secondary Biography</Label>
            <textarea
              rows={2}
              value={aboutData.header.bioSecondary || ""}
              onChange={(e) =>
                setAboutData((prev) => ({
                  ...prev,
                  header: { ...prev.header, bioSecondary: e.target.value },
                }))
              }
              className="w-full rounded-md border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>
      </div>

      {/* Section 2: Core Disciplines / Pillars */}
      <div className="space-y-3 rounded-lg border bg-muted/15 p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            2. Core Disciplines Section
          </h4>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setAboutData((prev) => ({
                ...prev,
                pillars: [
                  ...prev.pillars,
                  {
                    id: `pillar-${prev.pillars.length + 1}`,
                    tag: `0${prev.pillars.length + 1} / Discipline`,
                    title: "",
                    subtitle: "",
                    icon: "code",
                    description: "",
                    skills: [],
                  },
                ],
              }))
            }
          >
            <IconPlus className="mr-1 size-3.5" />
            Add Discipline
          </Button>
        </div>

        <div className="space-y-3">
          {aboutData.pillars.map((pillar, idx) => (
            <div key={idx} className="space-y-2 rounded-md border bg-background p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <Input
                  className="sm:col-span-4"
                  value={pillar.tag}
                  onChange={(e) => updatePillar(idx, { tag: e.target.value })}
                  placeholder="01 / Discipline"
                />
                <Input
                  className="sm:col-span-4"
                  value={pillar.title}
                  onChange={(e) => updatePillar(idx, { title: e.target.value })}
                  placeholder="Title"
                />
                <Input
                  className="sm:col-span-3"
                  value={pillar.subtitle || ""}
                  onChange={(e) => updatePillar(idx, { subtitle: e.target.value })}
                  placeholder="Subtitle"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="sm:col-span-1"
                  onClick={() =>
                    setAboutData((prev) => ({
                      ...prev,
                      pillars: prev.pillars.filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <IconTrash className="size-4 text-destructive" />
                </Button>
              </div>
              <textarea
                rows={2}
                value={pillar.description}
                onChange={(e) => updatePillar(idx, { description: e.target.value })}
                placeholder="Description"
                className="w-full rounded-md border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Core Principles */}
      <div className="space-y-3 rounded-lg border bg-muted/15 p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            3. Core Principles Section
          </h4>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setAboutData((prev) => ({
                ...prev,
                principles: [
                  ...(prev.principles || []),
                  {
                    number: `0${(prev.principles || []).length + 1}`,
                    title: "",
                    description: "",
                  },
                ],
              }))
            }
          >
            <IconPlus className="mr-1 size-3.5" />
            Add Principle
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(aboutData.principles || []).map((pr, idx) => (
            <div key={idx} className="space-y-2 rounded-md border bg-background p-3">
              <div className="flex items-center gap-2">
                <Input
                  className="w-16"
                  value={pr.number}
                  onChange={(e) => updatePrinciple(idx, { number: e.target.value })}
                  placeholder="01"
                />
                <Input
                  value={pr.title}
                  onChange={(e) => updatePrinciple(idx, { title: e.target.value })}
                  placeholder="Principle Title"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    setAboutData((prev) => ({
                      ...prev,
                      principles: (prev.principles || []).filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <IconTrash className="size-4 text-destructive" />
                </Button>
              </div>
              <textarea
                rows={2}
                value={pr.description}
                onChange={(e) => updatePrinciple(idx, { description: e.target.value })}
                placeholder="Principle description"
                className="w-full rounded-md border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="button" onClick={handleSaveAbout} disabled={isSaving}>
          {isSaving ? (
            <IconLoader2 className="mr-1.5 size-4 animate-spin" />
          ) : (
            <IconCheck className="mr-1.5 size-4" />
          )}
          <span>Save About Page ({locale.toUpperCase()})</span>
        </Button>
      </div>
    </div>
  )
}
