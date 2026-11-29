"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { LanguageProvider } from "@/lib/i18n/context";
import { ThemeProvider } from "@/lib/theme/context";
import { SiteHeader } from "@/components/SiteHeader";
import { isWorkerArea, WorkerShell } from "@/components/WorkerShell";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <Frame>{children}</Frame>
      </LanguageProvider>
    </ThemeProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const worker = isWorkerArea(pathname);

  return (
    <div className="flex min-h-full flex-col">
      <Suspense fallback={null}>
        <SiteHeader />
      </Suspense>
      {worker ? (
        <WorkerShell>{children}</WorkerShell>
      ) : (
        <main className="w-full flex-1">{children}</main>
      )}
    </div>
  );
}
