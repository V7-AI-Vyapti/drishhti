import { phoneKey } from "@/lib/phone";

export type WorkerRecord = {
  worker_id: number;
  sdms_id: string | null;
  full_name: string | null;
  gender: string | null;
  date_of_birth: string | null;
  age: number | null;
  phone: string | null;
  email: string | null;
  languages: string | null;
  state: string | null;
  district: string | null;
  city: string | null;
  pin_code: string | null;
  sector: string | null;
  skill: string | null;
  job_role: string | null;
  nsqf_level: number | null;
  employment_status: string | null;
  employer_name: string | null;
  employer_code: string | null;
  experience_years: number | null;
  highest_qualification: string | null;
  last_training: string | null;
  last_training_year: number | null;
  certification_status: string | null;
};

export type SkillPassportRecord = {
  skill_passport_id: number;
  qualification_summary: string | null;
  skill_summary: string | null;
  trade: string | null;
  experience_years: number | null;
  worker_id: number | null;
};

type ListMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export class VridhiApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function apiBase(): string {
  const configured = process.env.NEXT_PUBLIC_VRIDHI_API_URL?.trim();
  return (configured && configured.length > 0
    ? configured
    : "https://vriddhi-backend.v7ai.org/"
  ).replace(/\/+$/, "");
}

async function vulcanWrite<T>(method: "PATCH" | "POST", path: string, body: unknown): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  const token = process.env.NEXT_PUBLIC_VRIDHI_API_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${apiBase()}/api/v1/vulcan${path}`, {
      method,
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new VridhiApiError(`Vriddhi API is not reachable at ${apiBase()}`, 0);
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok || !payload || typeof payload !== "object" || !("data" in payload)) {
    const apiMessage =
      payload && typeof payload === "object" && "message" in payload
        ? String((payload as { message: unknown }).message)
        : null;
    throw new VridhiApiError(
      apiMessage ?? `Vriddhi API at ${apiBase()} rejected the update (${response.status}).`,
      response.status,
    );
  }
  return (payload as { data: T }).data;
}

async function vulcan<T>(path: string): Promise<{ data: T; meta: ListMeta | null }> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = process.env.NEXT_PUBLIC_VRIDHI_API_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${apiBase()}/api/v1/vulcan${path}`, {
      headers,
      cache: "no-store",
    });
  } catch {
    throw new VridhiApiError(
      `Vriddhi API is not reachable at ${apiBase()}`,
      0,
    );
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok || !body || typeof body !== "object" || !("data" in body)) {
    const apiMessage =
      body && typeof body === "object" && "message" in body
        ? String((body as { message: unknown }).message)
        : null;
    const hint =
      response.status === 401
        ? ". The Vriddhi API refused this browser request."
        : "";
    throw new VridhiApiError(
      `${apiMessage ?? `Vriddhi API at ${apiBase()} did not return worker data (${response.status}).`}${hint}`,
      response.status,
    );
  }

  const record =
    body && typeof body === "object"
      ? (body as { data?: T; meta?: ListMeta | null })
      : {};
  return { data: record.data as T, meta: record.meta ?? null };
}

