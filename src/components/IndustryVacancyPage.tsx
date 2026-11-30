"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { kindLabel, levelLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";
import {
  careerGoalForRole,
  createWorkerAssessment,
  createWorkerPathway,
  findWorkerAssessmentResult,
  findWorkerByPhone,
  listWorkerNsqfRoles,
  resetWorkerAssessment,
  scoreSavedWorkerAssessment,
  skillGapForRole,
  type GapLevel,
  type NsqfRole,
  type WorkerRecord,
} from "@/lib/vridhi-api";

const GAP_ORDER: GapLevel[] = ["zero", "moderate", "significant"];

const TEST_QUESTIONS: Array<{
  prompt: keyof Dictionary;
  options: Array<keyof Dictionary>;
}> = [
  { prompt: "depQ1", options: ["depQ1o0", "depQ1o1", "depQ1o2"] },
  { prompt: "depQ2", options: ["depQ2o0", "depQ2o1", "depQ2o2"] },
  { prompt: "depQ3", options: ["depQ3o0", "depQ3o1", "depQ3o2"] },
];

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "needs-test"; worker: WorkerRecord }
  | { status: "ready"; roles: NsqfRole[]; worker: WorkerRecord | null };

export function IndustryVacancyPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/vacancies");
  const [data, setData] = useState<LoadState>({ status: "loading" });
  const [analysed, setAnalysed] = useState(false);
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("");
  const [skill, setSkill] = useState("");
  const [level, setLevel] = useState("");
  const [pathway, setPathway] = useState("");
  const [savingId, setSavingId] = useState<number | null>(null);
  const [addError, setAddError] = useState("");
  const [appliedJob, setAppliedJob] = useState<string | null>(null);
  const [takingTest, setTakingTest] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [savingTest, setSavingTest] = useState(false);
  const [resettingTest, setResettingTest] = useState(false);

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    let cancelled = false;
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        if (!worker) {
          if (!cancelled) setData({ status: "error", message: t.dashNotFoundBody });
          return;
        }
        const ready = await rolesForWorker(worker);
        if (!cancelled) {
          setData(
            ready
              ? { status: "ready", roles: ready.roles, worker }
              : { status: "needs-test", worker },
          );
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
  }, [session, t.dashErrorTitle, t.dashNotFoundBody]);

  async function finishTest(nextAnswers: number[]) {
    if (data.status !== "needs-test") return;
    setSavingTest(true);
    setAddError("");
    const prompts = nextAnswers.slice(0, 3).join("|");
    try {
      await createWorkerAssessment(data.worker.worker_id, prompts);
      await scoreSavedWorkerAssessment(data.worker.worker_id);
      const roles = await listWorkerNsqfRoles(data.worker.worker_id);
      setData({ status: "ready", roles, worker: data.worker });
      setTakingTest(false);
    } catch (error: unknown) {
      setAddError(error instanceof Error ? error.message : t.dashErrorTitle);
    } finally {
      setSavingTest(false);
      setAnswers([]);
      setQuestionIndex(0);
      setPicked(null);
    }
  }

  async function retakeTest() {
    const worker = data.status === "needs-test" || data.status === "ready" ? data.worker : null;
    if (!worker) return;
    setResettingTest(true);
    setAddError("");
    try {
      await resetWorkerAssessment(worker.worker_id);
      setAnswers([]);
      setQuestionIndex(0);
      setPicked(null);
      setTakingTest(true);
      setAnalysed(false);
      setData({ status: "needs-test", worker });
    } catch (error: unknown) {
      setAddError(error instanceof Error ? error.message : t.dashErrorTitle);
    } finally {
      setResettingTest(false);
    }
  }

  async function addPathway(role: NsqfRole) {
    if (!ready?.worker) return;
    setSavingId(role.nsqf_qualification_id);
    setAddError("");
    try {
      const saved = await createWorkerPathway({
        worker_id: ready.worker.worker_id,
        goal: careerGoalForRole(role),
        nsqf_qualification_id: role.nsqf_qualification_id,
      });
      router.push(`/pathway?id=${saved.pathway.worker_pathway_id}`);
    } catch (error: unknown) {
      setAddError(error instanceof Error ? error.message : t.dashErrorTitle);
    } finally {
      setSavingId(null);
    }
  }

  const ready = data.status === "ready" ? data : null;
  const needsTest = data.status === "needs-test" ? data : null;
  const question = TEST_QUESTIONS[questionIndex];
  const roles = ready?.roles ?? [];
  const visible = useMemo(
    () =>
      roles.filter((role) => matchesRole(role, { query, sector, skill, level, pathway })),
    [roles, query, sector, skill, level, pathway],
  );
  const options = useMemo(() => facetOptions(roles), [roles]);

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {needsTest ? (
          <WorkerTestGate
            t={t}
            taking={takingTest}
            saving={savingTest}
            question={question}
            index={questionIndex}
            picked={picked}
            error={addError}
            resetting={resettingTest}
            onRetake={() => void retakeTest()}
            onStart={() => setTakingTest(true)}
            onPick={setPicked}
            onNext={() => {
              if (picked == null) return;
              const next = [...answers, picked];
              if (next.length >= TEST_QUESTIONS.length) {
                void finishTest(next);
                return;
              }
              setAnswers(next);
              setPicked(null);
              setQuestionIndex(questionIndex + 1);
            }}
          />
        ) : ready || data.status === "error" ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
                {t.vacancyEyebrow}
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {t.vacancyTitle}
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{t.vacancyBody}</p>
            </div>
            {ready ? (
              <div className="flex shrink-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setAnalysed((open) => !open)}
                  className="bg-brand rounded-full px-6 py-3 text-sm font-semibold text-white shadow-[var(--cta-shadow)]"
                >
                  {analysed ? t.vacancyShowAll : t.vacancyGapButton}
                </button>
                <button
                  type="button"
                  onClick={() => void retakeTest()}
                  disabled={resettingTest}
                  className="rounded-full border border-primary px-6 py-3 text-sm font-semibold text-primary disabled:opacity-50"
                >
                  {resettingTest ? t.vacancyTestRetaking : t.vacancyTestRetake}
                </button>
                <Link
                  href="/counsellors"
                  className="rounded-full border border-primary px-6 py-3 text-sm font-semibold text-primary"
                >
                  {t.navCounsellor}
                </Link>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted">{t.vacancyLoading}</p>
        )}

        {data.status === "error" ? (
          <section className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]">
            <h2 className="font-display text-xl font-bold">{t.dashErrorTitle}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{data.message}</p>
          </section>
        ) : null}

        {ready && roles.length === 0 ? (
          <p className="mt-8 text-sm text-muted">{t.vacancyEmpty}</p>
        ) : null}

        {ready && roles.length > 0 ? (
          <RoleFilters
            t={t}
            query={query}
            sector={sector}
            skill={skill}
            level={level}
            pathway={pathway}
            options={options}
            onQuery={setQuery}
            onSector={setSector}
            onSkill={setSkill}
            onLevel={setLevel}
            onPathway={setPathway}
          />
        ) : null}

        {ready && roles.length > 0 && visible.length === 0 ? (
          <p className="mt-8 text-sm text-muted">{t.vacancyNoMatch}</p>
        ) : null}

        {addError && !needsTest ? <p className="mt-4 text-sm text-danger">{addError}</p> : null}

        {ready && visible.length > 0 && analysed ? (
          <Analysis
            t={t}
            roles={visible}
            worker={ready.worker}
            savingId={savingId}
            onAdd={addPathway}
            onApply={(role) => setAppliedJob(role.job_role ?? t.vacancyTitle)}
          />
        ) : null}

        {ready && visible.length > 0 && !analysed ? (
          <ul className="mt-8 grid gap-3">
            {visible.map((role) => (
              <RoleCard
                key={role.nsqf_qualification_id}
                t={t}
                role={role}
                saving={savingId === role.nsqf_qualification_id}
                onAdd={
                  ready.worker && role.pathway_use !== "direct_employment"
                    ? () => addPathway(role)
                    : undefined
                }
                onApply={
                  role.pathway_use === "direct_employment"
                    ? () => setAppliedJob(role.job_role ?? t.vacancyTitle)
                    : undefined
                }
              />
            ))}
          </ul>
        ) : null}
      </div>
      {appliedJob ? (
        <ApplyModal
          t={t}
          jobTitle={appliedJob}
          onClose={() => setAppliedJob(null)}
        />
      ) : null}
    </div>
  );
}

