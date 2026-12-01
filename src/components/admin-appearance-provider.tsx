"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { ThemeProvider } from "next-themes";

export type AdminFont = "auto" | "purno" | "geist" | "system";
const FontContext = createContext<{
  font: AdminFont;
  setFont: (font: AdminFont) => void;
}>({ font: "auto", setFont: () => {} });

export function AdminAppearanceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [font, updateFont] = useState<AdminFont>(() => {
    const stored =
      typeof window !== "undefined" ? localStorage.getItem("admin-font") : null;
    return stored && ["auto", "purno", "geist", "system"].includes(stored)
      ? (stored as AdminFont)
      : "auto";
  });
  useEffect(() => {
    document.documentElement.dataset.adminFont = font;
  }, [font]);
  const setFont = (next: AdminFont) => {
    updateFont(next);
    localStorage.setItem("admin-font", next);
    document.documentElement.dataset.adminFont = next;
  };
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      storageKey="admin-theme"
      disableTransitionOnChange
    >
      <FontContext.Provider value={{ font, setFont }}>
        {children}
      </FontContext.Provider>
    </ThemeProvider>
  );
}

export const useAdminFont = () => useContext(FontContext);
