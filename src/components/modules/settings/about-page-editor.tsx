"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { IconArrowDown, IconArrowUp, IconCheck, IconLoader2, IconPlus, IconTrash } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError } from "@/lib/api/client"
import { getAboutData, updateAboutData } from "@/lib/api/site"
import {
  ABOUT_SECTION_IDS,
  type AboutActions,
  type AboutData,
  type AboutEducationItem,
  type AboutExperienceItem,
  type AboutPillar,
  type AboutPrinciple,
  type AboutSectionId,
  type AboutSectionSettings,
  type AboutSeo,
  type AboutSkillCategory,
  type SupportedLocale,
} from "@/lib/api/types"

const textAreaClass = "w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

function move<T>(items: readonly T[], from: number, step: number) {
  const next = [...items]
  const to = from + step
  if (to < 0 || to >= next.length) return next
  ;[next[from], next[to]] = [next[to], next[from]]
  return next
}

function clean(items: string[] = []) {
  return items.map((item) => item.trim()).filter(Boolean)
}

function EditText({ label, value, onChange, multiline = false }: {
  label: string
  value?: string
  onChange: (value: string) => void
  multiline?: boolean
}) {
  return (
    <Label className="flex flex-col items-stretch gap-1.5 text-xs">
      {label}
      {multiline ? (
        <textarea rows={3} value={value ?? ""} className={textAreaClass} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <Input value={value ?? ""} onChange={(event) => onChange(event.target.value)} />
      )}
    </Label>
  )
}

function OrderButtons({ position, length, onMove }: { position: number; length: number; onMove: (step: number) => void }) {
  const { t } = useTranslation()
  return (
    <>
      <Button type="button" variant="ghost" size="icon" aria-label={t("aboutEditor.moveUp")} disabled={position === 0} onClick={() => onMove(-1)}>
        <IconArrowUp />
      </Button>
      <Button type="button" variant="ghost" size="icon" aria-label={t("aboutEditor.moveDown")} disabled={position === length - 1} onClick={() => onMove(1)}>
        <IconArrowDown />
      </Button>
    </>
  )
}

type EntryField<T> = {
  key: keyof T
  label: string
  kind?: "long" | "lines" | "toggle"
  fallback?: keyof T
}

const experienceFields: EntryField<AboutExperienceItem>[] = [
  { key: "role", label: "role" }, { key: "company", label: "company" },
  { key: "year", fallback: "period", label: "period" }, { key: "location", label: "location" },
  { key: "type", label: "status" }, { key: "current", label: "currentRole", kind: "toggle" },
  { key: "description", fallback: "desc", label: "description", kind: "long" },
  { key: "highlights", label: "highlights", kind: "lines" },
  { key: "technologies", label: "technologies", kind: "lines" },
]
const educationFields: EntryField<AboutEducationItem>[] = [
  { key: "degree", label: "degree" }, { key: "institution", label: "institution" },
  { key: "year", fallback: "period", label: "period" }, { key: "location", label: "location" },
  { key: "status", label: "status" }, { key: "description", label: "description", kind: "long" },
  { key: "highlights", label: "highlights", kind: "lines" }, { key: "courses", label: "courses", kind: "lines" },
]
const pillarFields: EntryField<AboutPillar>[] = [
  { key: "tag", label: "eyebrow" }, { key: "title", label: "title" }, { key: "subtitle", label: "subtitle" },
  { key: "description", label: "description", kind: "long" }, { key: "skills", label: "skillItems", kind: "lines" },
]
const skillFields: EntryField<AboutSkillCategory>[] = [
  { key: "title", fallback: "category", label: "title" }, { key: "skills", label: "skillItems", kind: "lines" },
]
const principleFields: EntryField<AboutPrinciple>[] = [
  { key: "number", label: "number" }, { key: "title", label: "title" },
  { key: "description", label: "description", kind: "long" },
]

