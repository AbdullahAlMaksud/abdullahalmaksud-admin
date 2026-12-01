"use client"

import React, { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { IconCheck, IconLoader2, IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getAboutData, updateAboutData } from "@/lib/api/site"
import type {
  AboutData,
  AboutEducationItem,
  AboutExperienceItem,
  AboutPillar,
  AboutPrinciple,
  SupportedLocale,
} from "@/lib/api/types"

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
    subIntro: "",
    signature: locale === "bn" ? "মাকসুদ" : "Maksud",
    location: locale === "bn" ? "ঢাকা, বাংলাদেশ" : "Dhaka, Bangladesh",
    experienceYears: "",
    cvUrl: "/CV-of-Abdullah-Al-Maksud.pdf",
  },
  pillars: [],
  principles: [],
  experience: [],
  education: [],
  skillsCategories: [],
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
            ...res.header,
            badge: res.header?.badge || "",
            name: res.header?.name || "",
            role: res.header?.role || "",
            headline: res.header?.headline || "",
            intro: res.header?.intro || "",
            bioSecondary: res.header?.bioSecondary || res.header?.subIntro || "",
            subIntro: res.header?.subIntro || "",
            signature: res.header?.signature || "",
            location: res.header?.location || "",
            experienceYears: res.header?.experienceYears || "",
            cvUrl: res.header?.cvUrl || "/CV-of-Abdullah-Al-Maksud.pdf",
          },
          pillars: Array.isArray(res.pillars) ? res.pillars : [],
          principles: Array.isArray(res.principles) ? res.principles : [],
          experience: Array.isArray(res.experience) ? res.experience : [],
          education: Array.isArray(res.education) ? res.education : [],
          skillsCategories: Array.isArray(res.skillsCategories) ? res.skillsCategories : [],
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

  const updateExperience = (idx: number, patch: Partial<AboutExperienceItem>) => {
    setAboutData((prev) => ({
      ...prev,
      experience: (prev.experience || []).map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    }))
  }

  const updateEducation = (idx: number, patch: Partial<AboutEducationItem>) => {
    setAboutData((prev) => ({
      ...prev,
      education: (prev.education || []).map((item, i) => (i === idx ? { ...item, ...patch } : item)),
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

      {/* Section 4: Career Timeline (Experience) */}
      <div className="space-y-3 rounded-lg border bg-muted/15 p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            4. Career Timeline (Experience)
          </h4>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setAboutData((prev) => ({
                ...prev,
                experience: [
                  ...(prev.experience || []),
                  {
                    id: `exp-${(prev.experience || []).length + 1}`,
                    year: "",
                    role: "",
                    company: "",
                    location: "",
                    type: "",
                    current: false,
                    description: "",
                    technologies: [],
                  },
                ],
              }))
            }
          >
            <IconPlus className="mr-1 size-3.5" />
            Add Role
          </Button>
        </div>

        <div className="space-y-3">
          {(aboutData.experience || []).map((exp, idx) => (
            <div key={exp.id || idx} className="space-y-2 rounded-md border bg-background p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <Input
                  className="sm:col-span-3"
                  value={exp.year || exp.period || ""}
                  onChange={(e) => updateExperience(idx, { year: e.target.value })}
                  placeholder="2025 — Present"
                />
                <Input
                  className="sm:col-span-4"
                  value={exp.role}
                  onChange={(e) => updateExperience(idx, { role: e.target.value })}
                  placeholder="Role / Title"
                />
                <Input
                  className="sm:col-span-4"
                  value={exp.company}
                  onChange={(e) => updateExperience(idx, { company: e.target.value })}
                  placeholder="Company / Organization"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="sm:col-span-1"
                  onClick={() =>
                    setAboutData((prev) => ({
                      ...prev,
                      experience: (prev.experience || []).filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <IconTrash className="size-4 text-destructive" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Input
                  value={exp.location || ""}
                  onChange={(e) => updateExperience(idx, { location: e.target.value })}
                  placeholder="Location"
                />
                <Input
                  value={exp.type || ""}
                  onChange={(e) => updateExperience(idx, { type: e.target.value })}
                  placeholder="Type (Full-Time, Published...)"
                />
                <Input
                  value={(exp.technologies || []).join(", ")}
                  onChange={(e) =>
                    updateExperience(idx, {
                      technologies: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Tags (comma-separated)"
                />
              </div>
              <textarea
                rows={2}
                value={exp.description || exp.desc || ""}
                onChange={(e) => updateExperience(idx, { description: e.target.value })}
                placeholder="Role summary & impact"
                className="w-full rounded-md border bg-background px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Section 5: Education Timeline */}
      <div className="space-y-3 rounded-lg border bg-muted/15 p-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
            5. Education Timeline
          </h4>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setAboutData((prev) => ({
                ...prev,
                education: [
                  ...(prev.education || []),
                  {
                    id: `edu-${(prev.education || []).length + 1}`,
                    year: "",
                    degree: "",
                    institution: "",
                    location: "",
                    status: "",
                    description: "",
                    courses: [],
                  },
                ],
              }))
            }
          >
            <IconPlus className="mr-1 size-3.5" />
            Add Education
          </Button>
        </div>

        <div className="space-y-3">
          {(aboutData.education || []).map((edu, idx) => (
            <div key={edu.id || idx} className="space-y-2 rounded-md border bg-background p-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <Input
                  className="sm:col-span-3"
                  value={edu.year || edu.period || ""}
                  onChange={(e) => updateEducation(idx, { year: e.target.value })}
                  placeholder="2019 — 2023"
                />
                <Input
                  className="sm:col-span-4"
                  value={edu.degree}
                  onChange={(e) => updateEducation(idx, { degree: e.target.value })}
                  placeholder="Degree / Certificate"
                />
                <Input
                  className="sm:col-span-4"
                  value={edu.institution}
                  onChange={(e) => updateEducation(idx, { institution: e.target.value })}
                  placeholder="Institution"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="sm:col-span-1"
                  onClick={() =>
                    setAboutData((prev) => ({
                      ...prev,
                      education: (prev.education || []).filter((_, i) => i !== idx),
                    }))
                  }
                >
                  <IconTrash className="size-4 text-destructive" />
                </Button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Input
                  value={edu.location || ""}
                  onChange={(e) => updateEducation(idx, { location: e.target.value })}
                  placeholder="Location"
                />
                <Input
                  value={edu.status || ""}
                  onChange={(e) => updateEducation(idx, { status: e.target.value })}
                  placeholder="Status (Graduated, Distinction...)"
                />
                <Input
                  value={(edu.courses || []).join(", ")}
                  onChange={(e) =>
                    updateEducation(idx, {
                      courses: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  placeholder="Courses (comma-separated)"
                />
              </div>
              <textarea
                rows={2}
                value={edu.description || ""}
                onChange={(e) => updateEducation(idx, { description: e.target.value })}
                placeholder="Education focus / details"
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