function asRow(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readText(row: Record<string, unknown>, key: string): string | null {
  const value = row[key];
  if (value == null) return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function readNumber(row: Record<string, unknown>, key: string): number | null {
  const value = row[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function toWorker(value: unknown): WorkerRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const workerId = readNumber(row, "worker_id");
  if (workerId == null) return null;
  return {
    worker_id: workerId,
    sdms_id: readText(row, "sdms_id"),
    full_name: readText(row, "full_name"),
    gender: readText(row, "gender"),
    date_of_birth: readText(row, "date_of_birth"),
    age: readNumber(row, "age"),
    phone: readText(row, "phone"),
    email: readText(row, "email"),
    languages: readText(row, "languages"),
    state: readText(row, "state"),
    district: readText(row, "district"),
    city: readText(row, "city"),
    pin_code: readText(row, "pin_code"),
    sector: readText(row, "sector"),
    skill: readText(row, "skill"),
    job_role: readText(row, "job_role"),
    nsqf_level: readNumber(row, "nsqf_level"),
    employment_status: readText(row, "employment_status"),
    employer_name: readText(row, "employer_name"),
    employer_code: readText(row, "employer_code"),
    experience_years: readNumber(row, "experience_years"),
    highest_qualification: readText(row, "highest_qualification"),
    last_training: readText(row, "last_training"),
    last_training_year: readNumber(row, "last_training_year"),
    certification_status: readText(row, "certification_status"),
  };
}

function toPassport(value: unknown): SkillPassportRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "skill_passport_id");
  if (id == null) return null;
  return {
    skill_passport_id: id,
    qualification_summary: readText(row, "qualification_summary"),
    skill_summary: readText(row, "skill_summary"),
    trade: readText(row, "trade"),
    experience_years: readNumber(row, "experience_years"),
    worker_id: readNumber(row, "worker_id"),
  };
}

/**
 * Worker list search matches SDMS id, not phone, so the signed-in number
 * is matched against each page of GET /worker.
 */
export async function findWorkerByPhone(phone: string): Promise<WorkerRecord | null> {
  const target = phoneKey(phone);
  if (target.length !== 10) return null;

  for (let page = 1; page <= 20; page += 1) {
    const { data, meta } = await vulcan<unknown[]>(
      `/worker?page=${page}&limit=20&sortBy=worker_id&sortOrder=ASC`,
    );
    const rows = Array.isArray(data) ? data : [];
    const match = rows
      .map(toWorker)
      .find((worker) => worker && phoneKey(worker.phone ?? "") === target);
    if (match) {
      const viewed = await vulcan<unknown>(`/worker/${match.worker_id}`);
      return toWorker(viewed.data) ?? match;
    }
    const totalPages = meta?.totalPages ?? 1;
    if (page >= totalPages || rows.length === 0) break;
  }

  return null;
}

export async function findPassportForWorker(
  workerId: number,
): Promise<SkillPassportRecord | null> {
  const { data } = await vulcan<unknown[]>(
    `/skill_passport?worker_id=${workerId}&limit=10&sortBy=skill_passport_id&sortOrder=DESC`,
  );
  const rows = Array.isArray(data) ? data : [];
  // The list is already filtered by worker_id. The row often omits worker_id.
  const match =
    rows.map(toPassport).find((passport) => passport != null) ?? null;
  if (!match) return null;
  if (match.worker_id != null && match.worker_id !== workerId) return null;
  return { ...match, worker_id: match.worker_id ?? workerId };
}

export type GapLevel = "significant" | "moderate" | "zero";

export function isGapLevel(value: string | null): value is GapLevel {
  return value === "significant" || value === "moderate" || value === "zero";
}

export type SkillGapRecord = {
  skill_gap_id: number;
  summary: string | null;
  trade: string | null;
  level: string | null;
  worker_id: number;
};

export type ExperienceRecord = {
  experience_id: number;
  district: string | null;
  employer_name: string | null;
  role_title: string | null;
  years: number | null;
  wage_per_day: number | null;
  worker_id: number;
};

export type QualificationRecord = {
  qualification_id: number;
  qualification_name: string | null;
  board: string | null;
  year: number | null;
  worker_id: number;
};

export type CareerGoalRecord = {
  career_goal_id: number;
  goal: string | null;
  worker_id: number;
};

export type WorkerPathwayRecord = {
  worker_pathway_id: number;
  sector: string | null;
  qp_code: string | null;
  nsqf_level: number | null;
  counsellor_id: number | null;
  summary: string | null;
  pathway_kind: string | null;
  title: string | null;
  status: string | null;
  worker_id: number;
};

export type PathwayStepRecord = {
  step_id: number;
  title: string | null;
  step_order: number | null;
  detail: string | null;
  pathway_id: number;
};

export type OpportunityRecord = {
  opportunity_id: number;
  qp_code: string | null;
  nsqf_level: number | null;
  summary: string | null;
  title: string | null;
  kind: string | null;
  sdms_url: string | null;
  pathway_id: number;
};

export type DependentRecord = {
  dependent_id: number;
  full_name: string | null;
  gender: string | null;
  age: number | null;
  district: string | null;
  relationship: string | null;
  education: string | null;
  worker_id: number;
};

export type AssessmentResultRecord = {
  assessment_result_id: number;
  creative: number | null;
  analytical: number | null;
  enterprise: number | null;
  recommended_pathway: string | null;
  dependent_id: number;
};

export type DependentPathwayRecord = {
  dependent_pathway_id: number;
  sector: string | null;
  qp_code: string | null;
  nsqf_level: number | null;
  counsellor_id: number | null;
  summary: string | null;
  pathway_kind: string | null;
  title: string | null;
  status: string | null;
  chosen: boolean;
  dependent_id: number;
};

export type CounsellorRecord = {
  counsellor_id: number;
  full_name: string | null;
  phone: string | null;
  district: string | null;
  sector: string | null;
  cadre: string | null;
  registration_no: string | null;
};

export type WorkerScreen = {
  experiences: ExperienceRecord[];
  qualifications: QualificationRecord[];
  goal: CareerGoalRecord | null;
  gaps: SkillGapRecord[];
  pathways: WorkerPathwayRecord[];
  dependents: DependentRecord[];
};

async function listRows(path: string): Promise<unknown[]> {
  const { data } = await vulcan<unknown[]>(path);
  return Array.isArray(data) ? data : [];
}

function toSkillGap(value: unknown, workerId: number): SkillGapRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "skill_gap_id");
  if (id == null) return null;
  return {
    skill_gap_id: id,
    summary: readText(row, "summary"),
    trade: readText(row, "trade"),
    level: readText(row, "level"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

function toExperience(value: unknown, workerId: number): ExperienceRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "experience_id");
  if (id == null) return null;
  return {
    experience_id: id,
    district: readText(row, "district"),
    employer_name: readText(row, "employer_name"),
    role_title: readText(row, "role_title"),
    years: readNumber(row, "years"),
    wage_per_day: readNumber(row, "wage_per_day"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

function toQualification(value: unknown, workerId: number): QualificationRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "qualification_id");
  if (id == null) return null;
  return {
    qualification_id: id,
    qualification_name: readText(row, "qualification_name"),
    board: readText(row, "board"),
    year: readNumber(row, "year"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

function toGoal(value: unknown, workerId: number): CareerGoalRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "career_goal_id");
  if (id == null) return null;
  if (readNumber(row, "deleted_at") != null) return null;
  return {
    career_goal_id: id,
    goal: readText(row, "goal"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

function toWorkerPathway(value: unknown, workerId: number): WorkerPathwayRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "worker_pathway_id");
  if (id == null) return null;
  return {
    worker_pathway_id: id,
    sector: readText(row, "sector"),
    qp_code: readText(row, "qp_code"),
    nsqf_level: readNumber(row, "nsqf_level"),
    counsellor_id: readNumber(row, "counsellor_id"),
    summary: readText(row, "summary"),
    pathway_kind: readText(row, "pathway_kind"),
    title: readText(row, "title"),
    status: readText(row, "status"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

function toStep(
  value: unknown,
  pathwayId: number,
  idKey: string,
): PathwayStepRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, idKey);
  if (id == null) return null;
  return {
    step_id: id,
    title: readText(row, "title"),
    step_order: readNumber(row, "step_order"),
    detail: readText(row, "detail"),
    pathway_id: pathwayId,
  };
}

function toOpportunity(
  value: unknown,
  pathwayId: number,
  idKey: string,
): OpportunityRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, idKey);
  if (id == null) return null;
  return {
    opportunity_id: id,
    qp_code: readText(row, "qp_code"),
    nsqf_level: readNumber(row, "nsqf_level"),
    summary: readText(row, "summary"),
    title: readText(row, "title"),
    kind: readText(row, "kind"),
    sdms_url: readText(row, "sdms_url"),
    pathway_id: pathwayId,
  };
}

function toDependent(value: unknown, workerId: number): DependentRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "dependent_id");
  if (id == null) return null;
  if (readNumber(row, "deleted_at") != null) return null;
  return {
    dependent_id: id,
    full_name: readText(row, "full_name"),
    gender: readText(row, "gender"),
    age: readNumber(row, "age"),
    district: readText(row, "district"),
    relationship: readText(row, "relationship"),
    education: readText(row, "education"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

function toAssessmentResult(
  value: unknown,
  dependentId: number,
): AssessmentResultRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "assessment_result_id");
  if (id == null) return null;
  return {
    assessment_result_id: id,
    creative: readNumber(row, "creative"),
    analytical: readNumber(row, "analytical"),
    enterprise: readNumber(row, "enterprise"),
    recommended_pathway: readText(row, "recommended_pathway"),
    dependent_id: readNumber(row, "dependent_id") ?? dependentId,
  };
}

function toDependentPathway(
  value: unknown,
  dependentId: number,
): DependentPathwayRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "dependent_pathway_id");
  if (id == null) return null;
  return {
    dependent_pathway_id: id,
    sector: readText(row, "sector"),
    qp_code: readText(row, "qp_code"),
    nsqf_level: readNumber(row, "nsqf_level"),
    counsellor_id: readNumber(row, "counsellor_id"),
    summary: readText(row, "summary"),
    pathway_kind: readText(row, "pathway_kind"),
    title: readText(row, "title"),
    status: readText(row, "status"),
    chosen: row.chosen === true,
    dependent_id: readNumber(row, "dependent_id") ?? dependentId,
  };
}

