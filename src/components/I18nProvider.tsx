"use client";

import { usePathname } from "next/navigation";
import { DashboardShellSkeleton } from "@/components/modules/shared/loading-skeletons";
import { FullScreenLoader } from "@/components/ui/full-screen-loader";

import "@/lib/i18n"; // initializes i18next once
import { useEffect, useSyncExternalStore } from "react";
import { I18nextProvider } from "react-i18next";
import i18n, { LOCALES, type Locale, DEFAULT_LOCALE } from "@/lib/i18n";

const emptySubscribe = () => () => {};

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function syncHtmlLang(lng?: string) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = lng === "bn" ? "bn" : "en";
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const isMounted = useMounted();
  const pathname = usePathname();

  useEffect(() => {
    syncHtmlLang(i18n.language);
    i18n.on("languageChanged", syncHtmlLang);
    return () => {
      i18n.off("languageChanged", syncHtmlLang);
    };
  }, []);

  if (!isMounted) return pathname.startsWith("/dashboard") ? <DashboardShellSkeleton /> : <FullScreenLoader />;

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}

/**
 * Hook to get and set current locale, persists to localStorage and syncs `<html lang>`.
 */
export function useLocale() {
  const locale = useSyncExternalStore(
    (notify) => {
      i18n.on("languageChanged", notify);
      return () => {
        i18n.off("languageChanged", notify);
      };
    },
    () => (i18n.language === "bn" ? "bn" : "en"),
    () => DEFAULT_LOCALE,
  );

  const changeLocale = (newLocale: Locale) => {
    i18n.changeLanguage(newLocale);
    localStorage.setItem("locale", newLocale);
    syncHtmlLang(newLocale);
  };

  return { locale, changeLocale, locales: LOCALES };
}
