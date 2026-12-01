"use client";

import { Settings } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslation } from "react-i18next";
import { useLocale } from "@/components/I18nProvider";
import {
  useAdminFont,
  type AdminFont,
} from "@/components/admin-appearance-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function AppearanceSettings() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const { font, setFont } = useAdminFont();
  const { locale, changeLocale } = useLocale();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-8"
          aria-label={t("appearance.title")}
          title={t("appearance.title")}
        >
          <Settings className="size-4" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-none sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("appearance.title")}</DialogTitle>
          <DialogDescription>{t("appearance.description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-5 py-2">
          <div className="space-y-2">
            <Label htmlFor="admin-theme">{t("appearance.theme")}</Label>
            <Select value={theme || "light"} onValueChange={setTheme}>
              <SelectTrigger id="admin-theme" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["light", "dark", "system"].map((value) => (
                  <SelectItem key={value} value={value}>
                    {t("appearance." + value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-font">{t("appearance.font")}</Label>
            <Select
              value={font}
              onValueChange={(value) => setFont(value as AdminFont)}
            >
              <SelectTrigger id="admin-font" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["auto", "purno", "geist", "system"].map((value) => (
                  <SelectItem key={value} value={value}>
                    {t("appearance.font_" + value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-language">{t("appearance.language")}</Label>
            <Select
              value={locale}
              onValueChange={(value) => changeLocale(value as "bn" | "en")}
            >
              <SelectTrigger id="admin-language" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bn">{t("contentWorkflow.bn")}</SelectItem>
                <SelectItem value="en">{t("contentWorkflow.en")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="text-sm text-muted-foreground">
            {t("appearance.preview")}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