function toCounsellor(value: unknown): CounsellorRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "counsellor_id");
  if (id == null) return null;
  return {
    counsellor_id: id,
    full_name: readText(row, "full_name"),
    phone: readText(row, "phone"),
    district: readText(row, "district"),
    sector: readText(row, "sector"),
    cadre: readText(row, "cadre"),
    registration_no: readText(row, "registration_no"),
  };
}

function sortSteps(steps: PathwayStepRecord[]): PathwayStepRecord[] {
  return [...steps].sort((a, b) => (a.step_order ?? 0) - (b.step_order ?? 0));
}

export async function listSkillGaps(workerId: number): Promise<SkillGapRecord[]> {
  const rows = await listRows(
    `/skill_gap?worker_id=${workerId}&limit=20&sortBy=skill_gap_id&sortOrder=ASC`,
  );
  return rows
    .map((row) => toSkillGap(row, workerId))
    .filter((row): row is SkillGapRecord => row != null);
}

export async function listExperience(workerId: number): Promise<ExperienceRecord[]> {
  const rows = await listRows(`/experience?worker_id=${workerId}&limit=20`);
  return rows
    .map((row) => toExperience(row, workerId))
    .filter((row): row is ExperienceRecord => row != null);
}

export async function listQualifications(workerId: number): Promise<QualificationRecord[]> {
  const rows = await listRows(`/qualification?worker_id=${workerId}&limit=20`);
  return rows
    .map((row) => toQualification(row, workerId))
    .filter((row): row is QualificationRecord => row != null);
}

export async function listCareerGoals(workerId: number): Promise<CareerGoalRecord[]> {
  const rows = await listRows(`/career_goal?worker_id=${workerId}&limit=20`);
  return rows
    .map((row) => toGoal(row, workerId))
    .filter((row): row is CareerGoalRecord => row != null);
}

export const CAREER_GOALS = ["career_growth", "better_job", "career_change"] as const;
export type CareerGoalName = (typeof CAREER_GOALS)[number];