function WorkerTestGate({
  t,
  taking,
  saving,
  question,
  index,
  picked,
  error,
  resetting,
  onRetake,
  onStart,
  onPick,
  onNext,
}: {
  t: Dictionary;
  taking: boolean;
  saving: boolean;
  question: (typeof TEST_QUESTIONS)[number] | undefined;
  index: number;
  picked: number | null;
  error: string;
  resetting: boolean;
  onRetake: () => void;
  onStart: () => void;
  onPick: (option: number) => void;
  onNext: () => void;
}) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
        {t.vacancyTestEyebrow}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
        {t.vacancyTestTitle}
      </h1>
      <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{t.vacancyTestBody}</p>
      {error ? <p className="mt-4 text-sm text-danger">{error}</p> : null}
      {saving ? <p className="mt-8 text-sm text-muted">{t.vacancyTestSaving}</p> : null}
      {resetting ? <p className="mt-8 text-sm text-muted">{t.vacancyTestRetaking}</p> : null}
      {!taking && !saving && !resetting ? (
        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onStart}
            className="bg-brand rounded-full px-6 py-3 text-sm font-semibold text-white shadow-[var(--cta-shadow)]"
          >
            {t.vacancyTestCta}
          </button>
          <button
            type="button"
            onClick={onRetake}
            className="rounded-full border border-primary px-6 py-3 text-sm font-semibold text-primary"
          >
            {t.vacancyTestRetake}
          </button>
        </div>
      ) : null}
      {taking && !saving && !resetting && question ? (
        <section className="mt-8 max-w-2xl rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]">
          <p className="text-xs font-semibold tracking-wide text-teal uppercase">
            {t.depPrompt} {index + 1} {t.depOf} {TEST_QUESTIONS.length}
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold">{t[question.prompt]}</h2>
          <div className="mt-5 grid gap-2">
            {question.options.map((option, optionIndex) => (
              <button
                key={option}
                type="button"
                onClick={() => onPick(optionIndex)}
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
            onClick={onNext}
            className="bg-brand mt-5 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            {index + 1 === TEST_QUESTIONS.length ? t.vacancyTestSubmit : t.depContinue}
          </button>
        </section>
      ) : null}
    </div>
  );
}

function Analysis({
  t,
  roles,
  worker,
  savingId,
  onAdd,
  onApply,
}: {
  t: Dictionary;
  roles: NsqfRole[];
  worker: WorkerRecord | null;
  savingId: number | null;
  onAdd: (role: NsqfRole) => void;
  onApply: (role: NsqfRole) => void;
}) {
  const profile = {
    skill: worker?.skill ?? null,
    nsqf_level: worker?.nsqf_level ?? null,
  };
  const groups = GAP_ORDER.map((level) => ({
    level,
    title: levelLabel(t, level),
    roles: roles.filter((role) => skillGapForRole(profile, role) === level),
  }));
  const otherUses = [
    ...new Set(
      roles
        .filter((role) => skillGapForRole(profile, role) == null)
        .map((role) => role.pathway_use)
        .filter((use): use is string => Boolean(use)),
    ),
  ];
  const extra = otherUses.map((use) => ({
    level: use,
    title: kindLabel(t, use),
    roles: roles.filter((role) => role.pathway_use === use),
  }));

  return (
    <div className="mt-8">
      <p className="text-sm text-muted">{t.vacancyYourSkill}</p>
      <div className="mt-6 space-y-8">
        {[...groups, ...extra].map((group) => (
          <section key={group.level}>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold">{group.title}</h2>
              <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                {group.roles.length}
              </span>
            </div>
            {group.roles.length === 0 ? (
              <p className="mt-3 text-sm text-muted">{t.rolesEmpty}</p>
            ) : (
              <ul className="mt-3 grid gap-3">
                {group.roles.map((role) => (
                  <RoleCard
                    key={role.nsqf_qualification_id}
                    t={t}
                    role={role}
                    note={gapNote(t, role)}
                    saving={savingId === role.nsqf_qualification_id}
                    onAdd={
                      worker && role.pathway_use !== "direct_employment"
                        ? () => onAdd(role)
                        : undefined
                    }
                    onApply={
                      role.pathway_use === "direct_employment"
                        ? () => onApply(role)
                        : undefined
                    }
                  />
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function gapNote(t: Dictionary, role: NsqfRole): string {
  if (role.pathway_use === "direct_employment") return t.vacancySameLevel;
  if (role.pathway_use === "upskilling") return t.vacancyOneLevel;
  return t.vacancyLevelsAbove;
}

type RoleQuery = {
  query: string;
  sector: string;
  skill: string;
  level: string;
  pathway: string;
};

function matchesRole(role: NsqfRole, filters: RoleQuery): boolean {
  if (filters.sector && role.sector !== filters.sector) return false;
  if (filters.skill && role.related_skill !== filters.skill) return false;
  if (filters.level && String(role.nsqf_level ?? "") !== filters.level) return false;
  if (filters.pathway && role.pathway_use !== filters.pathway) return false;
  const needle = filters.query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [role.job_role, role.sector, role.related_skill, role.qp_code, role.description]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}

function facetOptions(roles: NsqfRole[]) {
  return {
    sectors: unique(roles.map((role) => role.sector)),
    skills: unique(roles.map((role) => role.related_skill)),
    levels: unique(roles.map((role) => (role.nsqf_level == null ? null : String(role.nsqf_level)))),
    pathways: unique(roles.map((role) => role.pathway_use)),
  };
}

function unique(values: Array<string | null>): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );
}

function RoleFilters({
  t,
  query,
  sector,
  skill,
  level,
  pathway,
  options,
  onQuery,
  onSector,
  onSkill,
  onLevel,
  onPathway,
}: {
  t: Dictionary;
  query: string;
  sector: string;
  skill: string;
  level: string;
  pathway: string;
  options: ReturnType<typeof facetOptions>;
  onQuery: (value: string) => void;
  onSector: (value: string) => void;
  onSkill: (value: string) => void;
  onLevel: (value: string) => void;
  onPathway: (value: string) => void;
}) {
  return (
    <div className="mt-8 space-y-3">
      <input
        type="search"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        placeholder={t.vacancySearch}
        aria-label={t.vacancySearch}
        className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-foreground outline-none placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/20"
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <FilterSelect
          label={t.vacancyFilterSector}
          value={sector}
          allLabel={t.rolesFilterAll}
          options={options.sectors.map((value) => ({ value, label: value }))}
          onChange={onSector}
        />
        <FilterSelect
          label={t.vacancyFilterSkill}
          value={skill}
          allLabel={t.rolesFilterAll}
          options={options.skills.map((value) => ({ value, label: value }))}
          onChange={onSkill}
        />
        <FilterSelect
          label={t.vacancyFilterLevel}
          value={level}
          allLabel={t.rolesFilterAll}
          options={options.levels.map((value) => ({ value, label: value }))}
          onChange={onLevel}
        />
        <FilterSelect
          label={t.vacancyFilterPathway}
          value={pathway}
          allLabel={t.rolesFilterAll}
          options={options.pathways.map((value) => ({ value, label: kindLabel(t, value) }))}
          onChange={onPathway}
        />
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  allLabel,
  options,
  onChange,
}: {
  label: string;
  value: string;
  allLabel: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-medium tracking-wide text-muted uppercase">{label}</span>
      <select
        value={value}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm font-semibold text-foreground outline-none focus:border-primary"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function RoleCard({
  t,
  role,
  note,
  saving,
  onAdd,
  onApply,
}: {
  t: Dictionary;
  role: NsqfRole;
  note?: string;
  saving?: boolean;
  onAdd?: () => void;
  onApply?: () => void;
}) {
  return (
    <li className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-[var(--card-shadow)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-semibold">{role.job_role ?? "—"}</p>
        <div className="flex flex-wrap gap-2">
          {role.pathway_use ? (
            <span className="rounded-full bg-teal-soft px-2.5 py-1 text-xs font-semibold text-teal">
              {kindLabel(t, role.pathway_use)}
            </span>
          ) : null}
          {role.matches_recommendation ? (
            <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {t.vacancyRecommended}
            </span>
          ) : null}
        </div>
      </div>
      <p className="mt-1 text-sm text-muted">
        {role.sector ?? "—"} · {role.related_skill ?? "—"}
      </p>
      <p className="mt-2 text-sm">
        {t.rolesQp} {role.qp_code ?? "—"} · {t.rolesNsqf} {role.nsqf_level ?? "—"}
      </p>
      {role.description ? <p className="mt-1 text-sm text-muted">{role.description}</p> : null}
      {note ? <p className="mt-2 text-sm font-semibold text-foreground">{note}</p> : null}
      {onApply ? (
        <button
          type="button"
          onClick={onApply}
          className="bg-brand mt-3 rounded-full px-4 py-2 text-sm font-semibold text-white"
        >
          {t.vacancyApply}
        </button>
      ) : null}
      {onAdd && !onApply ? (
        <button
          type="button"
          onClick={onAdd}
          disabled={saving}
          className="mt-3 rounded-full border border-primary px-4 py-2 text-sm font-semibold text-primary disabled:opacity-50"
        >
          {saving ? t.vacancyAdding : t.vacancyAddPathway}
        </button>
      ) : null}
    </li>
  );
}

async function rolesForWorker(
  worker: WorkerRecord,
): Promise<{ roles: NsqfRole[] } | null> {
  const result = await findWorkerAssessmentResult(worker.worker_id);
  if (!result) return null;
  const roles = await listWorkerNsqfRoles(worker.worker_id);
  return { roles };
}

const NAIPUNYAM_APPLY_URL = "https://naipunyam.ap.gov.in/";

function ApplyModal({
  t,
  jobTitle,
  onClose,
}: {
  t: Dictionary;
  jobTitle: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apply-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
          {t.vacancyApply}
        </p>
        <h2 id="apply-modal-title" className="mt-2 font-display text-2xl font-bold">
          {t.vacancyApplyTitle}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">{t.vacancyApplyBody}</p>
        <p className="mt-2 text-sm font-semibold text-foreground">{jobTitle}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={NAIPUNYAM_APPLY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-brand inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t.vacancyApplyCta}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold"
          >
            {t.vacancyApplyClose}
          </button>
        </div>
      </div>
    </div>
  );
}
