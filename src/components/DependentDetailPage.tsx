"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { kindLabel, statusLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import { useSession } from "@/lib/use-session";
import {
  findWorkerByPhone,
  keptDependentPathway,
  listAssessmentResults,
  listAssessments,
  ensureDependentOpportunities,
  listDependentPathways,
  listDependentSteps,
  listDependents,
  parsePsychometricAnswers,
  scorePsychometricAnswers,
  viewCounsellor,
  type AssessmentResultRecord,
  type CounsellorRecord,
  type DependentPathwayRecord,
  type DependentRecord,
  type OpportunityRecord,
  type PathwayStepRecord,
} from "@/lib/vridhi-api";

type Ready = {
  status: "ready";
  dependent: DependentRecord | null;
  result: AssessmentResultRecord | null;
  pathways: DependentPathwayRecord[];
  counsellors: CounsellorRecord[];
};

type LoadState = { status: "loading" } | { status: "error"; message: string } | Ready;

export function DependentDetailPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const dependentId = Number(params.id);
  const session = useSession(`/dependents/${params.id}`);
  const [data, setData] = useState<LoadState>({ status: "loading" });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [steps, setSteps] = useState<PathwayStepRecord[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in" || !Number.isFinite(dependentId)) return;
    let cancelled = false;
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        const dependents = worker ? await listDependents(worker.worker_id) : [];
        const dependent = dependents.find((row) => row.dependent_id === dependentId) ?? null;
        if (!dependent) {
          return {
            dependent: null as DependentRecord | null,
            results: [] as AssessmentResultRecord[],
            pathways: [] as DependentPathwayRecord[],
            assessments: [] as Awaited<ReturnType<typeof listAssessments>>,
          };
        }
        const [results, pathways, assessments] = await Promise.all([
          listAssessmentResults(dependentId),
          listDependentPathways(dependentId),
          listAssessments(dependentId),
        ]);
        return { dependent, results, pathways, assessments };
      })
      .then(async ({ dependent, results, pathways, assessments }) => {
        const stored = results[0] ?? null;
        const answers = parsePsychometricAnswers(assessments[0]?.answers ?? null);
        const scored = answers ? scorePsychometricAnswers(answers) : null;
        const result =
          stored ??
          (scored
            ? {
                assessment_result_id: 0,
                creative: scored.creative,
                analytical: scored.analytical,
                enterprise: scored.enterprise,
                recommended_pathway: scored.recommended_pathway,
                dependent_id: dependentId,
              }
            : null);
        const counsellorIds = [
          ...new Set(pathways.map((pathway) => pathway.counsellor_id).filter((id) => id != null)),
        ];
        const counsellors = (
          await Promise.all(counsellorIds.map((id) => viewCounsellor(id)))
        ).filter((row): row is CounsellorRecord => row != null);
        const kept = keptDependentPathway(pathways, result?.recommended_pathway ?? null);
        if (!cancelled) {
          setData({ status: "ready", dependent, result, pathways, counsellors });
          setSelectedId(kept?.dependent_pathway_id ?? pathways[0]?.dependent_pathway_id ?? null);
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
  }, [dependentId, session, t.dashErrorTitle]);

  const ready = data.status === "ready" ? data : null;
  const selected =
    ready?.pathways.find((pathway) => pathway.dependent_pathway_id === selectedId) ?? null;
  const keptId = ready
    ? keptDependentPathway(ready.pathways, ready.result?.recommended_pathway ?? null)
        ?.dependent_pathway_id
    : null;

  useEffect(() => {
    if (selectedId == null) return;
    let cancelled = false;
    Promise.all([
      listDependentSteps(selectedId),
      ensureDependentOpportunities(selectedId, selected?.status ?? null),
    ])
      .then(([nextSteps, nextOpportunities]) => {
        if (!cancelled) {
          setSteps(nextSteps);
          setOpportunities(nextOpportunities);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSteps([]);
          setOpportunities([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, selected?.status]);

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/dependents" className="text-sm font-semibold text-primary hover:underline">
          ← {t.depBack}
        </Link>

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.depLoading}</p>
        ) : null}

        {data.status === "error" ? <p className="mt-6 text-sm text-muted">{data.message}</p> : null}

        {ready?.dependent ? (
          <>
            <h1 className="mt-6 font-display text-3xl font-bold">{ready.dependent.full_name}</h1>
            <p className="mt-2 text-sm text-muted">
              {ready.dependent.relationship} · {t.depAge} {ready.dependent.age ?? "—"} ·{" "}
              {ready.dependent.education} · {ready.dependent.district}
            </p>

            <section className="mt-8 rounded-3xl border border-border bg-surface p-6">
              <h2 className="font-display text-xl font-bold">{t.depAssessment}</h2>
              {ready.result ? (
                <>
                  <dl className="mt-4 grid gap-4 sm:grid-cols-4">
                    <Fact label={t.depCreative} value={String(ready.result.creative ?? "—")} />
                    <Fact label={t.depAnalytical} value={String(ready.result.analytical ?? "—")} />
                    <Fact label={t.depEnterprise} value={String(ready.result.enterprise ?? "—")} />
                    <Fact
                      label={t.depRecommended}
                      value={kindLabel(t, ready.result.recommended_pathway)}
                    />
                  </dl>
                  <Link
                    href={`/dependents/${ready.dependent.dependent_id}/test`}
                    className="mt-5 inline-flex text-sm font-semibold text-primary"
                  >
                    {t.depAnalysis} →
                  </Link>
                </>
              ) : (
                <div className="mt-3">
                  <p className="text-sm text-muted">{t.depNoAssessment}</p>
                  <Link
                    href={`/dependents/${ready.dependent.dependent_id}/test`}
                    className="bg-brand mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    {t.depTakeTest}
                  </Link>
                </div>
              )}
            </section>

            {ready.pathways.length > 0 ? (
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold">{t.depOptions}</h2>
                <div className="mt-4 grid gap-4">
                  {ready.pathways.map((pathway) => {
                    const isSelected = pathway.dependent_pathway_id === selectedId;
                    const isKept = pathway.dependent_pathway_id === keptId;
                    const counsellor = ready.counsellors.find(
                      (row) => row.counsellor_id === pathway.counsellor_id,
                    );
                    return (
                      <button
                        key={pathway.dependent_pathway_id}
                        type="button"
                        onClick={() => setSelectedId(pathway.dependent_pathway_id)}
                        className={`rounded-3xl border p-5 text-left ${
                          isSelected ? "border-primary bg-primary/5" : "border-border bg-surface"
                        }`}
                      >
                        <div className="flex flex-wrap gap-2">
                          <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                            {kindLabel(t, pathway.pathway_kind)}
                          </span>
                          {isKept ? (
                            <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                              {t.depRecommended}
                            </span>
                          ) : null}
                          {pathway.chosen ? (
                            <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold">
                              {t.depChosen}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="mt-3 font-display text-lg font-bold">{pathway.title}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted">{pathway.summary}</p>
                        <p className="mt-2 text-sm">
                          {pathway.qp_code} · {t.rolesNsqf} {pathway.nsqf_level ?? "—"} ·{" "}
                          {statusLabel(t, pathway.status)}
                          {counsellor?.full_name ? ` · ${counsellor.full_name}` : ""}
                        </p>
                        {isKept ? <p className="mt-2 text-sm font-semibold">{t.depKeep}</p> : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {selected ? (
              <section className="mt-8">
                <h2 className="font-display text-xl font-bold">{t.pathSteps}</h2>
                <ol className="mt-4 space-y-3">
                  {steps.map((step) => (
                    <li key={step.step_id} className="rounded-2xl border border-border bg-surface p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                        {step.step_order}
                      </p>
                      <p className="mt-1 font-semibold">{step.title}</p>
                      <p className="mt-1 text-sm text-muted">{step.detail}</p>
                    </li>
                  ))}
                </ol>
                <h2 className="mt-8 font-display text-xl font-bold">{t.pathOpportunity}</h2>
                {opportunities.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">{t.pathOpportunityEmpty}</p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {opportunities.map((opportunity) => (
                      <li key={opportunity.opportunity_id} className="rounded-2xl border border-border p-4">
                        <p className="font-semibold">{opportunity.title}</p>
                        {opportunity.sdms_url ? (
                          <a
                            href={opportunity.sdms_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex text-sm font-semibold text-primary"
                          >
                            {t.rolesOpenSdms}
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );
}
