"use client";

import { useLanguage } from "@/lib/i18n/context";
import { useTheme } from "@/lib/theme/context";

export function ThemeToggle({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const onDarkChrome = variant === "dark";
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? t.themeToLight : t.themeToDark}
      title={isDark ? t.themeToLight : t.themeToDark}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition ${
        onDarkChrome
          ? "border border-white/20 bg-white/10 text-white hover:bg-white/18"
          : "border border-border/80 bg-surface text-foreground shadow-sm hover:bg-surface-muted"
      }`}
    >
      {isDark ? (
        <SunIcon className="h-4 w-4" />
      ) : (
        <MoonIcon className="h-4 w-4" />
      )}
    </button>
  );
}

function SunIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function MoonIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M21 14.5A8.5 8.5 0 0 1 9.5 3 7 7 0 1 0 21 14.5z" />
    </svg>
  );
}
