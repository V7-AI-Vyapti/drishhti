"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { kindLabel, statusLabel } from "@/lib/career-copy";
import { useLanguage } from "@/lib/i18n/context";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useSession } from "@/lib/use-session";
import {
  finaliseDependentPathway,
  finaliseWorkerPathway,
  listCounsellorCaseload,
  listCounsellors,
  listDependentSteps,
  listWorkerSteps,
  viewCounsellor,
  type CaseloadPathway,
  type CounsellorRecord,
  type PathwayStepRecord,
} from "@/lib/vridhi-api";

type Caseload = {
  counsellor: CounsellorRecord | null;
  workers: CaseloadPathway[];
  dependents: CaseloadPathway[];
};

export function CounsellorListPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/counsellors");
  const [rows, setRows] = useState<CounsellorRecord[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    let cancelled = false;
    listCounsellors()
      .then((counsellors) => {
        if (!cancelled) setRows(counsellors);
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : t.dashErrorTitle);
      });
    return () => {
      cancelled = true;
    };
  }, [session.status, t.dashErrorTitle]);

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <p className="text-xs font-semibold tracking-[0.16em] text-teal uppercase">
          {t.counselList}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t.navCounsellor}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted">{t.gapCounsellorBody}</p>
        {error ? <p className="mt-4 text-sm text-muted">{error}</p> : null}
        {rows == null && !error ? <p className="mt-6 text-sm text-muted">{t.pathLoading}</p> : null}
        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {(rows ?? []).map((counsellor) => (
            <Link
              key={counsellor.counsellor_id}
              href={`/counsellors/${counsellor.counsellor_id}`}
              className="rounded-3xl border border-border bg-surface p-5 shadow-[var(--card-shadow)]"
            >
              <p className="font-display text-lg font-bold">{counsellor.full_name}</p>
              <p className="mt-1 text-sm text-muted">
                {counsellor.district} · {cadreLabel(t, counsellor.cadre)} · {counsellor.sector}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CounsellorDetailPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const counsellorId = Number(params.id);
  const session = useSession(`/counsellors/${params.id}`);
  const [data, setData] = useState<Caseload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [steps, setSteps] = useState<PathwayStepRecord[]>([]);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in" || !Number.isFinite(counsellorId)) return;
    let cancelled = false;
    Promise.all([viewCounsellor(counsellorId), listCounsellorCaseload(counsellorId)])
      .then(([counsellor, caseload]) => {
        if (cancelled) return;
        setData({
          counsellor,
          workers: caseload.filter((row) => row.person === "worker"),
          dependents: caseload.filter((row) => row.person === "dependent"),
        });
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : t.dashErrorTitle);
      });
    return () => {
      cancelled = true;
    };
  }, [counsellorId, session.status, t.dashErrorTitle]);

  useEffect(() => {
    if (!openKey || !data) return;
    const [kind, idText] = openKey.split(":");
    const id = Number(idText);
    const rows = kind === "worker" ? data.workers : data.dependents;
    const embedded = rows.find((row) => row.id === id)?.steps ?? [];
    if (embedded.length > 0) {
      setSteps(embedded);
      return;
    }
    const load = kind === "worker" ? listWorkerSteps(id) : listDependentSteps(id);
    let cancelled = false;
    load
      .then((next) => {
        if (!cancelled) setSteps(next);
      })
      .catch(() => {
        if (!cancelled) setSteps([]);
      });
    return () => {
      cancelled = true;
    };
  }, [data, openKey]);

  async function markFinal(kind: "worker" | "dependent", id: number) {
    const key = `${kind}:${id}`;
    setSaving(key);
    setError(null);
    try {
      if (kind === "worker") await finaliseWorkerPathway(id);
      else await finaliseDependentPathway(id);
      setData((current) => {
        if (!current) return current;
        if (kind === "worker") {
          return {
            ...current,
            workers: current.workers.map((row) =>
              row.id === id ? { ...row, status: "final" } : row,
            ),
          };
        }
        return {
          ...current,
          dependents: current.dependents.map((row) =>
            row.id === id ? { ...row, status: "final", chosen: true } : row,
          ),
        };
      });
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : t.dashErrorTitle);
    } finally {
      setSaving(null);
    }
  }

  const empty = data != null && data.workers.length === 0 && data.dependents.length === 0;

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/counsellors" className="text-sm font-semibold text-primary hover:underline">
          ← {t.counselBackList}
        </Link>
        {data?.counsellor ? (
          <>
            <h1 className="mt-6 font-display text-3xl font-bold">{data.counsellor.full_name}</h1>
            <p className="mt-2 text-sm text-muted">
              {data.counsellor.district} · {cadreLabel(t, data.counsellor.cadre)} ·{" "}
              {data.counsellor.sector}
            </p>
            {data.counsellor.phone ? (
              <a href={`tel:${data.counsellor.phone}`} className="mt-3 inline-flex font-semibold text-primary">
                {t.counselPhone} {data.counsellor.phone}
              </a>
            ) : null}
          </>
        ) : null}
        {error ? <p className="mt-4 text-sm text-muted">{error}</p> : null}
        {data == null && !error ? <p className="mt-6 text-sm text-muted">{t.pathLoading}</p> : null}
        {empty ? <p className="mt-6 text-sm text-muted">{t.counselEmpty}</p> : null}

        {data && data.workers.length > 0 ? (
          <section className="mt-8">
            <h2 className="font-display text-xl font-bold">{t.counselWorkers}</h2>
            <ul className="mt-3 space-y-3">
              {data.workers.map((pathway) => (
                <PathwayRow
                  key={pathway.id}
                  title={pathway.title}
                  kind={pathway.pathway_kind}
                  status={pathway.status}
                  open={openKey === `worker:${pathway.id}`}
                  steps={openKey === `worker:${pathway.id}` ? steps : []}
                  saving={saving === `worker:${pathway.id}`}
                  onOpen={() =>
                    setOpenKey((current) =>
                      current === `worker:${pathway.id}` ? null : `worker:${pathway.id}`,
                    )
                  }
                  onFinal={() => markFinal("worker", pathway.id)}
                  t={t}
                />
              ))}
            </ul>
          </section>
        ) : null}

        {data && data.dependents.length > 0 ? (
          <section className="mt-8">
            <h2 className="font-display text-xl font-bold">{t.counselDependents}</h2>
            <ul className="mt-3 space-y-3">
              {data.dependents.map((pathway) => (
                <PathwayRow
                  key={pathway.id}
                  title={pathway.title}
                  kind={pathway.pathway_kind}
                  status={pathway.status}
                  chosen={pathway.chosen}
                  open={openKey === `dependent:${pathway.id}`}
                  steps={openKey === `dependent:${pathway.id}` ? steps : []}
                  saving={saving === `dependent:${pathway.id}`}
                  onOpen={() =>
                    setOpenKey((current) =>
                      current === `dependent:${pathway.id}` ? null : `dependent:${pathway.id}`,
                    )
                  }
                  onFinal={() => markFinal("dependent", pathway.id)}
                  t={t}
                />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function PathwayRow({
  title,
  kind,
  status,
  chosen,
  open,
  steps,
  saving,
  onOpen,
  onFinal,
  t,
}: {
  title: string | null;
  kind: string | null;
  status: string | null;
  chosen?: boolean;
  open: boolean;
  steps: PathwayStepRecord[];
  saving: boolean;
  onOpen: () => void;
  onFinal: () => void;
  t: Dictionary;
}) {
  return (
    <li className="rounded-2xl border border-border bg-surface p-4">
      <button type="button" onClick={onOpen} className="w-full text-left">
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted">
          {kindLabel(t, kind)} · {statusLabel(t, status)}
          {chosen ? ` · ${t.depChosen}` : ""}
        </p>
      </button>
      {status !== "final" ? (
        <button
          type="button"
          onClick={onFinal}
          disabled={saving}
          className="mt-3 rounded-full border border-border px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          {t.counselMarkFinal}
        </button>
      ) : null}
      {open ? (
        <ol className="mt-3 space-y-2">
          {steps.map((step) => (
            <li key={step.step_id} className="text-sm">
              <span className="font-semibold">
                {step.step_order}. {step.title}
              </span>
              <span className="text-muted"> — {step.detail}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </li>
  );
}

function cadreLabel(t: Dictionary, cadre: string | null): string {
  if (cadre === "subject_expert") return t.cadreExpert;
  if (cadre === "general") return t.cadreGeneral;
  return cadre ?? "—";
}
