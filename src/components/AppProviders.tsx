"use client";

import { Suspense, type ReactNode } from "react";
import { LanguageProvider } from "@/lib/i18n/context";
import { ThemeProvider } from "@/lib/theme/context";
import { SiteHeader } from "@/components/SiteHeader";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <div className="flex min-h-full flex-col">
          <Suspense
            fallback={
              <div className="h-[4.25rem] border-b border-border bg-surface/90" />
            }
          >
            <SiteHeader />
          </Suspense>
          {children}
        </div>
      </LanguageProvider>
    </ThemeProvider>
  );
}
