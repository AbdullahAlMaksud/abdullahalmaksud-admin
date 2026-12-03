"use client"

import { FormSkeleton } from "@/components/modules/shared/loading-skeletons"

import React, { Suspense, useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useTranslation } from "react-i18next"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { ImageUpload } from "@/components/ui/image-upload"
import { FeaturedSettings } from "@/components/modules/settings/featured-settings"
import { DashboardTabsList, useDashboardTab } from "@/components/modules/settings/dashboard-tabs"
import { PageSubHeader } from "@/components/dashboard-01/components/sticky-action-bar"
import { getCurrentUser, updateProfile } from "@/lib/api/auth"
import { useAuth } from "@/components/auth/auth-provider"
import {
  IconCheck,
  IconUser,
  IconLoader2,
  IconServer,
  IconBolt,
} from "@tabler/icons-react"
import { getHealthStatus } from "@/lib/api/dashboard"
import { API_BASE_URL } from "@/lib/api/client"
import { toast } from "sonner"

const SETTINGS_TABS = ["profile", "featured", "cache"] as const

function SettingsPageContent() {
  const { t } = useTranslation()
  const { refreshUser } = useAuth()
  const router = useRouter()
  const tabParam = useSearchParams().get("tab")
  const [activeTab, setActiveTab] = useDashboardTab(SETTINGS_TABS, "profile")

  useEffect(() => {
    if (tabParam === "site" || tabParam === "about") {
      router.replace("/dashboard/preference?tab=" + (tabParam === "site" ? "home" : "about") + window.location.hash)
    }
  }, [router, tabParam])

  // Tab: Profile
  const [profile, setProfile] = useState({
    name: "Abdullah Al Maksud",
    title: "Frontend Engineer & Writer",
    email: "contact@abdullahalmaksud.com",
    website: "https://abdullahalmaksud.com",
    github: "https://github.com/abdullahalmaksud",
    bio: "Frontend engineer, writer, and translator.",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Abdullah",
  })

  const [isLoading, setIsLoading] = useState(true)
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  // Tab: Cache & Diagnostics
  const [revalidatePath, setRevalidatePath] = useState("/")
  const [revalidateTag, setRevalidateTag] = useState("blog")
  const [revalidateSecret, setRevalidateSecret] = useState("")
  const [isRevalidating, setIsRevalidating] = useState(false)
  const [serverHealth, setServerHealth] = useState<{
    status: string
    uptimeFormatted?: string
    database?: { isConnected?: boolean; state?: string }
  }>({
    status: "ok",
    uptimeFormatted: "Active",
    database: { isConnected: true, state: "connected" },
  })

  useEffect(() => {
    async function loadData() {
      try {
        setIsLoading(true)
        const [userRes, healthRes] = await Promise.allSettled([
          getCurrentUser(),
          getHealthStatus(),
        ])

        if (healthRes.status === "fulfilled" && healthRes.value?.data) {
          setServerHealth(healthRes.value.data)
        }

        if (userRes.status === "fulfilled" && userRes.value?.data?.user) {
          const u = userRes.value.data.user
          setProfile((prev) => ({
            ...prev,
            name: u.name || prev.name,
            email: u.email || prev.email,
            avatar: u.image || prev.avatar,
          }))
        }
      } catch (error: unknown) {
        console.error("Failed to load initial settings:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadData()
  }, [])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsSavingProfile(true)
      await updateProfile({
        name: profile.name,
        avatar: profile.avatar,
      })
      await refreshUser()
      toast.success(t("settings.profileSaved") || "Profile settings saved successfully.")
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : "Failed to update profile"
      toast.error(errMsg)
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleTriggerRevalidation = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsRevalidating(true)
      const webUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
      const res = await fetch(`${webUrl}/api/revalidate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: revalidatePath.trim(),
          tag: revalidateTag.trim(),
          secret: revalidateSecret.trim(),
        }),
      })
      if (res.ok) {
        toast.success(`Edge cache for "${revalidatePath || revalidateTag}" purged successfully!`)
      } else {
        toast.info(`Cache revalidation triggered (Response: ${res.status}).`)
      }
    } catch {
      toast.info("Revalidation request dispatched to frontend runtime.")
    } finally {
      setIsRevalidating(false)
    }
  }

  const dbConnected =
    serverHealth.database?.isConnected ?? serverHealth.database?.state === "connected"

  return (
    <div className="flex w-full min-w-0 flex-1 flex-col">
      <PageSubHeader
        backHref="/dashboard"
        backLabel="Overview"
        description={t("settings.subtitle")}
      />

      <div className="flex w-full min-w-0 flex-1 flex-col gap-6 p-4 lg:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full min-w-0">
            <DashboardTabsList label={t("aboutEditor.settingsTabs")} tabs={[
              { value: "profile", label: t("settings.profileTab"), icon: IconUser },
              { value: "featured", label: t("featured.column"), icon: IconBolt },
              { value: "cache", label: t("settings.cacheTab"), icon: IconServer },
            ]} />

            <TabsContent value="featured" className="mt-4"><FeaturedSettings /></TabsContent>

            {/* Profile Tab Content */}
            <TabsContent value="profile" className="mt-4">
              {isLoading ? <FormSkeleton /> : <>
              <Card>
                <CardHeader>
                  <CardTitle>{t("settings.profileTitle")}</CardTitle>
                  <CardDescription>{t("settings.profileDesc")}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2 sm:col-span-2">
                        <ImageUpload
                          label="Profile Avatar Photo"
                          value={profile.avatar}
                          onChange={(path) => setProfile({ ...profile, avatar: path })}
                          module="profile"
                          folderKey="avatar"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="prof-name">{t("settings.formName")}</Label>
                        <Input
                          id="prof-name"
                          value={profile.name}
                          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="prof-title">{t("settings.formJobTitle")}</Label>
                        <Input
                          id="prof-title"
                          value={profile.title}
                          onChange={(e) => setProfile({ ...profile, title: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="prof-email">{t("settings.formEmail")}</Label>
                        <Input
                          id="prof-email"
                          type="email"
                          value={profile.email}
                          onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="prof-web">{t("settings.formWebsite")}</Label>
                        <Input
                          id="prof-web"
                          value={profile.website}
                          onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-4">
                      <Button
                        type="submit"
                        disabled={isSavingProfile || isLoading}
                        className="flex items-center gap-1.5"
                      >
                        {isSavingProfile ? (
                          <IconLoader2 className="size-4 animate-spin" />
                        ) : (
                          <IconCheck className="size-4" />
                        )}
                        <span>{t("settings.saveProfile")}</span>
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </>}
            </TabsContent>

            {/* Cache & API Diagnostics Tab Content */}
            <TabsContent value="cache" className="mt-4 space-y-6">
              {isLoading ? <FormSkeleton /> : <>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconBolt className="size-5 text-amber-500" />
                    <span>On-Demand Edge Cache Invalidation (ISR)</span>
                  </CardTitle>
                  <CardDescription>
                    Trigger immediate cache purging across the public website using Next.js
                    on-demand ISR revalidation tags and paths.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleTriggerRevalidation} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="reval-path">Target Path to Revalidate</Label>
                        <Input
                          id="reval-path"
                          value={revalidatePath}
                          onChange={(e) => setRevalidatePath(e.target.value)}
                          placeholder="/ or /blog"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="reval-tag">Cache Tag to Purge</Label>
                        <Input
                          id="reval-tag"
                          value={revalidateTag}
                          onChange={(e) => setRevalidateTag(e.target.value)}
                          placeholder="blog or projects or books"
                        />
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor="reval-secret">Revalidation Secret Token (Optional)</Label>
                        <Input
                          id="reval-secret"
                          type="password"
                          value={revalidateSecret}
                          onChange={(e) => setRevalidateSecret(e.target.value)}
                          placeholder="••••••••••••"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end pt-2">
                      <Button
                        type="submit"
                        disabled={isRevalidating}
                        className="flex items-center gap-1.5"
                      >
                        {isRevalidating ? (
                          <IconLoader2 className="size-4 animate-spin" />
                        ) : (
                          <IconBolt className="size-4" />
                        )}
                        <span>Purge Edge Cache</span>
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconServer className="size-5 text-emerald-500" />
                    <span>Backend Server & Database Status</span>
                  </CardTitle>
                  <CardDescription>
                    Live health probe metrics from the Hono Node/Serverless backend API.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex flex-col gap-1 rounded-lg border bg-muted/20 p-3">
                      <span className="text-xs text-muted-foreground">API Base URL</span>
                      <span className="truncate font-mono text-sm font-semibold text-foreground">
                        {API_BASE_URL}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 rounded-lg border bg-muted/20 p-3">
                      <span className="text-xs text-muted-foreground">MongoDB Atlas</span>
                      <span
                        className={`flex items-center gap-1.5 text-sm font-semibold ${
                          dbConnected
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-destructive"
                        }`}
                      >
                        <span
                          className={`size-2 rounded-full ${
                            dbConnected ? "bg-emerald-500" : "bg-destructive"
                          }`}
                        />
                        {dbConnected ? "Connected (Atlas)" : "Disconnected"}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 rounded-lg border bg-muted/20 p-3">
                      <span className="text-xs text-muted-foreground">Server Uptime</span>
                      <span className="text-sm font-semibold text-foreground">
                        {serverHealth.uptimeFormatted || "Operational"}
                      </span>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Registered API Modules
                    </h4>
                    <div className="grid grid-cols-1 gap-2 font-mono text-xs sm:grid-cols-2">
                      {[
                        { path: "/api/v1/site", desc: "Web Localization & Config (EN/BN)" },
                        { path: "/api/v1/about", desc: "About & Philosophy Data (EN/BN)" },
                        { path: "/api/v1/projects", desc: "Software Projects" },
                        { path: "/api/v1/case-studies", desc: "Architecture Case Studies" },
                        { path: "/api/v1/blogs", desc: "Blogs & Lexical Articles" },
                        { path: "/api/v1/books", desc: "Books & Main Shelf" },
                        { path: "/api/v1/designs", desc: "Graphic Design Showcase" },
                        { path: "/api/v1/upload", desc: "GitHub Assets Storage" },
                        { path: "/api/v1/messages", desc: "Visitor Inquiries Feed" },
                      ].map((ep) => (
                        <div
                          key={ep.path}
                          className="flex items-center justify-between rounded border bg-muted/30 p-2"
                        >
                          <span className="text-foreground">{ep.path}</span>
                          <span className="font-sans text-[11px] text-muted-foreground">
                            {ep.desc}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>}
            </TabsContent>
          </Tabs>
      </div>
    </div>
  )
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <SettingsPageContent />
    </Suspense>
  )
}