function CollectionEditor<T extends object>({ entries, fields, onChange, newEntry }: {
  entries: T[]
  fields: EntryField<T>[]
  onChange: (items: T[]) => void
  newEntry: () => T
}) {
  const { t } = useTranslation()
  return (
    <div className="space-y-3">
      {entries.map((entry, index) => (
        <div key={index} className="rounded-md border bg-background p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold">{t("aboutEditor.entry", { index: index + 1 })}</span>
            <div className="flex gap-1">
              <OrderButtons position={index} length={entries.length} onMove={(step) => onChange(move(entries, index, step))} />
              <Button type="button" variant="ghost" size="icon" aria-label={t("aboutEditor.remove")} onClick={() => onChange(entries.filter((_, i) => i !== index))}>
                <IconTrash className="text-destructive" />
              </Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(({ key, label, kind, fallback }) => {
              const value = entry[key] ?? (fallback ? entry[fallback] : undefined)
              function update(next: string | string[] | boolean) {
                onChange(entries.map((item, i) => i === index ? { ...item, [key]: next } : item))
              }
              return kind === "toggle" ? (
                <Label key={String(key)} className="self-end py-2 text-xs">
                  <input type="checkbox" checked={value === true} onChange={(event) => update(event.target.checked)} />
                  {t("aboutEditor." + label)}
                </Label>
              ) : (
                <EditText key={String(key)} label={t("aboutEditor." + label)} multiline={kind === "long" || kind === "lines"}
                  value={Array.isArray(value) ? value.join("\n") : typeof value === "string" ? value : ""}
                  onChange={(next) => update(kind === "lines" ? next.split("\n") : next)} />
              )
            })}
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...entries, newEntry()])}>
        <IconPlus />
        {t("aboutEditor.add")}
      </Button>
    </div>
  )
}

export function AboutPageEditor({ locale }: { locale: SupportedLocale }) {
  return <AboutLocaleEditor key={locale} locale={locale} />
}

