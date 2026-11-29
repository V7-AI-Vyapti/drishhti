"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/context";
import { kindLabel, levelLabel, statusLabel } from "@/lib/career-copy";
import { useSession } from "@/lib/use-session";
import {
  findWorkerByPhone,
  listSkillGaps,
  listWorkerPathways,
  viewCounsellor,
  type CounsellorRecord,
  type SkillGapRecord,
  type WorkerPathwayRecord,
} from "@/lib/vridhi-api";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      gaps: SkillGapRecord[];
      pathways: WorkerPathwayRecord[];
      counsellors: CounsellorRecord[];
    };

export function GapAnalysisPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/gap");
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
          if (!cancelled) setData({ status: "ready", gaps: [], pathways: [], counsellors: [] });
          return;
        }
        const [gaps, pathways] = await Promise.all([
          listSkillGaps(worker.worker_id),
          listWorkerPathways(worker.worker_id),
        ]);
        const counsellorIds = [
          ...new Set(pathways.map((pathway) => pathway.counsellor_id).filter((id) => id != null)),
        ];
        const counsellors = (
          await Promise.all(counsellorIds.map((id) => viewCounsellor(id)))
        ).filter((row): row is CounsellorRecord => row != null);
        if (!cancelled) setData({ status: "ready", gaps, pathways, counsellors });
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

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/vacancies" className="text-sm font-semibold text-primary hover:underline">
          ← {t.gapBackVacancy}
        </Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-teal">
          {t.gapEyebrow}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t.gapTitle}
        </h1>
        <p className="mt-2 max-w-2xl text-base text-muted">{t.gapBody}</p>

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.gapLoading}</p>
        ) : null}

        {data.status === "error" ? (
          <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]">
            <h2 className="font-display text-xl font-bold">{t.dashErrorTitle}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{data.message}</p>
          </section>
        ) : null}

        {ready && ready.gaps.length === 0 ? (
          <section className="mt-8 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]">
            <h2 className="font-display text-xl font-bold">{t.gapNoneTitle}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{t.gapNoneBody}</p>
          </section>
        ) : null}

        {ready && ready.gaps.length > 0 ? (
          <div className="mt-8 grid gap-4">
            {ready.gaps.map((gap) => (
              <article
                key={gap.skill_gap_id}
                className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]"
              >
                <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                  {t.gapYourLevel}
                </span>
                <h2 className="mt-3 font-display text-2xl font-bold">{levelLabel(t, gap.level)}</h2>
                <p className="mt-2 text-sm leading-6 text-muted">{gap.summary}</p>
                <p className="mt-2 text-sm font-semibold">{gap.trade}</p>
              </article>
            ))}
          </div>
        ) : null}

        {ready ? (
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {(
              [
                ["significant", t.gapSignificant, t.gapSignificantAction],
                ["moderate", t.gapModerate, t.gapModerateAction],
                ["zero", t.gapZero, t.gapZeroAction],
              ] as const
            ).map(([level, title, action]) => {
              const recorded = ready.gaps.some((gap) => gap.level === level);
              return (
                <Link
                  key={level}
                  href="/vacancies"
                  className="flex flex-col rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] transition hover:-translate-y-0.5"
                >
                  <span className="w-fit rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                    {title}
                    {recorded ? ` · ${t.rolesYourGap}` : ""}
                  </span>
                  <h2 className="mt-3 font-display text-xl font-bold">{action}</h2>
                  <span className="bg-brand mt-5 inline-flex justify-center rounded-full px-4 py-2.5 text-sm font-semibold text-white">
                    {t.rolesCatalog} →
                  </span>
                </Link>
              );
            })}
          </div>
        ) : null}

        {ready ? (
          <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
              {t.gapNext}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold">{t.pathTitle}</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t.gapNextBody}</p>

            {ready.pathways.length === 0 ? (
              <p className="mt-4 text-sm text-muted">{t.pathEmpty}</p>
            ) : (
              <div className="mt-5 grid gap-4">
                {ready.pathways.map((pathway) => {
                  const counsellor = ready.counsellors.find(
                    (row) => row.counsellor_id === pathway.counsellor_id,
                  );
                  return (
                    <div key={pathway.worker_pathway_id} className="rounded-2xl border border-border p-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        {kindLabel(t, pathway.pathway_kind)}
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold">{pathway.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted">{pathway.summary}</p>
                      <p className="mt-3 text-sm">
                        {statusLabel(t, pathway.status)}
                        {counsellor?.full_name ? ` · ${counsellor.full_name}` : ""}
                      </p>
                      <Link
                        href={`/pathway?id=${pathway.worker_pathway_id}`}
                        className="bg-brand mt-5 inline-flex rounded-full px-6 py-3 text-sm font-semibold text-white shadow-[var(--cta-shadow)]"
                      >
                        {t.gapOpenPathway} →
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
