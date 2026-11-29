"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { kindLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";
import {
  chooseDependentPathway,
  createAssessment,
  listAssessments,
  listAssessmentResults,
  listDependentPathways,
  listNsqfRoles,
  parsePsychometricAnswers,
  pinDependentPathway,
  scorePsychometricAnswers,
  triggerBuildDependentPathways,
  triggerBuildDependentPathwaySteps,
  triggerScoreAssessment,
  waitForDependentPathwaySteps,
  viewDependent,
  type AssessmentResultRecord,
  type DependentPathwayRecord,
  type DependentRecord,
  type NsqfRole,
  type PsychometricScore,
} from "@/lib/vridhi-api";

const QUESTIONS: Array<{
  prompt: keyof Dictionary;
  options: Array<keyof Dictionary>;
}> = [
  { prompt: "depQ1", options: ["depQ1o0", "depQ1o1", "depQ1o2"] },
  { prompt: "depQ2", options: ["depQ2o0", "depQ2o1", "depQ2o2"] },
  { prompt: "depQ3", options: ["depQ3o0", "depQ3o1", "depQ3o2"] },
];

const CATEGORIES = [
  { kind: "self_employment", detail: "depCatSelf" },
  { kind: "employment", detail: "depCatJob" },
  { kind: "higher_education", detail: "depCatHigher" },
] as const;

type Ready = {
  dependent: DependentRecord;
  score: PsychometricScore | null;
  pathways: DependentPathwayRecord[];
  roles: NsqfRole[];
};

