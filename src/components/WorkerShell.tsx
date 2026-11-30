"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";

type NavIconName =
  | "dashboard"
  | "passport"
  | "vacancy"
  | "dependents"
  | "workerPathway"
  | "dependentPathway"
  | "counsellor";

type NavLinkItem = {
  href: string;
  label: keyof Dictionary;
  icon: NavIconName;
  active: (pathname: string) => boolean;
};

type NavEntry =
  | ({ kind: "link" } & NavLinkItem)
  | {
      kind: "group";
      label: keyof Dictionary;
      items: NavLinkItem[];
    };

const NAV: NavEntry[] = [
  {
    kind: "link",
    href: "/dashboard",
    label: "navDashboard",
    icon: "dashboard",
    active: (pathname) => pathname === "/dashboard",
  },
  {
    kind: "link",
    href: "/passport",
    label: "navPassport",
    icon: "passport",
    active: (pathname) => pathname.startsWith("/passport"),
  },
  {
    kind: "link",
    href: "/vacancies",
    label: "navVacancy",
    icon: "vacancy",
    active: (pathname) => pathname.startsWith("/vacancies") || pathname.startsWith("/gap"),
  },
  {
    kind: "link",
    href: "/pathway",
    label: "navWorkerPathway",
    icon: "workerPathway",
    active: (pathname) => pathname === "/pathway",
  },
  {
    kind: "group",
    label: "navDependentsGroup",
    items: [
      {
        href: "/dependents",
        label: "navDependents",
        icon: "dependents",
        active: (pathname) => pathname.startsWith("/dependents"),
      },
      {
        href: "/dependent-pathways",
        label: "navDependentPathway",
        icon: "dependentPathway",
        active: (pathname) => pathname.startsWith("/dependent-pathways"),
      },
    ],
  },
  {
    kind: "link",
    href: "/counsellors",
    label: "navCounsellor",
    icon: "counsellor",
    active: (pathname) => pathname.startsWith("/counsellors"),
  },
];

export function WorkerShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <Suspense fallback={<WorkerNavFallback />}>
        <WorkerNav />
      </Suspense>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

function WorkerNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession(pathname);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <aside className="flex flex-col border-b border-border bg-sidebar lg:sticky lg:top-[4.25rem] lg:h-[calc(100dvh-4.25rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
        <p className="hidden px-5 pt-6 text-xs font-semibold tracking-[0.16em] text-muted uppercase lg:block">
          {t.navMenu}
        </p>
        <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-y-auto lg:px-3 lg:py-4">
          {NAV.map((entry) =>
            entry.kind === "link" ? (
              <NavLink key={entry.href} item={entry} pathname={pathname} label={t[entry.label]} />
            ) : (
              <div key={entry.label} className="flex shrink-0 gap-1 lg:mt-1 lg:flex-col lg:gap-0.5">
                <p className="hidden px-3 pt-2 pb-1 text-[11px] font-semibold tracking-[0.14em] text-muted uppercase lg:block">
                  {t[entry.label]}
                </p>
                <div className="flex gap-1 lg:ml-2 lg:flex-col lg:gap-0.5 lg:border-l lg:border-border lg:pl-1">
                  {entry.items.map((item) => (
                    <NavLink key={item.href} item={item} pathname={pathname} label={t[item.label]} />
                  ))}
                </div>
              </div>
            ),
          )}
        </nav>
        {session.status === "in" ? (
          <div className="mt-auto border-t border-border px-3 py-3">
            <button
              type="button"
              onClick={logout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground transition hover:bg-surface-muted"
            >
              <LogoutIcon />
              {t.headerLogout}
            </button>
          </div>
        ) : null}
    </aside>
  );
}

function WorkerNavFallback() {
  return (
    <aside className="border-b border-border bg-sidebar lg:sticky lg:top-[4.25rem] lg:h-[calc(100dvh-4.25rem)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0" />
  );
}

function NavLink({
  item,
  pathname,
  label,
}: {
  item: NavLinkItem;
  pathname: string;
  label: string;
}) {
  const active = item.active(pathname);
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
        active ? "bg-nav-active text-primary" : "text-foreground hover:bg-surface-muted"
      }`}
    >
      <NavIcon name={item.icon} />
      {label}
    </Link>
  );
}

function LogoutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      aria-hidden
    >
      <path d="M9 6V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-1" strokeLinejoin="round" />
      <path d="M13 12H3m0 0 3-3M3 12l3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function NavIcon({ name }: { name: NavIconName }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "h-4 w-4 shrink-0",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    "aria-hidden": true as const,
  };

  if (name === "dashboard") {
    return (
      <svg {...common}>
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "passport") {
    return (
      <svg {...common}>
        <rect x="5" y="3" width="14" height="18" rx="2" />
        <circle cx="12" cy="10" r="2.2" />
        <path d="M8.5 16.5c.7-1.4 1.9-2.1 3.5-2.1s2.8.7 3.5 2.1" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "vacancy") {
    return (
      <svg {...common}>
        <path d="M8 7V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1" strokeLinecap="round" />
        <rect x="3.5" y="7" width="17" height="13" rx="2" />
        <path d="M3.5 12h17" />
      </svg>
    );
  }
  if (name === "workerPathway") {
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="2.1" />
        <circle cx="18" cy="18" r="2.1" />
        <path d="M8 7.2h5.2a3.2 3.2 0 0 1 3.2 3.2v1.2a3.2 3.2 0 0 0 3.2 3.2H18" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "dependentPathway") {
    return (
      <svg {...common}>
        <circle cx="8" cy="7" r="1.8" />
        <circle cx="15.5" cy="7.5" r="1.5" />
        <path d="M5.2 13.2c.4-1.6 1.6-2.4 2.8-2.4s2.4.8 2.8 2.4" strokeLinecap="round" />
        <path d="M13.2 13c.3-1.3 1.3-2 2.3-2s2 .7 2.3 2" strokeLinecap="round" />
        <path d="M5 18.5h14M7 18.5c1.2-1.4 2.4-2 5-2s3.8.6 5 2" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "counsellor") {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="2.4" />
        <path d="M7.5 18.5c.6-2.2 2.3-3.5 4.5-3.5s3.9 1.3 4.5 3.5" strokeLinecap="round" />
        <path d="M5 11.5a3.2 3.2 0 0 1 0-3.2M19 8.3a3.2 3.2 0 0 1 0 3.2" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="8" cy="9" r="2" />
      <circle cx="16" cy="9" r="2" />
      <path d="M4.5 18c.4-2 1.8-3 3.5-3s3.1 1 3.5 3M12.5 18c.4-2 1.8-3 3.5-3s3.1 1 3.5 3" strokeLinecap="round" />
    </svg>
  );
}