const CAREER_PATHWAYS: Record<
  CareerGoalName,
  { use: string; kind: string; title: string; summary: string; target: string; missing: string }
> = {
  career_growth: {
    use: "upskilling",
    kind: "upskilling",
    title: "Upskilling",
    summary: "Short courses close a moderate gap against the next role.",
    target: "Senior skilled trade",
    missing: "supervision, blueprint reading",
  },
  better_job: {
    use: "direct_employment",
    kind: "direct_employment",
    title: "Direct employment",
    summary: "Current skills meet the role. Pathway is direct employment.",
    target: "Employment in the current trade",
    missing: "none",
  },
  career_change: {
    use: "transition",
    kind: "transition",
    title: "Career transition",
    summary: "Current trade does not meet the new role. Pathway is a transition.",
    target: "A new trade",
    missing: "new-trade foundation, bridge training",
  },
};

const CAREER_STEPS: Record<string, Array<{ title: string; detail: string }>> = {
  upskilling: [
    { title: "Short targeted course", detail: "Close the listed missing skills" },
    { title: "Practice on the current trade", detail: "Apply the course on the job" },
    { title: "Counsellor review", detail: "Move status from initial toward final" },
  ],
  direct_employment: [
    { title: "Match the current trade", detail: "Opening fits the skill passport" },
    { title: "Direct employment", detail: "Apply without a bridge course" },
    { title: "SDMS handoff", detail: "Redirect through the opportunity url" },
  ],
  transition: [
    { title: "New-trade foundation", detail: "Start the skills the current trade lacks" },
    { title: "Bridge course", detail: "Move from the old trade into the target role" },
    { title: "Transition placement", detail: "Counsellor validates the new pathway" },
  ],
  higher_education: [
    { title: "Stream and institute guidance", detail: "Degree or diploma options" },
    { title: "Entrance and scholarship support", detail: "Application checklist" },
    { title: "Education roadmap", detail: "Counsellor-validated plan" },
  ],
  employment: [
    { title: "Career cluster shortlisting", detail: "Vocational and professional roles" },
    { title: "Skill bridge courses", detail: "Portfolio and interview prep" },
    { title: "Job match", detail: "Employer or apprenticeship opening" },
  ],
  self_employment: [
    { title: "Enterprise orientation", detail: "Ideation and market basics" },
    { title: "Micro-business incubation", detail: "Mentored sprint" },
    { title: "Seed listing", detail: "SDMS self-employment scheme" },
  ],
};

export function isCareerGoal(value: string): value is CareerGoalName {
  return (CAREER_GOALS as readonly string[]).includes(value);
}

export function careerGoalForRole(role: NsqfRole): CareerGoalName {
  if (role.pathway_use === "upskilling") return "career_growth";
  if (role.pathway_use === "direct_employment" || role.pathway_use === "employment") {
    return "better_job";
  }
  return "career_change";
}

const ROLE_PIN_KEY = "vridhi-role-pathways";

export function pinRolePathway(workerId: number, careerGoalId: number, roleId: number) {
  if (typeof window === "undefined") return;
  const all = readRolePins();
  const bucket = all[String(workerId)] ?? {};
  bucket[String(careerGoalId)] = roleId;
  all[String(workerId)] = bucket;
  window.localStorage.setItem(ROLE_PIN_KEY, JSON.stringify(all));
}

export function pinnedRoleId(workerId: number, careerGoalId: number): number | null {
  const value = readRolePins()[String(workerId)]?.[String(careerGoalId)];
  return typeof value === "number" ? value : null;
}

export function findPinnedGoal(workerId: number, roleId: number): number | null {
  const bucket = readRolePins()[String(workerId)] ?? {};
  const match = Object.entries(bucket).find(([, pinned]) => pinned === roleId);
  return match ? Number(match[0]) : null;
}

function readRolePins(): Record<string, Record<string, number>> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(ROLE_PIN_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, Record<string, number>>;
  } catch {
    return {};
  }
}

/** Same goal-to-pathway mapping as the backend build, for one saved career goal. */
export function pathwayFromCareerGoal(
  goal: CareerGoalRecord,
  skill: string | null,
  roles: NsqfRole[],
  counsellors: CounsellorRecord[],
  pinnedRole?: NsqfRole | null,
): { pathway: WorkerPathwayRecord; steps: PathwayStepRecord[] } | null {
  if (!goal.goal || !isCareerGoal(goal.goal)) return null;
  const planned = CAREER_PATHWAYS[goal.goal];
  const needle = (skill ?? "").trim().toLowerCase();
  const pack =
    pinnedRole ??
    roles.find(
      (role) =>
        role.pathway_use === planned.use &&
        (role.related_skill ?? "").trim().toLowerCase() === needle,
    );
  const sector = pack?.sector ?? null;
  const title = pack?.job_role ?? planned.title;
  const counsellor =
    counsellors.find(
      (row) => row.sector === sector && row.cadre === "subject_expert",
    ) ?? counsellors.find((row) => row.cadre === "general");
  const kind =
    pinnedRole?.pathway_use && CAREER_STEPS[pinnedRole.pathway_use]
      ? pinnedRole.pathway_use
      : planned.kind;
  const pathway: WorkerPathwayRecord = {
    worker_pathway_id: -goal.career_goal_id,
    sector,
    qp_code: pack?.qp_code ?? null,
    nsqf_level: pack?.nsqf_level ?? null,
    counsellor_id: counsellor?.counsellor_id ?? null,
    summary: pack
      ? `${planned.summary} NSQF ${pack.qp_code ?? ""} ${title}.`
      : `${(skill ?? "unspecified trade").trim() || "unspecified trade"} against ${planned.target}. Missing: ${planned.missing}.`,
    pathway_kind: kind,
    title,
    status: "initial",
    worker_id: goal.worker_id,
  };
  const steps = (CAREER_STEPS[kind] ?? []).map((step, index) => ({
    step_id: goal.career_goal_id * 10 + index + 1,
    title: step.title,
    step_order: index + 1,
    detail:
      index === 0 && pathway.qp_code
        ? `${step.detail} Pack ${pathway.qp_code} at NSQF level ${pathway.nsqf_level ?? 0}.`
        : step.detail,
    pathway_id: pathway.worker_pathway_id,
  }));
  return { pathway, steps };
}

