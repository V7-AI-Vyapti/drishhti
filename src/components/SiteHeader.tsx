"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useLanguage } from "@/lib/i18n/context";
import { useSession } from "@/lib/use-session";

export function SiteHeader() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const session = useSession(pathname);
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

  const inverted = onHome && overHero;

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-300 ${
        inverted
          ? "border-b border-white/10 bg-[#0b1120]/35 backdrop-blur-xl"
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
                inverted ? "text-white" : "text-foreground"
              }`}
            >
              {t.brand}
            </p>
            <p
              className={`truncate text-[11px] transition-colors ${
                inverted ? "text-white/65" : "text-muted"
              }`}
            >
              {t.brandTagline}
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <ThemeToggle variant={inverted ? "dark" : "light"} />
          <LanguageSwitcher variant={inverted ? "dark" : "light"} />
          {session.status === "in" ? null : (
            <Link
              href="/login"
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                inverted
                  ? "bg-white text-[#1d4ed8] hover:bg-[#eff6ff]"
                  : "bg-brand text-white hover:brightness-110"
              }`}
            >
              {t.headerLogin}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
