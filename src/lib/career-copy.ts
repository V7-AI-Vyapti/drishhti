import type { Dictionary } from "@/lib/i18n/dictionaries";

export function goalLabel(t: Dictionary, goal: string | null): string {
  if (goal === "career_growth") return t.goalCareerGrowth;
  if (goal === "better_job") return t.goalBetterJob;
  if (goal === "career_change") return t.goalCareerChange;
  return goal ?? "—";
}

export function kindLabel(t: Dictionary, kind: string | null): string {
  if (kind === "upskilling") return t.gapModerateAction;
  if (kind === "direct_employment") return t.gapZeroAction;
  if (kind === "transition") return t.gapSignificantAction;
  if (kind === "higher_education") return t.kindHigher;
  if (kind === "employment") return t.kindEmployment;
  if (kind === "self_employment") return t.kindSelf;
  return kind ?? "—";
}

export function levelLabel(t: Dictionary, level: string | null): string {
  if (level === "significant") return t.gapSignificant;
  if (level === "moderate") return t.gapModerate;
  if (level === "zero") return t.gapZero;
  return level ?? "—";
}

export function statusLabel(t: Dictionary, status: string | null): string {
  if (status === "initial") return t.statusInitial;
  if (status === "final") return t.statusFinal;
  return status ?? "—";
}
