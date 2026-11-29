"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LOCALES, type Locale } from "@/lib/i18n/dictionaries";
import { useLanguage } from "@/lib/i18n/context";

export function LanguageSwitcher({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const { locale, setLocale, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  const inverted = variant === "dark";
  const current = LOCALES.find((item) => item.code === locale) ?? LOCALES[0];

  useEffect(() => {
    if (!open) return;

    const activeIndex = LOCALES.findIndex((item) => item.code === locale);
    itemRefs.current[Math.max(activeIndex, 0)]?.focus();

    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePress);
    };
  }, [open, locale]);

  const closeAndRefocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const choose = (code: Locale) => {
    setLocale(code);
    closeAndRefocus();
  };

  const onMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter(
      (item): item is HTMLButtonElement => item !== null,
    );
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    let next: number | null = null;

    switch (event.key) {
      case "ArrowDown":
        next = (index + 1) % items.length;
        break;
      case "ArrowUp":
        next = (index - 1 + items.length) % items.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = items.length - 1;
        break;
      case "Escape":
        event.preventDefault();
        closeAndRefocus();
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
        return;
    }

    event.preventDefault();
    items[next]?.focus();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${t.languageLabel}: ${current.nativeLabel}`}
        className={`inline-flex h-10 items-center gap-1.5 rounded-full pr-2.5 pl-3.5 text-sm sm:pl-3 font-semibold transition ${
          inverted
            ? "border border-white/20 bg-white/10 text-white backdrop-blur-md hover:bg-white/18"
            : "border border-border/80 bg-surface text-foreground shadow-sm hover:bg-surface-muted"
        }`}
      >
        {/* The header is tight on phones; the label alone says enough there */}
        <GlobeIcon className="hidden h-4 w-4 shrink-0 opacity-80 sm:block" />
        <span lang={current.code}>{current.nativeLabel}</span>
        <ChevronIcon
          className={`h-4 w-4 shrink-0 opacity-70 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={t.languageLabel}
          onKeyDown={onMenuKeyDown}
          className="animate-menu-in absolute top-full right-0 z-50 mt-2 max-h-[min(22rem,calc(100dvh-6rem))] w-56 overflow-y-auto rounded-2xl border border-border bg-surface-elevated p-1.5 text-foreground shadow-[var(--card-shadow)]"
        >
          {LOCALES.map((item, i) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                ref={(node) => {
                  itemRefs.current[i] = node;
                }}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => choose(item.code)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                  active
                    ? "bg-nav-active text-nav-active-text"
                    : "hover:bg-surface-muted focus-visible:bg-surface-muted"
                }`}
              >
                <span className="min-w-0 flex-1 leading-tight">
                  <span lang={item.code} className="block text-base font-semibold">
                    {item.nativeLabel}
                  </span>
                  {item.label !== item.nativeLabel && (
                    <span
                      lang="en"
                      className={`mt-0.5 block text-xs font-medium ${
                        active ? "opacity-75" : "text-muted"
                      }`}
                    >
                      {item.label}
                    </span>
                  )}
                </span>
                {active && <CheckIcon className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function GlobeIcon({ className = "" }: { className?: string }) {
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
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </svg>
  );
}

function ChevronIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}
