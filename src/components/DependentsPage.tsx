"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/context";
import { useSession } from "@/lib/use-session";
import {
  createDependent,
  findWorkerByPhone,
  listDependents,
  type DependentRecord,
  type WorkerRecord,
} from "@/lib/vridhi-api";

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; worker: WorkerRecord | null; dependents: DependentRecord[] };

const emptyForm = {
  full_name: "",
  relationship: "",
  gender: "",
  age: "",
  education: "",
  district: "",
};

export function DependentsPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const session = useSession("/dependents");
  const [data, setData] = useState<LoadState>({ status: "loading" });
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (session.status === "out" || session.status === "pending") router.replace("/login");
  }, [router, session.status]);

  useEffect(() => {
    if (session.status !== "in") return;
    let cancelled = false;
    findWorkerByPhone(session.phone)
      .then(async (worker) => {
        const dependents = worker ? await listDependents(worker.worker_id) : [];
        if (!cancelled) {
          setData({ status: "ready", worker, dependents });
          setForm((current) =>
            current.district ? current : { ...current, district: worker?.district ?? "" },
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
  }, [session, t.dashErrorTitle]);

  return (
    <div className="section-glow">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <Link href="/dashboard" className="text-sm font-semibold text-primary hover:underline">
          ← {t.progBack}
        </Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-teal">
          {t.dashDependents}
        </p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{t.depTitle}</h1>
          {data.status === "ready" && data.worker ? (
            <button
              type="button"
              onClick={() => setAdding((open) => !open)}
              className="bg-brand rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            >
              {t.depAdd}
            </button>
          ) : null}
        </div>

        {adding && data.status === "ready" && data.worker ? (
          <AddDependentForm
            worker={data.worker}
            form={form}
            saving={saving}
            error={formError}
            onChange={setForm}
            onSubmit={async () => {
              const age = Number(form.age);
              if (
                !form.full_name.trim() ||
                !form.relationship.trim() ||
                !form.gender ||
                !form.education.trim() ||
                !form.district.trim() ||
                !Number.isInteger(age) ||
                age < 1
              ) {
                setFormError(t.depRequired);
                return;
              }
              setSaving(true);
              setFormError("");
              try {
                const created = await createDependent({
                  worker_id: data.worker!.worker_id,
                  full_name: form.full_name.trim(),
                  relationship: form.relationship.trim(),
                  gender: form.gender,
                  age,
                  education: form.education.trim(),
                  district: form.district.trim(),
                });
                router.push(`/dependents/${created.dependent_id}/test`);
              } catch (error: unknown) {
                setFormError(error instanceof Error ? error.message : t.dashErrorTitle);
                setSaving(false);
              }
            }}
          />
        ) : null}

        {data.status === "loading" || session.status === "loading" ? (
          <p className="mt-8 text-sm text-muted">{t.depLoading}</p>
        ) : null}

        {data.status === "error" ? (
          <p className="mt-6 text-sm text-muted">{data.message}</p>
        ) : null}

        {data.status === "ready" && data.dependents.length === 0 ? (
          <p className="mt-8 text-sm text-muted">{t.depEmpty}</p>
        ) : null}

        {data.status === "ready" && data.dependents.length > 0 ? (
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {data.dependents.map((dependent) => (
              <Link
                key={dependent.dependent_id}
                href={`/dependents/${dependent.dependent_id}`}
                className="rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)] transition hover:-translate-y-0.5"
              >
                <h2 className="font-display text-xl font-bold">{dependent.full_name}</h2>
                <p className="mt-1 text-sm text-muted">
                  {dependent.relationship} · {dependent.age ?? "—"} · {dependent.education}
                </p>
                <p className="mt-2 text-sm">{dependent.district}</p>
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function AddDependentForm({
  worker,
  form,
  saving,
  error,
  onChange,
  onSubmit,
}: {
  worker: WorkerRecord;
  form: typeof emptyForm;
  saving: boolean;
  error: string;
  onChange: (form: typeof emptyForm) => void;
  onSubmit: () => void;
}) {
  const { t } = useLanguage();
  const field =
    "mt-1 w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary";

  return (
    <form
      className="mt-6 rounded-3xl border border-border bg-surface p-6 shadow-[var(--card-shadow)]"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          {t.fieldName}
          <input
            value={form.full_name}
            onChange={(event) => onChange({ ...form, full_name: event.target.value })}
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.depRelationship}
          <input
            value={form.relationship}
            onChange={(event) => onChange({ ...form, relationship: event.target.value })}
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.depGender}
          <select
            value={form.gender}
            onChange={(event) => onChange({ ...form, gender: event.target.value })}
            className={field}
          >
            <option value="">{t.rolesFilterAll}</option>
            <option value="Female">{t.depFemale}</option>
            <option value="Male">{t.depMale}</option>
            <option value="Other">{t.depOther}</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          {t.depAge}
          <input
            inputMode="numeric"
            value={form.age}
            onChange={(event) => onChange({ ...form, age: event.target.value.replace(/\D/g, "") })}
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.depEducation}
          <input
            value={form.education}
            onChange={(event) => onChange({ ...form, education: event.target.value })}
            className={field}
          />
        </label>
        <label className="block text-sm font-medium">
          {t.depDistrict}
          <input
            value={form.district}
            placeholder={worker.district ?? ""}
            onChange={(event) => onChange({ ...form, district: event.target.value })}
            className={field}
          />
        </label>
      </div>
      {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
      <button
        type="submit"
        disabled={saving}
        className="bg-brand mt-5 rounded-full px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
      >
        {saving ? t.depSaving : t.depSave}
      </button>
    </form>
  );
}