export async function createCareerGoal(
  workerId: number,
  goal: CareerGoalName,
): Promise<CareerGoalRecord> {
  const data = await vulcanWrite<unknown>("POST", "/career_goal", {
    worker_id: workerId,
    goal,
  });
  const row = toGoal(data, workerId);
  if (!row) throw new VridhiApiError("Could not save the career goal.", 500);
  return row;
}

export async function triggerBuildSkillPassport(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-skill-passport", {});
}

export async function triggerBuildSkillGap(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-skill-gap", {});
}

export async function triggerBuildPathway(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-pathway", {});
}

export async function triggerBuildPathwaySteps(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-pathway-steps", {});
}

export async function triggerBuildOpportunity(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-opportunity", {});
}

export async function triggerBuildDependentOpportunity(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-dependent-opportunity", {});
}

/**
 * Trigger build-skill-passport. If this worker already has a passport, return it
 * right away; otherwise poll until a row appears (or timeout).
 */
export async function ensureSkillPassport(
  workerId: number,
): Promise<SkillPassportRecord | null> {
  const existing = await findPassportForWorker(workerId);
  await triggerBuildSkillPassport().catch(() => undefined);
  if (existing) return existing;
  return waitForSkillPassport(workerId);
}

async function waitForSkillPassport(
  workerId: number,
): Promise<SkillPassportRecord | null> {
  let latest = await findPassportForWorker(workerId);
  for (let attempt = 0; attempt < 8; attempt += 1) {
    if (latest) return latest;
    await delayMs(1000);
    latest = await findPassportForWorker(workerId);
  }
  return latest;
}

/**
 * After a career goal is saved: passport → skill gap → pathway → steps.
 * Polls after each stage so the UI lands on a pathway that already has steps.
 */
export async function runWorkerPathwayTransforms(
  workerId: number,
  previousPathwayCount: number,
): Promise<WorkerPathwayRecord[]> {
  const existingPassport = await findPassportForWorker(workerId);
  const beforePathways = await listWorkerPathways(workerId);
  const beforeIds = new Set(beforePathways.map((row) => row.worker_pathway_id));

  await triggerBuildSkillPassport().catch(() => undefined);
  if (!existingPassport) await waitForSkillPassport(workerId);

  await triggerBuildSkillGap().catch(() => undefined);
  await waitForSkillGapGrowth(workerId);
  await triggerBuildPathway().catch(() => undefined);
  const pathways = await waitForWorkerPathwayGrowth(
    workerId,
    Math.max(previousPathwayCount, beforePathways.length),
  );
  await triggerBuildPathwaySteps().catch(() => undefined);
  const newPathways = pathways.filter((row) => !beforeIds.has(row.worker_pathway_id));
  const targets = newPathways.length > 0 ? newPathways : pathways.slice(0, 1);
  await Promise.all(
    targets.map((pathway) => waitForWorkerPathwaySteps(pathway.worker_pathway_id, 0)),
  );
  return pathways;
}

async function waitForSkillGapGrowth(workerId: number): Promise<void> {
  const before = (await listSkillGaps(workerId)).length;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    await delayMs(1000);
    const next = (await listSkillGaps(workerId)).length;
    if (next > before) return;
  }
}

async function waitForWorkerPathwayGrowth(
  workerId: number,
  previousCount: number,
): Promise<WorkerPathwayRecord[]> {
  let latest: WorkerPathwayRecord[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    latest = await listWorkerPathways(workerId);
    if (latest.length > previousCount) return latest;
    await delayMs(1200);
  }
  return latest;
}

export async function waitForWorkerPathwaySteps(
  pathwayId: number,
  previousCount = 0,
): Promise<PathwayStepRecord[]> {
  let latest: PathwayStepRecord[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    latest = await listWorkerSteps(pathwayId);
    if (latest.length > previousCount) return latest;
    await delayMs(1000);
  }
  return latest;
}

export async function waitForDependentPathwaySteps(
  pathwayId: number,
  previousCount = 0,
): Promise<PathwayStepRecord[]> {
  let latest: PathwayStepRecord[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    latest = await listDependentSteps(pathwayId);
    if (latest.length > previousCount) return latest;
    await delayMs(1000);
  }
  return latest;
}