export function DependentTestPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const dependentId = Number(params.id);
  const session = useSession(`/dependents/${params.id}/test`);
  const [ready, setReady] = useState<Ready | null>(null);
  const [error, setError] = useState("");
  const [savingKind, setSavingKind] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [retake, setRetake] = useState(false);

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in" || !Number.isFinite(dependentId)) return;
    let cancelled = false;
    Promise.all([
      viewDependent(dependentId),
      listAssessments(dependentId),
      listAssessmentResults(dependentId),
      listDependentPathways(dependentId),
      listNsqfRoles(),
    ])
      .then(([dependent, assessments, results, pathways, roles]) => {
        if (cancelled) return;
        if (!dependent) {
          setError(t.depEmpty);
          return;
        }
        const stored = results[0];
        const parsed = parsePsychometricAnswers(assessments[0]?.answers ?? null);
        const score = stored
          ? {
              creative: stored.creative ?? 0,
              analytical: stored.analytical ?? 0,
              enterprise: stored.enterprise ?? 0,
              recommended_pathway: recommended(stored.recommended_pathway),
            }
          : parsed
            ? scorePsychometricAnswers(parsed)
            : null;
        setReady({ dependent, score, pathways, roles });
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : t.dashErrorTitle);
      });
    return () => {
      cancelled = true;
    };
  }, [dependentId, session.status, t.dashErrorTitle, t.depEmpty]);

  const question = QUESTIONS[index];
  const showTest = ready != null && (ready.score == null || retake) && !busy;

  async function chooseCategory(kind: string) {
    if (!ready) return;
    setSavingKind(kind);
    setError("");
    const category = CATEGORIES.find((item) => item.kind === kind);
    const recorded = ready.pathways.find((pathway) => pathway.pathway_kind === kind);
    const role = ready.roles.find((item) => item.pathway_use === kind);
    try {
      if (recorded) {
        await chooseDependentPathway(
          recorded.dependent_pathway_id,
          ready.pathways.map((pathway) => pathway.dependent_pathway_id),
        );
        router.push(`/dependent-pathways?id=${recorded.dependent_pathway_id}`);
        return;
      }
      const pathway: DependentPathwayRecord = {
        dependent_pathway_id: -dependentId,
        sector: role?.sector ?? null,
        qp_code: role?.qp_code ?? null,
        nsqf_level: role?.nsqf_level ?? null,
        counsellor_id: null,
        summary: category ? t[category.detail] : null,
        pathway_kind: kind,
        title: role?.job_role ?? kindLabel(t, kind),
        status: "initial",
        chosen: true,
        dependent_id: dependentId,
      };
      pinDependentPathway(pathway);
      router.push(`/dependent-pathways?id=${pathway.dependent_pathway_id}`);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : t.dashErrorTitle);
      setSavingKind(null);
    }
  }

  async function finish(nextAnswers: number[]) {
    setBusy(true);
    setError("");
    const prompts = nextAnswers.slice(0, 3) as [number, number, number];
    const local = scorePsychometricAnswers(prompts);
    try {
      const beforeResults = await listAssessmentResults(dependentId);
      const beforePathways = await listDependentPathways(dependentId);
      await createAssessment(dependentId, prompts.join("|"));

      await triggerScoreAssessment().catch(() => undefined);
      const stored =
        (await waitForAssessmentResult(dependentId, beforeResults.length)) ?? beforeResults[0] ?? null;

      const beforePathwayIds = new Set(
        beforePathways.map((row) => row.dependent_pathway_id),
      );
      await triggerBuildDependentPathways().catch(() => undefined);
      let pathways = await waitForDependentPathways(dependentId, beforePathways.length);
      if (pathways.length === 0) pathways = beforePathways;

      await triggerBuildDependentPathwaySteps().catch(() => undefined);
      const newPathways = pathways.filter(
        (row) => !beforePathwayIds.has(row.dependent_pathway_id),
      );
      const stepTargets = newPathways.length > 0 ? newPathways : pathways.slice(0, 1);
      await Promise.all(
        stepTargets.map((pathway) =>
          waitForDependentPathwaySteps(pathway.dependent_pathway_id, 0),
        ),
      );

      setReady((current) =>
        current
          ? {
              ...current,
              score: stored
                ? {
                    creative: stored.creative ?? local.creative,
                    analytical: stored.analytical ?? local.analytical,
                    enterprise: stored.enterprise ?? local.enterprise,
                    recommended_pathway: recommended(stored.recommended_pathway),
                  }
                : local,
              pathways: pathways.length > 0 ? pathways : current.pathways,
            }
          : current,
      );
      setRetake(false);
    } catch (reason: unknown) {
      setReady((current) => (current ? { ...current, score: local } : current));
      setRetake(false);
      setError(reason instanceof Error ? reason.message : t.dashErrorTitle);
    } finally {
      setBusy(false);
      setAnswers([]);
      setIndex(0);
      setPicked(null);
    }
  }

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/dependents" className="text-sm font-semibold text-primary hover:underline">
          ← {t.depBack}
        </Link>
        <p className="mt-6 text-xs font-semibold tracking-[0.16em] text-teal uppercase">
          {ready?.dependent.full_name ?? t.depTitle}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {ready?.score && !retake ? t.depAnalysis : t.depTest}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">
          {ready?.score && !retake ? t.depAnalysisBody : t.depTestBody}
        </p>

        {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}
        {!ready && !error ? <p className="mt-8 text-sm text-muted">{t.depLoading}</p> : null}
        {busy ? <p className="mt-8 text-sm text-muted">{t.depScoring}</p> : null}

        {showTest && question ? (
          <section className="mt-8 max-w-2xl rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]">
            <p className="text-xs font-semibold tracking-wide text-teal uppercase">
              {t.depPrompt} {index + 1} {t.depOf} {QUESTIONS.length}
            </p>
            <h2 className="mt-3 font-display text-2xl font-bold">{t[question.prompt]}</h2>
            <div className="mt-5 grid gap-2">
              {question.options.map((option, optionIndex) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setPicked(optionIndex)}
                  className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold ${
                    picked === optionIndex
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-surface"
                  }`}
                >
                  {t[option]}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={picked == null}
              onClick={() => {
                if (picked == null) return;
                const next = [...answers, picked];
                if (next.length >= QUESTIONS.length) {
                  void finish(next);
                  return;
                }
                setAnswers(next);
                setPicked(null);
                setIndex(index + 1);
              }}
              className="bg-brand mt-5 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
            >
              {index + 1 === QUESTIONS.length ? t.depSubmit : t.depContinue}
            </button>
          </section>
        ) : null}

        {ready?.score && !retake && !busy ? (
          <Analysis
            t={t}
            score={ready.score}
            pathways={ready.pathways}
            roles={ready.roles}
            savingKind={savingKind}
            onChoose={(kind) => void chooseCategory(kind)}
            onRetake={() => {
              setRetake(true);
              setIndex(0);
              setPicked(null);
              setAnswers([]);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

function Analysis({
  t,
  score,
  pathways,
  roles,
  savingKind,
  onChoose,
  onRetake,
}: {
  t: Dictionary;
  score: PsychometricScore;
  pathways: DependentPathwayRecord[];
  roles: NsqfRole[];
  savingKind: string | null;
  onChoose: (kind: string) => void;
  onRetake: () => void;
}) {
  return (
    <div className="mt-8">
      <div className="grid gap-3 sm:grid-cols-3">
        <Score label={t.depCreative} value={score.creative} />
        <Score label={t.depAnalytical} value={score.analytical} />
        <Score label={t.depEnterprise} value={score.enterprise} />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {CATEGORIES.map((category) => {
          const recorded = pathways.find((pathway) => pathway.pathway_kind === category.kind);
          const role = roles.find((item) => item.pathway_use === category.kind);
          const recommended = score.recommended_pathway === category.kind;
          return (
            <article
              key={category.kind}
              className={`flex flex-col rounded-3xl border p-6 shadow-[var(--card-shadow)] ${
                recommended ? "border-primary bg-primary/5" : "border-border bg-surface"
              }`}
            >
              <span className="w-fit rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                {kindLabel(t, category.kind)}
                {recommended ? ` · ${t.depRecommended}` : ""}
              </span>
              <h2 className="mt-3 font-display text-xl font-bold">
                {recorded?.title ?? role?.job_role ?? kindLabel(t, category.kind)}
              </h2>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">
                {recorded?.summary ?? t[category.detail]}
              </p>
              <p className="mt-3 text-sm">
                {recorded?.sector ?? role?.sector ?? "—"} · {t.rolesQp}{" "}
                {recorded?.qp_code ?? role?.qp_code ?? "—"} · {t.rolesNsqf}{" "}
                {recorded?.nsqf_level ?? role?.nsqf_level ?? "—"}
              </p>
              <button
                type="button"
                onClick={() => onChoose(category.kind)}
                disabled={savingKind != null}
                className="mt-4 w-fit rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50"
              >
                {savingKind === category.kind
                  ? t.vacancyAdding
                  : recorded?.chosen
                    ? t.depChosen
                    : t.vacancyAddPathway}
              </button>
            </article>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/counsellors"
          className="rounded-full border border-primary px-5 py-2.5 text-sm font-semibold text-primary"
        >
          {t.navCounsellor}
        </Link>
        <button
          type="button"
          onClick={onRetake}
          className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold"
        >
          {t.depRetake}
        </button>
      </div>
    </div>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-4">
      <p className="text-xs font-medium tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold">{value}</p>
    </div>
  );
}

function recommended(value: string | null): PsychometricScore["recommended_pathway"] {
  if (value === "higher_education" || value === "self_employment" || value === "employment") {
    return value;
  }
  return "employment";
}

async function waitForAssessmentResult(
  dependentId: number,
  previousCount: number,
): Promise<AssessmentResultRecord | null> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const results = await listAssessmentResults(dependentId);
    if (results.length > previousCount) return results[0] ?? null;
    await delay(1200);
  }
  const latest = await listAssessmentResults(dependentId);
  return latest[0] ?? null;
}

async function waitForDependentPathways(
  dependentId: number,
  previousCount: number,
): Promise<DependentPathwayRecord[]> {
  let latest: DependentPathwayRecord[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    latest = await listDependentPathways(dependentId);
    if (latest.length > previousCount) return latest;
    await delay(1200);
  }
  return latest;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

