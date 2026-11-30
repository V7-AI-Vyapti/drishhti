"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { goalLabel, kindLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatPhone } from "@/lib/phone";
import { useSession } from "@/lib/use-session";
import {
  findWorkerByPhone,
  listDependents,
  listWorkerAssessments,
  loadWorkerCareer,
  parsePsychometricAnswers,
  type WorkerRecord,
  type WorkerScreen,
} from "@/lib/vridhi-api";

const emptyScreen: WorkerScreen = {
  experiences: [],
  qualifications: [],
  goal: null,
  gaps: [],
  pathways: [],
  dependents: [],
};

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      worker: WorkerRecord | null;
      phone: string;
      screen: WorkerScreen;
      testDone: boolean;
    };

export function WorkerDashboard() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/dashboard");
  const [data, setData] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (session.status === "out") router.replace("/login");
    if (session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    let cancelled = false;
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        const [career, dependents, assessments] = worker
          ? await Promise.all([
              loadWorkerCareer(worker.worker_id),
              listDependents(worker.worker_id),
              listWorkerAssessments(worker.worker_id),
            ])
          : [null, [], []];
        const screen: WorkerScreen = career
          ? {
              experiences: [],
              qualifications: [],
              goal: career.goals[0] ?? null,
              gaps: career.gaps,
              pathways: career.pathways,
              dependents,
            }
          : emptyScreen;
        const testDone =
          career?.assessment != null ||
          assessments.some((row) => parsePsychometricAnswers(row.answers) != null);
        if (!cancelled) {
          setData({ status: "ready", worker, phone: session.phone, screen, testDone });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setData({
            status: "error",
            message: error instanceof Error ? error.message : t.dashErrorTitle,
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [session, t.dashErrorTitle]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {data.status === "loading" || session.status === "loading" ? (
          <p className="text-sm text-muted">{t.dashLoading}</p>
        ) : null}

        {data.status === "error" ? (
          <Panel>
            <h1 className="font-display text-2xl font-bold">{t.dashErrorTitle}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{data.message}</p>
            <button
              type="button"
              onClick={logout}
              className="mt-6 rounded-full border border-border px-4 py-2 text-sm font-semibold"
            >
              {t.dashLogout}
            </button>
          </Panel>
        ) : null}

        {data.status === "ready" && !data.worker ? (
          <Panel>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
              {t.dashEyebrow}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold">{t.dashNotFoundTitle}</h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              {t.dashNotFoundBody} {formatPhone(data.phone)}
            </p>
            <button
              type="button"
              onClick={logout}
              className="mt-6 rounded-full border border-border px-4 py-2 text-sm font-semibold"
            >
              {t.dashLogout}
            </button>
          </Panel>
        ) : null}

        {data.status === "ready" && data.worker ? (
          <WorkerView
            worker={data.worker}
            screen={data.screen}
            testDone={data.testDone}
            t={t}
          />
        ) : null}
      </div>
    </div>
  );
}

function WorkerView({
  worker,
  screen,
  testDone,
  t,
}: {
  worker: WorkerRecord;
  screen: WorkerScreen;
  testDone: boolean;
  t: Dictionary;
}) {
  const name = worker.full_name ?? t.fieldName;
  const location = [worker.city, worker.district, worker.state, worker.pin_code]
    .filter(Boolean)
    .join(", ");
  const training = [worker.last_training, worker.last_training_year]
    .filter((part) => part != null && String(part).length > 0)
    .join(" · ");
  const employer = [worker.employer_name, worker.employer_code].filter(Boolean).join(" · ");
  const experience =
    worker.experience_years == null ? null : `${worker.experience_years} ${t.fieldYears}`;

  const facts: Array<[string, string | null]> = [
    [t.fieldSdms, worker.sdms_id],
    [t.fieldPhone, worker.phone ? formatPhone(worker.phone) : null],
    [t.fieldGender, worker.gender],
    [t.fieldAge, worker.age == null ? null : String(worker.age)],
    [t.fieldDob, worker.date_of_birth],
    [t.fieldEmail, worker.email],
    [t.fieldLocation, location || null],
    [t.fieldLanguages, worker.languages],
    [t.fieldSector, worker.sector],
    [t.fieldTrade, worker.skill],
    [t.fieldJobRole, worker.job_role],
    [t.fieldNsqf, worker.nsqf_level == null ? null : String(worker.nsqf_level)],
    [t.fieldStatus, worker.employment_status],
    [t.fieldEmployer, employer || null],
    [t.fieldExperience, experience],
    [t.fieldQualification, worker.highest_qualification],
    [t.fieldTraining, training || null],
    [t.fieldCertification, worker.certification_status],
  ];

  return (
    <div className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
            {t.dashEyebrow}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {t.dashWelcome}, {name}
          </h1>
          <p className="mt-2 max-w-xl text-base text-muted">{t.dashBody}</p>
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat label={t.dashGoal} value={goalLabel(t, screen.goal?.goal ?? null)} />
        <Stat
          label={t.dashPathway}
          value={screen.pathways[0]?.title ?? t.dashNoPathway}
        />
        <Stat label={t.dashDependents} value={String(screen.dependents.length)} />
      </div>
      {screen.pathways[0] ? (
        <p className="mt-3 text-sm text-muted">
          {kindLabel(t, screen.pathways[0].pathway_kind)}
          {experience ? ` · ${experience}` : ""}
        </p>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <section className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">{t.dashDetailsTitle}</h2>
              <p className="mt-1 text-sm text-muted">
                {worker.job_role ?? worker.skill ?? `WK-${worker.worker_id}`}
              </p>
            </div>
            {worker.certification_status ? (
              <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                {worker.certification_status}
              </span>
            ) : null}
          </div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  {label}
                </dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">{value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="grid gap-6">
          {testDone ? null : (
            <section className="bg-brand-panel rounded-3xl p-6 text-white shadow-[var(--card-shadow)] sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                WK-{worker.worker_id}
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold">{t.dashTestTitle}</h2>
              <p className="mt-3 text-sm leading-6 text-white/85">{t.dashTestBody}</p>
              <Link
                href="/vacancies"
                className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#1d4ed8] transition hover:bg-[#eff6ff]"
              >
                {t.dashTestCta} →
              </Link>
            </section>
          )}
          <section className="bg-brand-panel rounded-3xl p-6 text-white shadow-[var(--card-shadow)] sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
              WK-{worker.worker_id}
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold">{t.dashPassportTitle}</h2>
            <p className="mt-3 text-sm leading-6 text-white/85">{t.dashPassportBody}</p>
            <Link
              href="/passport"
              className="mt-6 inline-flex rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#1d4ed8] transition hover:bg-[#eff6ff]"
            >
              {t.dashOpenPassport} →
            </Link>
          </section>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <JourneyLink href="/vacancies" title={t.navVacancy} />
        <JourneyLink href="/pathway" title={t.navWorkerPathway} />
        <JourneyLink href="/dependent-pathways" title={t.navDependentPathway} />
      </div>
    </div>
  );
}

function JourneyLink({ href, title }: { href: string; title: string }) {
  return (
    <Link
      href={href}
      className="rounded-2xl border border-border bg-surface px-4 py-4 text-sm font-semibold shadow-[var(--card-shadow)] transition hover:-translate-y-0.5"
    >
      {title} →
    </Link>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-[var(--card-shadow)]">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 truncate font-display text-lg font-bold">{value}</p>
    </div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
      {children}
    </div>
  );
}
