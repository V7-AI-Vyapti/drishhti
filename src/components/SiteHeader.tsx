"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLanguage } from "@/lib/i18n/context";

export function SiteHeader() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [overHero, setOverHero] = useState(onHome);

  useEffect(() => {
    if (!onHome) {
      setOverHero(false);
      return;
    }

    const update = () => {
      setOverHero(window.scrollY < window.innerHeight * 0.55);
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [onHome]);

  const onLightHero = onHome && overHero;

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 ${
        onLightHero
          ? "border-b border-slate-200/70 bg-white/65 backdrop-blur-xl"
          : "border-b border-border bg-surface/90 backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <span
            className="bg-brand flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white"
          >
            वृ
          </span>
          <div className="min-w-0 leading-tight">
            <p
              className={`truncate font-display text-lg font-bold tracking-tight transition-colors ${
                onLightHero ? "text-slate-900" : "text-foreground"
              }`}
            >
              {t.brand}
            </p>
            <p
              className={`truncate text-[11px] transition-colors ${
                onLightHero ? "text-slate-500" : "text-muted"
              }`}
            >
              {t.brandTagline}
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle variant="light" />
          <LanguageSwitcher variant="light" />
          {onHome ? (
            <Link
              href="/login"
              className="bg-brand rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
            >
              {t.headerLogin}
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
