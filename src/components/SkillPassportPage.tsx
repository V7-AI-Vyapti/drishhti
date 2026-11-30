"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";
import {
  ensureSkillPassport,
  findWorkerByPhone,
  listExperience,
  listQualifications,
  loadWorkerCareer,
  type ExperienceRecord,
  type QualificationRecord,
  type SkillPassportRecord,
  type WorkerRecord,
} from "@/lib/vridhi-api";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      worker: WorkerRecord | null;
      passport: SkillPassportRecord | null;
      experiences: ExperienceRecord[];
      qualifications: QualificationRecord[];
    };

export function SkillPassportPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/passport");
  const [data, setData] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (session.status === "out") router.replace("/login");
    if (session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    const signal = { cancelled: false };
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        if (!worker) {
          if (!signal.cancelled) {
            setData({
              status: "ready",
              worker: null,
              passport: null,
              experiences: [],
              qualifications: [],
            });
          }
          return;
        }
        const [career, experiences, qualifications] = await Promise.all([
          loadWorkerCareer(worker.worker_id),
          listExperience(worker.worker_id),
          listQualifications(worker.worker_id),
        ]);
        const passport =
          career.passport ??
          (await ensureSkillPassport(worker.worker_id, signal));
        if (!signal.cancelled) {
          setData({ status: "ready", worker, passport, experiences, qualifications });
        }
      })
      .catch((error: unknown) => {
        if (!signal.cancelled) {
          setData({
            status: "error",
            message: error instanceof Error ? error.message : t.passEmptyTitle,
          });
        }
      });
    return () => {
      signal.cancelled = true;
    };
  }, [session, t.passEmptyTitle]);

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
          ← {t.passBack}
        </Link>

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.passLoading}</p>
        ) : null}

        {data.status === "error" ? (
          <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
            <h1 className="font-display text-2xl font-bold">{t.dashErrorTitle}</h1>
            <p className="mt-2 text-sm leading-6 text-muted">{data.message}</p>
          </section>
        ) : null}

        {data.status === "ready" ? (
          <PassportBody
            t={t}
            worker={data.worker}
            passport={data.passport}
            experiences={data.experiences}
            qualifications={data.qualifications}
          />
        ) : null}
      </div>
    </div>
  );
}

function PassportBody({
  t,
  worker,
  passport,
  experiences,
  qualifications,
}: {
  t: Dictionary;
  worker: WorkerRecord | null;
  passport: SkillPassportRecord | null;
  experiences: ExperienceRecord[];
  qualifications: QualificationRecord[];
}) {
  const name = worker?.full_name;
  const skills = splitSummary(passport?.skill_summary ?? null);
  const qualificationSummary = splitSummary(passport?.qualification_summary ?? null);
  const experience =
    passport?.experience_years == null
      ? "—"
      : `${passport.experience_years} ${t.fieldYears}`;

  return (
    <div className="animate-fade-up mt-6">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
        {t.passEyebrow}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        {t.passTitle}
      </h1>
      <p className="mt-2 max-w-2xl text-base text-muted">
        {name ? `${name}. ` : ""}
        {t.passBody}
      </p>

      {!worker || !passport ? (
        <section className="mt-8 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
          <h2 className="font-display text-xl font-bold">{t.passEmptyTitle}</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">{t.passEmptyBody}</p>
        </section>
      ) : (
        <>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <Stat label={t.passId} value={`SP-${passport.skill_passport_id}`} />
            <Stat label={t.passTrade} value={passport.trade ?? "—"} />
            <Stat label={t.passExperience} value={experience} />
          </div>

          <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
            <h2 className="font-display text-xl font-bold">{t.passSkills}</h2>
            {skills.length === 0 ? (
              <p className="mt-3 text-sm text-muted">—</p>
            ) : (
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {skills.map((skill) => (
                  <li
                    key={skill.label}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-muted px-4 py-4"
                  >
                    <span className="text-sm font-semibold">{skill.label}</span>
                    {skill.unlisted ? (
                      <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-semibold text-warning">
                        {t.passUnlisted}
                      </span>
                    ) : (
                      <span className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-semibold text-teal">
                        {t.fieldTrade}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
            <h2 className="font-display text-xl font-bold">{t.passQualifications}</h2>
            {qualifications.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {qualifications.map((item) => (
                  <li key={item.qualification_id}>
                    <p className="font-semibold">{item.qualification_name}</p>
                    <p className="text-sm text-muted">
                      {item.board}
                      {item.year == null ? "" : ` · ${t.passYear} ${item.year}`}
                    </p>
                  </li>
                ))}
              </ul>
            ) : qualificationSummary.length === 0 ? (
              <p className="mt-3 text-sm text-muted">—</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {qualificationSummary.map((item) => (
                  <li key={item.label} className="text-sm font-medium text-foreground">
                    {item.label}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {experiences.length > 0 ? (
            <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
              <h2 className="font-display text-xl font-bold">{t.passExperienceTitle}</h2>
              <ul className="mt-4 space-y-3">
                {experiences.map((item) => (
                  <li key={item.experience_id}>
                    <p className="font-semibold">{item.role_title}</p>
                    <p className="text-sm text-muted">
                      {item.employer_name}
                      {item.district ? ` · ${item.district}` : ""}
                      {item.years == null ? "" : ` · ${item.years} ${t.fieldYears}`}
                      {item.wage_per_day == null ? "" : ` · ${t.passWage} ${item.wage_per_day}`}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}

function splitSummary(value: string | null): Array<{ label: string; unlisted: boolean }> {
  if (!value || /^none recorded$/i.test(value.trim())) return [];
  return value
    .split(",")
    .map((part) => {
      const unlisted = /\(unlisted\)/i.test(part);
      const label = part.replace(/\s*\(unlisted\)\s*/gi, "").trim();
      return { label, unlisted };
    })
    .filter((item) => item.label.length > 0);
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-[var(--card-shadow)]">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 truncate font-display text-lg font-bold">{value}</p>
    </div>
  );
}