function delayMs(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function listWorkerPathways(workerId: number): Promise<WorkerPathwayRecord[]> {
  const rows = await listRows(
    `/worker_pathway?worker_id=${workerId}&limit=50&sortBy=worker_pathway_id&sortOrder=DESC`,
  );
  return rows
    .map((row) => toWorkerPathway(row, workerId))
    .filter((row): row is WorkerPathwayRecord => row != null);
}

export async function listWorkerSteps(pathwayId: number): Promise<PathwayStepRecord[]> {
  const rows = await listRows(
    `/worker_pathway_step?worker_pathway_id=${pathwayId}&limit=20`,
  );
  return sortSteps(
    rows
      .map((row) => toStep(row, pathwayId, "worker_pathway_step_id"))
      .filter((row): row is PathwayStepRecord => row != null),
  );
}

export async function listWorkerOpportunities(
  pathwayId: number,
): Promise<OpportunityRecord[]> {
  const rows = await listRows(
    `/worker_opportunity?worker_pathway_id=${pathwayId}&limit=20`,
  );
  return rows
    .map((row) => toOpportunity(row, pathwayId, "worker_opportunity_id"))
    .filter((row): row is OpportunityRecord => row != null);
}

export type AssessmentRecord = {
  assessment_id: number;
  answers: string | null;
  dependent_id: number;
};

export type PsychometricScore = {
  creative: number;
  analytical: number;
  enterprise: number;
  recommended_pathway: "higher_education" | "employment" | "self_employment";
};

/** Same scoring as the backend `score_psychometric_assessment` tool. */
export function scorePsychometricAnswers(prompts: readonly [number, number, number]): PsychometricScore {
  const [first, second, third] = prompts;
  let creative = 0;
  let analytical = 0;
  let enterprise = 0;
  if (first === 1) creative += 1;
  if (first === 2) analytical += 1;
  if (first === 0) enterprise += 1;
  if (second === 1) creative += 1;
  if (second === 2) analytical += 1;
  if (second === 0) enterprise += 1;
  if (third === 0) enterprise += 2;
  let recommended: PsychometricScore["recommended_pathway"] = "employment";
  if (third === 2) recommended = "higher_education";
  else if (third === 0) recommended = "self_employment";
  return {
    creative: Math.round((creative / 2) * 100),
    analytical: Math.round((analytical / 2) * 100),
    enterprise: Math.round((enterprise / 4) * 100),
    recommended_pathway: recommended,
  };
}

export function parsePsychometricAnswers(value: string | null): [number, number, number] | null {
  const parts = (value ?? "").split("|").map((part) => Number(part.trim()));
  if (parts.length < 3 || parts.slice(0, 3).some((part) => !Number.isInteger(part))) return null;
  return [parts[0], parts[1], parts[2]];
}

export async function createDependent(body: {
  worker_id: number;
  full_name: string;
  gender: string;
  age: number;
  district: string;
  relationship: string;
  education: string;
}): Promise<DependentRecord> {
  const data = await vulcanWrite<unknown>("POST", "/dependent", body);
  const row = toDependent(data, body.worker_id);
  if (!row) throw new VridhiApiError("Could not create the dependent.", 500);
  return row;
}

export async function createAssessment(
  dependentId: number,
  answers: string,
): Promise<AssessmentRecord> {
  const data = await vulcanWrite<unknown>("POST", "/assessment", {
    dependent_id: dependentId,
    answers,
  });
  const row = toAssessment(data, dependentId);
  if (!row) throw new VridhiApiError("Could not save the assessment.", 500);
  return row;
}

export async function listAssessments(dependentId: number): Promise<AssessmentRecord[]> {
  const rows = await listRows(
    `/assessment?dependent_id=${dependentId}&limit=20&sortBy=assessment_id&sortOrder=DESC`,
  );
  return rows
    .map((row) => toAssessment(row, dependentId))
    .filter((row): row is AssessmentRecord => row != null);
}

export type WorkerAssessmentRecord = {
  worker_assessment_id: number;
  answers: string | null;
  worker_id: number;
};

export async function listWorkerAssessments(
  workerId: number,
): Promise<WorkerAssessmentRecord[]> {
  const rows = await listRows(
    `/worker_assessment?worker_id=${workerId}&limit=20&sortBy=worker_assessment_id&sortOrder=DESC`,
  );
  return rows
    .map((row) => toWorkerAssessment(row, workerId))
    .filter((row): row is WorkerAssessmentRecord => row != null);
}

export async function createWorkerAssessment(
  workerId: number,
  answers: string,
): Promise<WorkerAssessmentRecord> {
  const data = await vulcanWrite<unknown>("POST", "/worker_assessment", {
    worker_id: workerId,
    answers,
  });
  const row = toWorkerAssessment(data, workerId);
  if (!row) throw new VridhiApiError("Could not save the assessment.", 500);
  return row;
}

/** Queue scoring of worker psychometric answers into worker assessment results. */
export async function triggerScoreWorkerAssessment(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/score-worker-assessment", {});
}

function toWorkerAssessment(value: unknown, workerId: number): WorkerAssessmentRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "worker_assessment_id");
  if (id == null) return null;
  return {
    worker_assessment_id: id,
    answers: readText(row, "answers"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

/** Queue the psychometric scoring job for every assessment. */
export async function triggerScoreAssessment(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/score-assessment", {});
}

/** Queue pathway creation from every assessment result. */
export async function triggerBuildDependentPathways(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-dependent-pathways", {});
}

/** Queue step creation from every dependent pathway. */
export async function triggerBuildDependentPathwaySteps(): Promise<void> {
  await vulcanWrite("POST", "/entities/transform/build-dependent-pathway-steps", {});
}

function toAssessment(value: unknown, dependentId: number): AssessmentRecord | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "assessment_id");
  if (id == null) return null;
  return {
    assessment_id: id,
    answers: readText(row, "answers"),
    dependent_id: readNumber(row, "dependent_id") ?? dependentId,
  };
}