function AboutLocaleEditor({ locale }: { locale: SupportedLocale }) {
  const { t } = useTranslation()
  const [data, setData] = useState<AboutData>()
  const [loadError, setLoadError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [saving, setSaving] = useState(false)
  const pendingSave = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    getAboutData(locale, controller.signal).then((result) => {
      if (!controller.signal.aborted) setData(result)
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true)
    })
    return () => controller.abort()
  }, [locale, retry])

  if (loadError) {
    return (
      <div className="space-y-3 py-6" role="alert">
        <p>{t("aboutEditor.loadError")}</p>
        <Button type="button" variant="outline" onClick={() => { setLoadError(false); setRetry((count) => count + 1) }}>
          {t("aboutEditor.retry")}
        </Button>
      </div>
    )
  }

  if (!data) {
    return <p className="flex items-center gap-2 py-6 text-sm" role="status"><IconLoader2 className="size-4 animate-spin" />{t("aboutEditor.loading")}</p>
  }

  const { header, sections, actions = {}, seo = {} } = data
  const sectionOrder = data.sectionOrder?.length ? data.sectionOrder : ABOUT_SECTION_IDS
  function patch(update: Partial<AboutData>) {
    setData((previous) => previous ? { ...previous, ...update } : previous)
  }
  function patchHeader(update: Partial<AboutData["header"]>) { patch({ header: { ...header, ...update } }) }
  function patchSection(section: AboutSectionId, update: AboutSectionSettings) {
    patch({ sections: { ...sections, [section]: { ...sections?.[section], ...update } } })
  }
  function patchActions(update: AboutActions) { patch({ actions: { ...actions, ...update } }) }
  function patchSeo(update: AboutSeo) { patch({ seo: { ...seo, ...update } }) }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!data || pendingSave.current) return
    if (data.actions?.cvMode === "custom" && !data.actions.cvUrl?.trim()) {
      toast.error(t("aboutEditor.cvRequired"))
      return
    }
    pendingSave.current = true
    setSaving(true)
    try {
      const response = await updateAboutData({
        ...data,
        expectedUpdatedAt: data.updatedAt,
        pillars: data.pillars.map((item) => ({ ...item, skills: clean(item.skills) })),
        experience: (data.experience ?? []).map((item) => ({ ...item, highlights: clean(item.highlights), technologies: clean(item.technologies) })),
        education: (data.education ?? []).map((item) => ({ ...item, highlights: clean(item.highlights), courses: clean(item.courses) })),
        skillsCategories: (data.skillsCategories ?? []).map((item) => ({ ...item, skills: clean(item.skills) })),
      }, locale)
      if (response.data) setData(response.data)
      toast.success(t("aboutEditor.saved"))
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      toast.error(t(status === 409 ? "aboutEditor.conflict" : status === 400 ? "aboutEditor.invalid" : "aboutEditor.saveError"))
    } finally {
      pendingSave.current = false
      setSaving(false)
    }
  }

  const entryEditors = {
    experience: <CollectionEditor entries={data.experience ?? []} fields={experienceFields} onChange={(experience) => patch({ experience })}
      newEntry={() => ({ id: crypto.randomUUID(), role: "", company: "" })} />,
    education: <CollectionEditor entries={data.education ?? []} fields={educationFields} onChange={(education) => patch({ education })}
      newEntry={() => ({ id: crypto.randomUUID(), degree: "", institution: "" })} />,
    pillars: <CollectionEditor entries={data.pillars} fields={pillarFields} onChange={(pillars) => patch({ pillars })}
      newEntry={() => ({ id: crypto.randomUUID(), tag: "", title: "", description: "", icon: "", skills: [] })} />,
    skills: <CollectionEditor entries={data.skillsCategories ?? []} fields={skillFields} onChange={(skillsCategories) => patch({ skillsCategories })}
      newEntry={() => ({ title: "", skills: [] })} />,
    principles: <CollectionEditor entries={data.principles ?? []} fields={principleFields} onChange={(principles) => patch({ principles })}
      newEntry={() => ({ number: "", title: "", description: "" })} />,
  }

  return (
    <form onSubmit={save}>
      <fieldset disabled={saving} className="min-w-0 space-y-5">
        <section className="space-y-3 rounded-lg border bg-muted/15 p-4">
          <h3 className="text-sm font-semibold">{t("aboutEditor.biography")}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <EditText label={t("aboutEditor.name")} value={header.name} onChange={(name) => patchHeader({ name })} />
            <EditText label={t("aboutEditor.role")} value={header.role} onChange={(role) => patchHeader({ role })} />
            <EditText label={t("aboutEditor.badge")} value={header.badge} onChange={(badge) => patchHeader({ badge })} />
            <EditText label={t("aboutEditor.headline")} value={header.headline} onChange={(headline) => patchHeader({ headline })} />
            <EditText label={t("aboutEditor.location")} value={header.location} onChange={(location) => patchHeader({ location })} />
            <EditText label={t("aboutEditor.experienceYears")} value={header.experienceYears} onChange={(experienceYears) => patchHeader({ experienceYears })} />
            <EditText label={t("aboutEditor.intro")} value={header.intro} multiline onChange={(intro) => patchHeader({ intro })} />
            <EditText label={t("aboutEditor.bioSecondary")} value={header.bioSecondary ?? header.subIntro} multiline onChange={(bioSecondary) => patchHeader({ bioSecondary })} />
          </div>
        </section>

        <section className="space-y-3 rounded-lg border bg-muted/15 p-4">
          <h3 className="text-sm font-semibold">{t("aboutEditor.actions")}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <EditText label={t("aboutEditor.backLabel")} value={actions.backLabel} onChange={(backLabel) => patchActions({ backLabel: backLabel || undefined })} />
            <Label className="flex flex-col items-stretch gap-1.5 text-xs">
              {t("aboutEditor.cvMode")}
              <select className="h-9 w-full rounded-md border bg-background px-3 text-sm" value={actions.cvMode ?? "published"}
                onChange={(event) => patchActions({
                  cvMode: event.target.value as AboutActions["cvMode"],
                  cvUrl: actions.cvUrl ?? header.cvUrl,
                })}>
                <option value="published">{t("aboutEditor.cvPublished")}</option>
                <option value="custom">{t("aboutEditor.cvCustom")}</option>
                <option value="hidden">{t("aboutEditor.cvHidden")}</option>
              </select>
            </Label>
            {actions.cvMode === "custom" && <EditText label={t("aboutEditor.cvUrl")} value={actions.cvUrl ?? header.cvUrl} onChange={(cvUrl) => patchActions({ cvUrl })} />}
            <EditText label={t("aboutEditor.cvLabel")} value={actions.cvLabel} onChange={(cvLabel) => patchActions({ cvLabel: cvLabel || undefined })} />
            <EditText label={t("aboutEditor.contactUrl")} value={actions.contactUrl} onChange={(contactUrl) => patchActions({ contactUrl: contactUrl || undefined })} />
            <EditText label={t("aboutEditor.contactLabel")} value={actions.contactLabel} onChange={(contactLabel) => patchActions({ contactLabel: contactLabel || undefined })} />
            <Label className="py-2 text-xs">
              <input type="checkbox" checked={actions.contactVisible !== false} onChange={(event) => patchActions({ contactVisible: event.target.checked })} />
              {t("aboutEditor.contactVisible")}
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">{t("aboutEditor.inheritActions")}</p>
        </section>

        {locale === "en" && <section className="space-y-3 rounded-lg border bg-muted/15 p-4">
          <h3 className="text-sm font-semibold">{t("aboutEditor.seo")}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <EditText label={t("aboutEditor.seoTitle")} value={seo.title} onChange={(title) => patchSeo({ title })} />
            <EditText label={t("aboutEditor.seoImage")} value={seo.image} onChange={(image) => patchSeo({ image })} />
            <EditText label={t("aboutEditor.seoDescription")} value={seo.description} multiline onChange={(description) => patchSeo({ description })} />
          </div>
        </section>}

        {sectionOrder.map((section, position) => {
          const settings = sections?.[section]
          return (
            <section key={section} className="space-y-4 rounded-lg border bg-muted/15 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{t("aboutEditor." + section)}</h3>
                <div className="flex items-center gap-2">
                  <Label className="text-xs">
                    <input type="checkbox" checked={settings?.visible !== false} onChange={(event) => patchSection(section, { visible: event.target.checked })} />
                    {t("aboutEditor.visible")}
                  </Label>
                  <OrderButtons position={position} length={sectionOrder.length} onMove={(step) => patch({ sectionOrder: move(sectionOrder, position, step) })} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <EditText label={t("aboutEditor.eyebrow")} value={settings?.eyebrow} onChange={(eyebrow) => patchSection(section, { eyebrow })} />
                <EditText label={t("aboutEditor.title")} value={settings?.title} onChange={(title) => patchSection(section, { title })} />
                <EditText label={t("aboutEditor.subtitle")} value={settings?.subtitle} multiline onChange={(subtitle) => patchSection(section, { subtitle })} />
                {section === "experience" && (
                  <EditText label={t("aboutEditor.currentLabel")} value={settings?.currentLabel} onChange={(currentLabel) => patchSection(section, { currentLabel })} />
                )}
              </div>
              {entryEditors[section]}
            </section>
          )
        })}

        <div className="flex justify-end">
          <Button type="submit">
            {saving ? <IconLoader2 className="animate-spin" /> : <IconCheck />}
            {t("aboutEditor.save", { locale: locale.toUpperCase() })}
          </Button>
        </div>
      </fieldset>
    </form>
  )
}
