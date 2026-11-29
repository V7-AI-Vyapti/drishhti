"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { kindLabel, statusLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import { useSession } from "@/lib/use-session";
import {
  findWorkerByPhone,
  keptDependentPathway,
  listAssessmentResults,
  ensureDependentOpportunities,
  listDependentPathways,
  listDependentSteps,
  listDependents,
  pinnedDependentPathway,
  stepsForPathwayKind,
  viewCounsellor,
  type CounsellorRecord,
  type DependentPathwayRecord,
  type DependentRecord,
  type OpportunityRecord,
  type PathwayStepRecord,
} from "@/lib/vridhi-api";

type FamilyMember = {
  dependent: DependentRecord;
  pathways: DependentPathwayRecord[];
  recommended: string | null;
};

type Ready = {
  status: "ready";
  members: FamilyMember[];
  pathway: DependentPathwayRecord | null;
  steps: PathwayStepRecord[];
  opportunities: OpportunityRecord[];
  counsellor: CounsellorRecord | null;
};

type LoadState = { status: "loading" } | { status: "error"; message: string } | Ready;

export function DependentPathwaysPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedId = Number(searchParams.get("id"));
  const session = useSession("/dependent-pathways");
  const [data, setData] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    let cancelled = false;
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        const dependents = worker ? await listDependents(worker.worker_id) : [];
        const members = await Promise.all(
          dependents.map(async (dependent) => {
            const [stored, results] = await Promise.all([
              listDependentPathways(dependent.dependent_id),
              listAssessmentResults(dependent.dependent_id),
            ]);
            const pinned = pinnedDependentPathway(dependent.dependent_id);
            const pathways =
              pinned && !stored.some((row) => row.pathway_kind === pinned.pathway_kind)
                ? [...stored, pinned]
                : stored;
            return {
              dependent,
              pathways,
              recommended: results[0]?.recommended_pathway ?? null,
            };
          }),
        );
        const listed = members.flatMap((member) => member.pathways);
        const recommended = members
          .map((member) => keptDependentPathway(member.pathways, member.recommended))
          .find((row) => row != null);
        const pathway =
          listed.find((row) => row.dependent_pathway_id === requestedId) ??
          recommended ??
          listed[0] ??
          null;
        if (!pathway) {
          if (!cancelled) {
            setData({
              status: "ready",
              members,
              pathway: null,
              steps: [],
              opportunities: [],
              counsellor: null,
            });
          }
          return;
        }
        const [steps, opportunities, counsellor] =
          pathway.dependent_pathway_id < 0
            ? [
                stepsForPathwayKind(pathway.pathway_kind ?? "", pathway.dependent_pathway_id),
                [] as OpportunityRecord[],
                null,
              ]
            : await Promise.all([
                listDependentSteps(pathway.dependent_pathway_id),
                ensureDependentOpportunities(pathway.dependent_pathway_id, pathway.status),
                pathway.counsellor_id ? viewCounsellor(pathway.counsellor_id) : Promise.resolve(null),
              ]);
        if (!cancelled) {
          setData({ status: "ready", members, pathway, steps, opportunities, counsellor });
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
  }, [requestedId, session, t.dashErrorTitle]);

  const ready = data.status === "ready" ? data : null;

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
          {t.navDependentPathway}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t.navDependentPathway}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{t.pathDependentBody}</p>

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.pathLoading}</p>
        ) : null}
        {data.status === "error" ? <p className="mt-6 text-sm text-muted">{data.message}</p> : null}
        {ready && ready.members.length === 0 ? (
          <p className="mt-8 text-sm text-muted">{t.depEmpty}</p>
        ) : null}

        {ready
          ? ready.members.map((member) => (
              <section key={member.dependent.dependent_id} className="mt-8">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold">
                      {member.dependent.full_name}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {member.dependent.relationship} · {t.depAge} {member.dependent.age ?? "—"} ·{" "}
                      {member.dependent.education}
                    </p>
                  </div>
                  <Link
                    href={`/dependents/${member.dependent.dependent_id}`}
                    className="text-sm font-semibold text-primary"
                  >
                    {t.depAssessment} →
                  </Link>
                </div>

                {member.pathways.length === 0 ? (
                  <div className="mt-4 rounded-3xl border border-border bg-surface p-5">
                    <p className="text-sm text-muted">{t.pathDependentEmpty}</p>
                    <Link
                      href={`/dependents/${member.dependent.dependent_id}/test`}
                      className="bg-brand mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      {t.depTakeTest}
                    </Link>
                  </div>
                ) : (
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    {member.pathways.map((pathway) => {
                      const selected =
                        pathway.dependent_pathway_id === ready.pathway?.dependent_pathway_id;
                      const recommended =
                        keptDependentPathway(member.pathways, member.recommended)
                          ?.dependent_pathway_id === pathway.dependent_pathway_id;
                      return (
                        <Link
                          key={pathway.dependent_pathway_id}
                          href={`/dependent-pathways?id=${pathway.dependent_pathway_id}`}
                          className={`flex flex-col rounded-3xl border p-5 ${
                            selected ? "border-primary bg-primary/5" : "border-border bg-surface"
                          }`}
                        >
                          <span className="w-fit rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                            {kindLabel(t, pathway.pathway_kind)}
                            {recommended ? ` · ${t.depRecommended}` : ""}
                          </span>
                          <h3 className="mt-3 font-display text-lg font-bold">{pathway.title}</h3>
                          <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                            {pathway.summary}
                          </p>
                          <p className="mt-3 text-sm">
                            {pathway.sector ?? "—"} · {t.rolesQp} {pathway.qp_code ?? "—"} ·{" "}
                            {t.rolesNsqf} {pathway.nsqf_level ?? "—"}
                          </p>
                          <p className="mt-2 text-xs font-semibold text-muted">
                            {statusLabel(t, pathway.status)}
                            {pathway.chosen ? ` · ${t.depChosen}` : ""}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                )}
                {ready.pathway &&
                member.pathways.some(
                  (pathway) => pathway.dependent_pathway_id === ready.pathway?.dependent_pathway_id,
                ) ? (
                  <PathwayDetail
                    title={ready.pathway.title}
                    stepsLabel={t.pathSteps}
                    opportunityLabel={t.pathOpportunity}
                    opportunityEmpty={t.pathOpportunityEmpty}
                    counsellorLabel={t.gapCounsellor}
                    steps={ready.steps}
                    opportunities={ready.opportunities}
                    counsellor={ready.counsellor}
                  />
                ) : null}
              </section>
            ))
          : null}
      </div>
    </div>
  );
}

function PathwayDetail({
  title,
  stepsLabel,
  opportunityLabel,
  opportunityEmpty,
  counsellorLabel,
  steps,
  opportunities,
  counsellor,
}: {
  title: string | null;
  stepsLabel: string;
  opportunityLabel: string;
  opportunityEmpty: string;
  counsellorLabel: string;
  steps: PathwayStepRecord[];
  opportunities: OpportunityRecord[];
  counsellor: CounsellorRecord | null;
}) {
  return (
    <div className="mt-6 rounded-3xl border border-border bg-surface p-6">
      <h3 className="font-display text-xl font-bold">{title}</h3>
      <section className="mt-4">
        <h4 className="font-display text-lg font-bold">{stepsLabel}</h4>
        <ol className="mt-3 space-y-3">
          {steps.map((step) => (
            <li key={step.step_id} className="rounded-2xl border border-border px-4 py-4">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                {step.step_order}
              </p>
              <p className="mt-1 font-semibold">{step.title}</p>
              <p className="mt-1 text-sm text-muted">{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>
      <section className="mt-6">
        <h4 className="font-display text-lg font-bold">{opportunityLabel}</h4>
        {opportunities.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{opportunityEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {opportunities.map((opportunity) => (
              <li key={opportunity.opportunity_id} className="rounded-2xl border border-border p-4">
                <p className="font-semibold">{opportunity.title}</p>
                <p className="mt-1 text-sm text-muted">{opportunity.summary}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
      {counsellor ? (
        <p className="mt-6 text-sm">
          {counsellorLabel}:{" "}
          <Link
            href={`/counsellors/${counsellor.counsellor_id}`}
            className="font-semibold text-primary"
          >
            {counsellor.full_name}
          </Link>
          {counsellor.district ? ` · ${counsellor.district}` : ""}
        </p>
      ) : null}
    </div>
  );
}