export async function listDependents(workerId: number): Promise<DependentRecord[]> {
  const rows = await listRows(`/dependent?worker_id=${workerId}&limit=20`);
  return rows
    .map((row) => toDependent(row, workerId))
    .filter((row): row is DependentRecord => row != null);
}

export async function viewDependent(dependentId: number): Promise<DependentRecord | null> {
  const { data } = await vulcan<unknown>(`/dependent/${dependentId}`);
  return toDependent(data, 0);
}

export async function listAssessmentResults(
  dependentId: number,
): Promise<AssessmentResultRecord[]> {
  const rows = await listRows(
    `/assessment_result?dependent_id=${dependentId}&limit=20&sortBy=assessment_result_id&sortOrder=DESC`,
  );
  return rows
    .map((row) => toAssessmentResult(row, dependentId))
    .filter((row): row is AssessmentResultRecord => row != null);
}

export async function listDependentPathways(
  dependentId: number,
): Promise<DependentPathwayRecord[]> {
  const rows = await listRows(`/dependent_pathway?dependent_id=${dependentId}&limit=20`);
  return rows
    .map((row) => toDependentPathway(row, dependentId))
    .filter((row): row is DependentPathwayRecord => row != null);
}

export async function listDependentSteps(pathwayId: number): Promise<PathwayStepRecord[]> {
  const rows = await listRows(
    `/dependent_pathway_step?dependent_pathway_id=${pathwayId}&limit=20`,
  );
  return sortSteps(
    rows
      .map((row) => toStep(row, pathwayId, "dependent_pathway_step_id"))
      .filter((row): row is PathwayStepRecord => row != null),
  );
}

export async function listDependentOpportunities(
  pathwayId: number,
): Promise<OpportunityRecord[]> {
  const rows = await listRows(
    `/dependent_opportunity?dependent_pathway_id=${pathwayId}&limit=20`,
  );
  return rows
    .map((row) => toOpportunity(row, pathwayId, "dependent_opportunity_id"))
    .filter((row): row is OpportunityRecord => row != null);
}

export async function listCounsellors(search?: string): Promise<CounsellorRecord[]> {
  const query = search?.trim()
    ? `/counsellor?limit=100&sortBy=full_name&sortOrder=ASC&search=${encodeURIComponent(search.trim())}`
    : "/counsellor?limit=100&sortBy=full_name&sortOrder=ASC";
  const rows = await listRows(query);
  return rows.map(toCounsellor).filter((row): row is CounsellorRecord => row != null);
}

export async function listAllWorkerPathways(): Promise<WorkerPathwayRecord[]> {
  const rows = await listRows("/worker_pathway?limit=20");
  return rows
    .map((row) => toWorkerPathway(row, 0))
    .filter((row): row is WorkerPathwayRecord => row != null);
}

export async function listAllDependentPathways(): Promise<DependentPathwayRecord[]> {
  const rows = await listRows("/dependent_pathway?limit=20");
  return rows
    .map((row) => toDependentPathway(row, 0))
    .filter((row): row is DependentPathwayRecord => row != null);
}

export async function markWorkerPathwayFinal(
  pathwayId: number,
): Promise<OpportunityRecord[]> {
  await vulcanWrite("PATCH", `/worker_pathway/${pathwayId}`, { status: "final" });
  await triggerBuildOpportunity().catch(() => undefined);
  return waitForWorkerOpportunities(pathwayId, 0);
}

export async function markDependentPathwayFinal(
  pathwayId: number,
): Promise<OpportunityRecord[]> {
  await vulcanWrite("PATCH", `/dependent_pathway/${pathwayId}`, {
    status: "final",
    chosen: true,
  });
  await triggerBuildDependentOpportunity().catch(() => undefined);
  return waitForDependentOpportunities(pathwayId, 0);
}

/**
 * For a final pathway with no opportunity rows yet: run build-opportunity and poll.
 */
export async function ensureWorkerOpportunities(
  pathwayId: number,
  status: string | null,
): Promise<OpportunityRecord[]> {
  const existing = await listWorkerOpportunities(pathwayId);
  if (existing.length > 0 || status !== "final") return existing;
  await triggerBuildOpportunity().catch(() => undefined);
  return waitForWorkerOpportunities(pathwayId, 0);
}

/**
 * For a final dependent pathway with no opportunity rows yet: run build-dependent-opportunity.
 */
