"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { kindLabel, statusLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";
import {
  findWorkerByPhone,
  keptDependentPathway,
  listAssessmentResults,
  listDependentPathways,
  listDependents,
  listWorkerOpportunities,
  loadWorkerCareer,
  type DependentRecord,
  type WorkerScreen,
} from "@/lib/vridhi-api";

type DependentProgress = {
  dependent: DependentRecord;
  recommended: string | null;
  title: string | null;
  hasAssessment: boolean;
};

type Ready = {
  status: "ready";
  hasPassport: boolean;
  screen: WorkerScreen;
  opportunityCount: number;
  dependents: DependentProgress[];
};

type LoadState = { status: "loading" } | { status: "error"; message: string } | Ready;

export function ProgressPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/progress");
  const [data, setData] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    let cancelled = false;
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        if (!worker) {
          if (!cancelled) {
            setData({
              status: "ready",
              hasPassport: false,
              screen: {
                experiences: [],
                qualifications: [],
                goal: null,
                gaps: [],
                pathways: [],
                dependents: [],
              },
              opportunityCount: 0,
              dependents: [],
            });
          }
          return;
        }
        const [career, family] = await Promise.all([
          loadWorkerCareer(worker.worker_id),
          listDependents(worker.worker_id),
        ]);
        const passport = career.passport;
        const screen: WorkerScreen = {
          experiences: [],
          qualifications: [],
          goal: career.goals[0] ?? null,
          gaps: career.gaps,
          pathways: career.pathways,
          dependents: family,
        };
        const opportunityLists = await Promise.all(
          screen.pathways.map((pathway) => listWorkerOpportunities(pathway.worker_pathway_id)),
        );
        const dependents = await Promise.all(
          screen.dependents.map(async (dependent) => {
            const [results, pathways] = await Promise.all([
              listAssessmentResults(dependent.dependent_id),
              listDependentPathways(dependent.dependent_id),
            ]);
            const result = results[0] ?? null;
            const kept = keptDependentPathway(pathways, result?.recommended_pathway ?? null);
            return {
              dependent,
              recommended: result?.recommended_pathway ?? null,
              title: kept?.title ?? null,
              hasAssessment: result != null,
            };
          }),
        );
        if (!cancelled) {
          setData({
            status: "ready",
            hasPassport: passport != null,
            screen,
            opportunityCount: opportunityLists.reduce((sum, rows) => sum + rows.length, 0),
            dependents,
          });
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

  const ready = data.status === "ready" ? data : null;
  const pathway = ready?.screen.pathways[0] ?? null;

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
          ← {t.progBack}
        </Link>
        <h1 className="mt-6 font-display text-3xl font-bold">{t.progTitle}</h1>

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.progLoading}</p>
        ) : null}
        {data.status === "error" ? <p className="mt-6 text-sm text-muted">{data.message}</p> : null}

        {ready ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <section className="rounded-3xl border border-border bg-surface p-6">
              <h2 className="font-display text-xl font-bold">{t.progWorker}</h2>
              <ul className="mt-4 space-y-3">
                <Milestone
                  title={t.progPassport}
                  detail={ready.hasPassport ? t.progDone : t.progWaiting}
                  done={ready.hasPassport}
                  t={t}
                />
                <Milestone
                  title={t.progGap}
                  detail={
                    ready.screen.gaps[0]
                      ? ready.screen.gaps[0].summary ?? t.progDone
                      : t.progWaiting
                  }
                  done={ready.screen.gaps.length > 0}
                  t={t}
                />
                <Milestone
                  title={t.dashPathway}
                  detail={
                    pathway
                      ? `${pathway.title ?? ""} · ${statusLabel(t, pathway.status)}`
                      : t.dashNoPathway
                  }
                  done={pathway?.status === "final"}
                  t={t}
                />
                <Milestone
                  title={t.progOpportunity}
                  detail={
                    ready.opportunityCount > 0
                      ? String(ready.opportunityCount)
                      : t.pathOpportunityEmpty
                  }
                  done={ready.opportunityCount > 0}
                  t={t}
                />
              </ul>
            </section>

            <section className="rounded-3xl border border-border bg-surface p-6">
              <h2 className="font-display text-xl font-bold">{t.progDependent}</h2>
              {ready.dependents.length === 0 ? (
                <p className="mt-4 text-sm text-muted">{t.depEmpty}</p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {ready.dependents.map((row) => (
                    <li key={row.dependent.dependent_id}>
                      <Link
                        href={`/dependents/${row.dependent.dependent_id}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {row.dependent.full_name}
                      </Link>
                      <p className="mt-1 text-sm text-muted">
                        {row.hasAssessment
                          ? `${kindLabel(t, row.recommended)}${row.title ? ` · ${row.title}` : ""}`
                          : t.depNoAssessment}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Milestone({
  title,
  detail,
  done,
  t,
}: {
  title: string;
  detail: string;
  done: boolean;
  t: Dictionary;
}) {
  return (
    <li className="rounded-2xl border border-border px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">{title}</p>
        <span className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-semibold text-teal">
          {done ? t.progDone : t.progWaiting}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">{detail}</p>
    </li>
  );
}
