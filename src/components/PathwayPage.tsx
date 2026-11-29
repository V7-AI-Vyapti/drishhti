"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { goalLabel, kindLabel, statusLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";
import {
  CAREER_GOALS,
  createCareerGoal,
  findWorkerByPhone,
  listCareerGoals,
  listCounsellors,
  listNsqfRoles,
  ensureWorkerOpportunities,
  listWorkerPathways,
  listWorkerSteps,
  pathwayFromCareerGoal,
  pinnedRoleId,
  runWorkerPathwayTransforms,
  viewCounsellor,
  type CareerGoalName,
  type CounsellorRecord,
  type OpportunityRecord,
  type PathwayStepRecord,
  type WorkerPathwayRecord,
} from "@/lib/vridhi-api";

type Ready = {
  status: "ready";
  workerId: number | null;
  pathways: WorkerPathwayRecord[];
  pathway: WorkerPathwayRecord | null;
  steps: PathwayStepRecord[];
  opportunities: OpportunityRecord[];
  counsellor: CounsellorRecord | null;
  localSteps: Record<number, PathwayStepRecord[]>;
};

type LoadState = { status: "loading" } | { status: "error"; message: string } | Ready;

export function PathwayPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedId = Number(searchParams.get("id"));
  const session = useSession("/pathway");
  const [data, setData] = useState<LoadState>({ status: "loading" });
  const [adding, setAdding] = useState(false);
  const [goal, setGoal] = useState<CareerGoalName>("career_growth");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [enrolTitle, setEnrolTitle] = useState<string | null>(null);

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
              workerId: null,
              pathways: [],
              pathway: null,
              steps: [],
              opportunities: [],
              counsellor: null,
              localSteps: {},
            });
          }
          return;
        }
        const [stored, goals, roles, counsellors] = await Promise.all([
          listWorkerPathways(worker.worker_id),
          listCareerGoals(worker.worker_id),
          listNsqfRoles(),
          listCounsellors(),
        ]);
        const localSteps: Record<number, PathwayStepRecord[]> = {};
        const coveredKind = new Set(stored.map((row) => row.pathway_kind));
        const coveredQp = new Set(stored.map((row) => row.qp_code).filter((code): code is string => Boolean(code)));
        const drafted = goals.flatMap((item) => {
          const pin = pinnedRoleId(worker.worker_id, item.career_goal_id);
          const pinned = pin == null ? null : roles.find((role) => role.nsqf_qualification_id === pin);
          const built = pathwayFromCareerGoal(item, worker.skill, roles, counsellors, pinned);
          if (!built) return [];
          if (built.pathway.qp_code && coveredQp.has(built.pathway.qp_code)) return [];
          if (!pinned && coveredKind.has(built.pathway.pathway_kind)) return [];
          if (built.pathway.qp_code) coveredQp.add(built.pathway.qp_code);
          coveredKind.add(built.pathway.pathway_kind);
          localSteps[built.pathway.worker_pathway_id] = built.steps;
          return [built.pathway];
        });
        const pathways = [...stored, ...drafted];
        const pathway =
          pathways.find((row) => row.worker_pathway_id === requestedId) ?? pathways[0] ?? null;
        if (!pathway) {
          if (!cancelled) {
            setData({
              status: "ready",
              workerId: worker.worker_id,
              pathways,
              pathway: null,
              steps: [],
              opportunities: [],
              counsellor: null,
              localSteps,
            });
          }
          return;
        }
        const local = localSteps[pathway.worker_pathway_id];
        const [steps, opportunities, counsellor] = local
          ? [[...local], [] as OpportunityRecord[], pathway.counsellor_id ? await viewCounsellor(pathway.counsellor_id) : null]
          : await Promise.all([
              listWorkerSteps(pathway.worker_pathway_id),
              ensureWorkerOpportunities(pathway.worker_pathway_id, pathway.status),
              pathway.counsellor_id ? viewCounsellor(pathway.counsellor_id) : Promise.resolve(null),
            ]);
        if (!cancelled) {
          setData({
            status: "ready",
            workerId: worker.worker_id,
            pathways,
            pathway,
            steps,
            opportunities,
            counsellor,
            localSteps,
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
  }, [requestedId, session, t.dashErrorTitle]);

  const ready = data.status === "ready" ? data : null;

  async function saveGoal() {
    if (!ready?.workerId) return;
    setSaving(true);
    setFormError("");
    setNotice("");
    try {
      const before = ready.pathways.filter((row) => row.worker_pathway_id > 0).length;
      const saved = await createCareerGoal(ready.workerId, goal);
      const pathways = await runWorkerPathwayTransforms(ready.workerId, before);
      const newest = pathways[0] ?? null;
      const matching =
        pathways.find((row) => row.pathway_kind === pathwayKind(goal)) ?? newest;
      setAdding(false);
      if (matching && matching.worker_pathway_id > 0) {
        router.replace(`/pathway?id=${matching.worker_pathway_id}`);
        return;
      }
      setNotice(t.pathGoalSaved);
      router.replace(`/pathway?id=${-saved.career_goal_id}`);
    } catch (reason: unknown) {
      setFormError(reason instanceof Error ? reason.message : t.dashErrorTitle);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
          {t.navWorkerPathway}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t.navWorkerPathway}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{t.pathWorkerBody}</p>
        {ready?.workerId ? (
          <button
            type="button"
            onClick={() => {
              setAdding((open) => !open);
              setFormError("");
              setNotice("");
            }}
            className="bg-brand mt-6 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t.pathAdd}
          </button>
        ) : null}
        {adding && ready?.workerId ? (
          <form
            className="mt-4 max-w-xl rounded-3xl border border-border bg-surface p-5"
            onSubmit={(event) => {
              event.preventDefault();
              void saveGoal();
            }}
          >
            <label className="block text-sm font-semibold" htmlFor="career-goal">
              {t.pathGoal}
            </label>
            <select
              id="career-goal"
              value={goal}
              onChange={(event) => setGoal(event.target.value as CareerGoalName)}
              className="mt-2 w-full rounded-2xl border border-border bg-surface px-3 py-2.5 text-sm"
            >
              {CAREER_GOALS.map((item) => (
                <option key={item} value={item}>
                  {goalLabel(t, item)}
                </option>
              ))}
            </select>
            {formError ? <p className="mt-3 text-sm text-danger">{formError}</p> : null}
            <button
              type="submit"
              disabled={saving}
              className="bg-brand mt-4 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? t.pathSaving : t.pathSave}
            </button>
          </form>
        ) : null}
        {notice ? <p className="mt-4 text-sm text-muted">{notice}</p> : null}

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.pathLoading}</p>
        ) : null}

        {data.status === "error" ? (
          <section className="mt-6 rounded-3xl border border-border bg-surface p-6">
            <h2 className="font-display text-xl font-bold">{t.dashErrorTitle}</h2>
            <p className="mt-2 text-sm text-muted">{data.message}</p>
          </section>
        ) : null}

        {ready && ready.pathways.length === 0 ? (
          <p className="mt-8 text-sm text-muted">{t.pathEmpty}</p>
        ) : null}

        {ready && ready.pathways.length > 0 ? (
          <div className="mt-8 grid gap-3">
            {ready.pathways.map((item) => {
              const selected = item.worker_pathway_id === ready.pathway?.worker_pathway_id;
              return (
                <div
                  key={item.worker_pathway_id}
                  className={`rounded-3xl border p-5 ${
                    selected ? "border-primary bg-primary/5" : "border-border bg-surface"
                  }`}
                >
                  <Link href={`/pathway?id=${item.worker_pathway_id}`} className="block">
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-full bg-teal-soft px-3 py-1 text-xs font-semibold text-teal">
                        {kindLabel(t, item.pathway_kind)}
                      </span>
                      <span className="rounded-full border border-border px-3 py-1 text-xs font-semibold">
                        {statusLabel(t, item.status)}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-xl font-bold">{item.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted">{item.summary}</p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setEnrolTitle(item.title ?? t.navWorkerPathway)}
                    className="bg-brand mt-4 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    {t.pathEnrol}
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {ready?.pathway ? (
          <PathwayDetail
            t={t}
            pathway={ready.pathway}
            steps={ready.steps}
            opportunities={ready.opportunities}
            counsellor={ready.counsellor}
            onEnrol={setEnrolTitle}
          />
        ) : null}

        {enrolTitle ? (
          <EnrolModal t={t} title={enrolTitle} onClose={() => setEnrolTitle(null)} />
        ) : null}
      </div>
    </div>
  );
}

const NAIPUNYAM_ENROL_URL = "https://naipunyam.ap.gov.in/";

function PathwayDetail({
  t,
  pathway,
  steps,
  opportunities,
  counsellor,
  onEnrol,
}: {
  t: Dictionary;
  pathway: WorkerPathwayRecord;
  steps: PathwayStepRecord[];
  opportunities: OpportunityRecord[];
  counsellor: CounsellorRecord | null;
  onEnrol: (title: string) => void;
}) {
  return (
    <div className="mt-8">
      <dl className="grid gap-4 sm:grid-cols-3">
        <Fact label={t.pathSector} value={pathway.sector} />
        <Fact label={t.rolesQp} value={pathway.qp_code} />
        <Fact
          label={t.rolesNsqf}
          value={pathway.nsqf_level == null ? null : String(pathway.nsqf_level)}
        />
      </dl>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">{t.pathSteps}</h2>
        <ol className="mt-4 space-y-3">
          {steps.map((step) => (
            <li
              key={step.step_id}
              className="rounded-2xl border border-border bg-surface px-4 py-4 shadow-[var(--card-shadow)]"
            >
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                {step.step_order}
              </p>
              <p className="mt-1 font-semibold">{step.title}</p>
              <p className="mt-1 text-sm text-muted">{step.detail}</p>
              <button
                type="button"
                onClick={() => onEnrol(step.title ?? pathway.title ?? t.pathEnrol)}
                className="bg-brand mt-3 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
              >
                {t.pathEnrol}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">{t.pathOpportunity}</h2>
        {opportunities.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t.pathOpportunityEmpty}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {opportunities.map((opportunity) => (
              <li
                key={opportunity.opportunity_id}
                className="rounded-2xl border border-border bg-surface p-4"
              >
                <p className="font-semibold">{opportunity.title}</p>
                <p className="mt-1 text-sm text-muted">{opportunity.summary}</p>
                <button
                  type="button"
                  onClick={() => onEnrol(opportunity.title ?? pathway.title ?? t.pathEnrol)}
                  className="bg-brand mt-4 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
                >
                  {t.pathEnrol}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <ContactCounsellor counsellor={counsellor} />
    </div>
  );
}

function EnrolModal({
  t,
  title,
  onClose,
}: {
  t: Dictionary;
  title: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="enrol-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
          {t.pathEnrol}
        </p>
        <h2 id="enrol-modal-title" className="mt-2 font-display text-2xl font-bold">
          {t.pathEnrolTitle}
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted">{t.pathEnrolBody}</p>
        <p className="mt-2 text-sm font-semibold text-foreground">{title}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href={NAIPUNYAM_ENROL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-brand inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t.pathEnrolCta}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold"
          >
            {t.pathEnrolClose}
          </button>
        </div>
      </div>
    </div>
  );
}

function ContactCounsellor({ counsellor }: { counsellor: CounsellorRecord | null }) {
  const { t } = useLanguage();
  return (
    <section className="mt-10 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]">
      <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
        {t.counselContact}
      </p>
      <h2 className="mt-2 font-display text-2xl font-bold">
        {counsellor?.full_name ?? t.counselList}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t.counselBody}</p>
      {counsellor ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span>
            {counsellor.district} · {cadreLabel(t, counsellor.cadre)} · {counsellor.sector}
          </span>
          {counsellor.phone ? (
            <a href={`tel:${counsellor.phone}`} className="font-semibold text-primary">
              {t.counselPhone} {counsellor.phone}
            </a>
          ) : null}
          <Link
            href={`/counsellors/${counsellor.counsellor_id}`}
            className="bg-brand rounded-full px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t.counselCaseload} →
          </Link>
        </div>
      ) : (
        <Link
          href="/counsellors"
          className="bg-brand mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-semibold text-white"
        >
          {t.counselList} →
        </Link>
      )}
    </section>
  );
}

function pathwayKind(goal: CareerGoalName): string {
  if (goal === "better_job") return "direct_employment";
  if (goal === "career_change") return "transition";
  return "upskilling";
}

function cadreLabel(t: Dictionary, cadre: string | null): string {
  if (cadre === "subject_expert") return t.cadreExpert;
  if (cadre === "general") return t.cadreGeneral;
  return cadre ?? "—";
}

function Fact({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-2xl border border-border bg-surface px-4 py-4">
      <dt className="text-xs font-medium tracking-wide text-muted uppercase">{label}</dt>
      <dd className="mt-1 font-semibold">{value ?? "—"}</dd>
    </div>
  );
}