export async function ensureDependentOpportunities(
  pathwayId: number,
  status: string | null,
): Promise<OpportunityRecord[]> {
  const existing = await listDependentOpportunities(pathwayId);
  if (existing.length > 0 || status !== "final") return existing;
  await triggerBuildDependentOpportunity().catch(() => undefined);
  return waitForDependentOpportunities(pathwayId, 0);
}

async function waitForWorkerOpportunities(
  pathwayId: number,
  previousCount: number,
): Promise<OpportunityRecord[]> {
  let latest: OpportunityRecord[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    latest = await listWorkerOpportunities(pathwayId);
    if (latest.length > previousCount) return latest;
    await delayMs(1000);
  }
  return latest;
}

async function waitForDependentOpportunities(
  pathwayId: number,
  previousCount: number,
): Promise<OpportunityRecord[]> {
  let latest: OpportunityRecord[] = [];
  for (let attempt = 0; attempt < 8; attempt += 1) {
    latest = await listDependentOpportunities(pathwayId);
    if (latest.length > previousCount) return latest;
    await delayMs(1000);
  }
  return latest;
}

export async function chooseDependentPathway(pathwayId: number, siblingIds: number[]): Promise<void> {
  await vulcanWrite("PATCH", `/dependent_pathway/${pathwayId}`, { chosen: true });
  await Promise.all(
    siblingIds
      .filter((id) => id !== pathwayId)
      .map((id) => vulcanWrite("PATCH", `/dependent_pathway/${id}`, { chosen: false })),
  );
}

const DEPENDENT_PIN_KEY = "vridhi-dependent-choice";

export function pinDependentPathway(pathway: DependentPathwayRecord) {
  if (typeof window === "undefined") return;
  const all = readDependentPins();
  all[String(pathway.dependent_id)] = pathway;
  window.localStorage.setItem(DEPENDENT_PIN_KEY, JSON.stringify(all));
}

export function pinnedDependentPathway(dependentId: number): DependentPathwayRecord | null {
  const value = readDependentPins()[String(dependentId)];
  if (!value || value.dependent_id !== dependentId) return null;
  return value;
}

function readDependentPins(): Record<string, DependentPathwayRecord> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(DEPENDENT_PIN_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, DependentPathwayRecord>;
  } catch {
    return {};
  }
}

export function stepsForPathwayKind(kind: string, pathwayId: number): PathwayStepRecord[] {
  return (CAREER_STEPS[kind] ?? []).map((step, index) => ({
    step_id: Math.abs(pathwayId) * 10 + index + 1,
    title: step.title,
    step_order: index + 1,
    detail: step.detail,
    pathway_id: pathwayId,
  }));
}

export async function viewCounsellor(counsellorId: number): Promise<CounsellorRecord | null> {
  const { data } = await vulcan<unknown>(`/counsellor/${counsellorId}`);
  return toCounsellor(data);
}

export async function loadWorkerScreen(workerId: number): Promise<WorkerScreen> {
  const [experiences, qualifications, goals, gaps, pathways, dependents] = await Promise.all([
    listExperience(workerId),
    listQualifications(workerId),
    listCareerGoals(workerId),
    listSkillGaps(workerId),
    listWorkerPathways(workerId),
    listDependents(workerId),
  ]);
  return {
    experiences,
    qualifications,
    goal: goals[0] ?? null,
    gaps,
    pathways,
    dependents,
  };
}

export type NsqfRole = {
  nsqf_qualification_id: number;
  sector: string | null;
  job_role: string | null;
  qp_code: string | null;
  nsqf_level: number | null;
  related_skill: string | null;
  pathway_use: string | null;
  description: string | null;
};

export const ROLE_PATHWAY_USE: Record<GapLevel, string> = {
  significant: "transition",
  moderate: "upskilling",
  zero: "direct_employment",
};

/** Gap bucket from the catalog pathway_use on that job role. */
export function skillGapForRole(
  _worker: { skill: string | null; nsqf_level: number | null },
  role: NsqfRole,
): GapLevel {
  if (role.pathway_use === ROLE_PATHWAY_USE.zero) return "zero";
  if (role.pathway_use === ROLE_PATHWAY_USE.moderate) return "moderate";
  return "significant";
}

function toNsqfRole(value: unknown): NsqfRole | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "nsqf_qualification_id");
  if (id == null) return null;
  return {
    nsqf_qualification_id: id,
    sector: readText(row, "sector"),
    job_role: readText(row, "job_role"),
    qp_code: readText(row, "qp_code"),
    nsqf_level: readNumber(row, "nsqf_level"),
    related_skill: readText(row, "related_skill"),
    pathway_use: readText(row, "pathway_use"),
    description: readText(row, "description"),
  };
}

export async function listNsqfRoles(): Promise<NsqfRole[]> {
  const rows = await listRows(
    "/nsqf_qualification?limit=100&sortBy=nsqf_qualification_id&sortOrder=ASC",
  );
  return rows
    .map(toNsqfRole)
    .filter((row): row is NsqfRole => row != null);
}

export function keptDependentPathway(
  pathways: DependentPathwayRecord[],
  recommended: string | null,
): DependentPathwayRecord | null {
  return (
    pathways.find((pathway) => pathway.pathway_kind === recommended) ??
    pathways.find((pathway) => pathway.chosen) ??
    null
  );
}
