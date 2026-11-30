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
    : "https://vriddhi-be.v7ai.org/"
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
  const failed =
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    (payload as { success: unknown }).success === false;
  if (failed || !response.ok || !payload || typeof payload !== "object" || !("data" in payload)) {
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

function readFlag(value: unknown): boolean {
  return value === true || value === 1 || value === "true" || value === "1";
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

function readPassport(value: unknown): SkillPassportRecord | null {
  if (Array.isArray(value)) {
    return value.map(toPassport).find((passport) => passport != null) ?? null;
  }
  return toPassport(value);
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

/** Last 10 digits. `+91` and a bare mobile number are the same worker. */
export async function findWorkerByPhone(phone: string): Promise<WorkerRecord | null> {
  const target = phoneKey(phone);
  if (target.length !== 10) return null;
  const { data } = await vulcan<unknown[]>(
    `/worker-by-phone?phone=${encodeURIComponent(target)}`,
  );
  const rows = Array.isArray(data) ? data : [];
  return toWorker(rows[0]) ?? null;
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

/** Queues one skill-passport row per worker. The job runs after this returns. */
export async function triggerBuildSkillPassport(): Promise<void> {
  await vulcanWrite<unknown>("POST", "/entities/transform/build-skill-passport", {});
}

const PASSPORT_BUILD_ATTEMPTS = 15;
const PASSPORT_BUILD_WAIT_MS = 2000;

/**
 * Returns this worker's passport. When none is stored, starts the
 * build-skill-passport tool and polls until that worker's row appears.
 */
export async function ensureSkillPassport(
  workerId: number,
  signal?: { cancelled: boolean },
): Promise<SkillPassportRecord | null> {
  const current = await findPassportForWorker(workerId);
  if (current || signal?.cancelled) return current;
  await triggerBuildSkillPassport();
  for (let attempt = 0; attempt < PASSPORT_BUILD_ATTEMPTS; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, PASSPORT_BUILD_WAIT_MS));
    if (signal?.cancelled) return null;
    const built = await findPassportForWorker(workerId);
    if (built) return built;
  }
  return null;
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
  const linked =
    readNumber(row, "worker_pathway_id") ??
    readNumber(row, "dependent_pathway_id") ??
    readNumber(row, "pathway_id") ??
    pathwayId;
  const order = readNumber(row, "step_order");
  const id = readNumber(row, idKey) ?? (order == null ? null : linked * 100 + order);
  if (id == null) return null;
  return {
    step_id: id,
    title: readText(row, "title"),
    step_order: order,
    detail: readText(row, "detail"),
    pathway_id: linked,
  };
}

function firstDataRow(data: unknown): Record<string, unknown> | null {
  if (Array.isArray(data)) return asRow(data[0]);
  return asRow(data);
}

function dataRows(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  return data == null ? [] : [data];
}

function nestedSteps(
  value: unknown,
  pathwayId: number,
  idKey: string,
): PathwayStepRecord[] {
  const row = asRow(value);
  const raw = row && Array.isArray(row.steps) ? row.steps : [];
  return sortSteps(
    raw
      .map((item) => toStep(item, pathwayId, idKey))
      .filter((item): item is PathwayStepRecord => item != null),
  );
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
    chosen: readFlag(row.chosen),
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
  const row = toDependent(firstDataRow(data) ?? data, body.worker_id);
  if (!row) throw new VridhiApiError("Could not create the dependent.", 500);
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

/** Stores the three psychometric answers. Scoring is a separate tool. */
export async function createWorkerAssessment(
  workerId: number,
  answers: string,
): Promise<WorkerAssessmentRecord> {
  const data = await vulcanWrite<unknown>("POST", "/worker_assessment", {
    worker_id: workerId,
    answers,
  });
  const row = toWorkerAssessment(asRow(data) ?? firstDataRow(data), workerId);
  if (!row) throw new VridhiApiError("Could not save the psychometric test.", 500);
  return row;
}

export async function findWorkerAssessmentResult(
  workerId: number,
  workerAssessmentId?: number,
): Promise<WorkerAssessmentResult | null> {
  const assessment =
    workerAssessmentId == null ? "" : `&worker_assessment_id=${workerAssessmentId}`;
  const { data } = await vulcan<unknown[]>(
    `/worker_assessment_result?worker_id=${workerId}${assessment}&limit=10&sortBy=worker_assessment_result_id&sortOrder=DESC`,
  );
  const rows = Array.isArray(data) ? data : [];
  return toWorkerAssessmentResult(rows[0], workerId);
}

/** Scores the answers already saved for this worker. Does not create another answer row. */
export async function scoreSavedWorkerAssessment(
  workerId: number,
): Promise<WorkerAssessmentResult> {
  const data = await vulcanWrite<unknown>("POST", "/worker-assessment/score", {
    worker_id: workerId,
  });
  const row = toWorkerAssessmentResult(firstDataRow(data), workerId);
  if (!row) throw new VridhiApiError("Could not score the psychometric test.", 500);
  return row;
}

/** Deletes this worker's psychometric answers and scores. */
export async function resetWorkerAssessment(workerId: number): Promise<{
  worker_id: number;
  removed_assessments: number;
  removed_results: number;
}> {
  const data = await vulcanWrite<unknown>("POST", "/worker-assessment/reset", {
    worker_id: workerId,
  });
  const row = firstDataRow(data) ?? {};
  return {
    worker_id: readNumber(row, "worker_id") ?? workerId,
    removed_assessments: readNumber(row, "removed_assessments") ?? 0,
    removed_results: readNumber(row, "removed_results") ?? 0,
  };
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

/** A new test appends another set. Screens show the newest three for this dependent. */
export async function listDependentPathways(
  dependentId: number,
): Promise<DependentPathwayRecord[]> {
  const rows = await listRows(
    `/dependent_pathway?dependent_id=${dependentId}&limit=50&sortBy=dependent_pathway_id&sortOrder=DESC`,
  );
  return rows
    .map((row) => toDependentPathway(row, dependentId))
    .filter((row): row is DependentPathwayRecord => row != null)
    .sort((a, b) => b.dependent_pathway_id - a.dependent_pathway_id)
    .slice(0, 3);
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


export async function viewCounsellor(counsellorId: number): Promise<CounsellorRecord | null> {
  const { data } = await vulcan<unknown>(`/counsellor/${counsellorId}`);
  return toCounsellor(data);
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
  matches_recommendation: boolean;
  worker_assessment_result_id: number | null;
  recommended_pathway: string | null;
};

export const ROLE_PATHWAY_USE: Record<GapLevel, string> = {
  significant: "transition",
  moderate: "upskilling",
  zero: "direct_employment",
};

/** Gap bucket for the three trade packs. Film and dependent packs are not a gap. */
export function skillGapForRole(
  _worker: { skill: string | null; nsqf_level: number | null },
  role: NsqfRole,
): GapLevel | null {
  if (role.pathway_use === ROLE_PATHWAY_USE.zero) return "zero";
  if (role.pathway_use === ROLE_PATHWAY_USE.moderate) return "moderate";
  if (role.pathway_use === ROLE_PATHWAY_USE.significant) return "significant";
  return null;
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
    matches_recommendation: row.matches_recommendation === true,
    worker_assessment_result_id: readNumber(row, "worker_assessment_result_id"),
    recommended_pathway: readText(row, "recommended_pathway"),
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

/** NSQF job roles the backend selected for one worker. */
export async function listWorkerNsqfRoles(workerId: number): Promise<NsqfRole[]> {
  const rows = await listRows(`/worker-nsqf-roles?worker_id=${workerId}`);
  return rows
    .map(toNsqfRole)
    .filter((row): row is NsqfRole => row != null);
}

export function keptDependentPathway(
  pathways: DependentPathwayRecord[],
  recommended: string | null,
): DependentPathwayRecord | null {
  return (
    pathways.find((pathway) => pathway.chosen) ??
    pathways.find((pathway) => pathway.pathway_kind === recommended) ??
    null
  );
}

export type WorkerAssessmentResult = {
  worker_assessment_result_id: number;
  creative: number | null;
  analytical: number | null;
  enterprise: number | null;
  recommended_pathway: string | null;
  worker_id: number;
};

export type WorkerCareer = {
  worker: WorkerRecord | null;
  passport: SkillPassportRecord | null;
  goals: CareerGoalRecord[];
  gaps: SkillGapRecord[];
  pathways: WorkerPathwayRecord[];
  steps: PathwayStepRecord[];
  assessment: WorkerAssessmentResult | null;
};

function toWorkerAssessmentResult(
  value: unknown,
  workerId: number,
): WorkerAssessmentResult | null {
  const row = asRow(value);
  if (!row) return null;
  const id = readNumber(row, "worker_assessment_result_id");
  if (id == null) return null;
  return {
    worker_assessment_result_id: id,
    creative: readNumber(row, "creative"),
    analytical: readNumber(row, "analytical"),
    enterprise: readNumber(row, "enterprise"),
    recommended_pathway: readText(row, "recommended_pathway"),
    worker_id: readNumber(row, "worker_id") ?? workerId,
  };
}

const emptyCareer = (worker: WorkerRecord | null): WorkerCareer => ({
  worker,
  passport: null,
  goals: [],
  gaps: [],
  pathways: [],
  steps: [],
  assessment: null,
});

/** Passport, goal, gap, pathways, steps, and the worker test result for one person. */
export async function loadWorkerCareer(workerId: number): Promise<WorkerCareer> {
  const { data } = await vulcan<unknown>(`/worker-career?worker_id=${workerId}`);
  const row = firstDataRow(data);
  if (!row) return emptyCareer(null);
  const worker = toWorker(row.worker) ?? null;
  const fromPathways = pathwaysAndSteps(row.pathways, workerId);
  const looseSteps = Array.isArray(row.steps)
    ? sortSteps(
        row.steps
          .map((item) => toStep(item, 0, "worker_pathway_step_id"))
          .filter((item): item is PathwayStepRecord => item != null),
      )
    : [];
  const snapshotPassport = readPassport(row.passport);
  return {
    worker,
    passport: snapshotPassport ?? (await findPassportForWorker(workerId)),
    goals: arrayOf(row.goals)
      .map((item) => toGoal(item, workerId))
      .filter((item): item is CareerGoalRecord => item != null),
    gaps: arrayOf(row.gaps)
      .map((item) => toSkillGap(item, workerId))
      .filter((item): item is SkillGapRecord => item != null),
    pathways: fromPathways.pathways,
    steps: mergeSteps(fromPathways.steps, looseSteps),
    assessment: toWorkerAssessmentResult(row.assessment_result, workerId),
  };
}

function arrayOf(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function pathwaysAndSteps(
  value: unknown,
  workerId: number,
): { pathways: WorkerPathwayRecord[]; steps: PathwayStepRecord[] } {
  const pathways: WorkerPathwayRecord[] = [];
  const steps: PathwayStepRecord[] = [];
  for (const item of arrayOf(value)) {
    const pathway = toWorkerPathway(item, workerId);
    if (!pathway || pathway.worker_pathway_id <= 0) continue;
    pathways.push(pathway);
    steps.push(...nestedSteps(item, pathway.worker_pathway_id, "worker_pathway_step_id"));
  }
  return { pathways, steps };
}

function mergeSteps(primary: PathwayStepRecord[], extra: PathwayStepRecord[]): PathwayStepRecord[] {
  const seen = new Set(primary.map((step) => `${step.pathway_id}:${step.step_id}`));
  const merged = [...primary];
  for (const step of extra) {
    const key = `${step.pathway_id}:${step.step_id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(step);
  }
  return sortSteps(merged);
}

export function stepsForPathway(
  steps: PathwayStepRecord[],
  pathwayId: number,
): PathwayStepRecord[] {
  return sortSteps(steps.filter((step) => step.pathway_id === pathwayId));
}

/** Scores the three answers and stores the worker assessment result. */
export async function scoreWorkerAssessment(
  workerId: number,
  answers: string,
): Promise<WorkerAssessmentResult> {
  const data = await vulcanWrite<unknown>("POST", "/worker-assessment-score", {
    worker_id: workerId,
    answers,
  });
  const row = toWorkerAssessmentResult(firstDataRow(data), workerId);
  if (!row) throw new VridhiApiError("Could not score the assessment.", 500);
  return row;
}

export type SavedWorkerPathway = {
  pathway: WorkerPathwayRecord;
  steps: PathwayStepRecord[];
};

/**
 * Creates one pathway for the worker.
 * Pass the tapped role id. Omit it when the worker picked a goal and not a role.
 */
export async function createWorkerPathway(input: {
  worker_id: number;
  goal: CareerGoalName;
  nsqf_qualification_id?: number;
}): Promise<SavedWorkerPathway> {
  const body: Record<string, unknown> = {
    worker_id: input.worker_id,
    goal: input.goal,
  };
  if (input.nsqf_qualification_id != null) {
    body.nsqf_qualification_id = input.nsqf_qualification_id;
  }
  const data = await vulcanWrite<unknown>("POST", "/worker-pathway", body);
  const raw = firstDataRow(data);
  const pathway = raw ? toWorkerPathway(raw, input.worker_id) : null;
  if (!pathway || pathway.worker_pathway_id <= 0) {
    throw new VridhiApiError("Could not save the pathway.", 500);
  }
  return {
    pathway,
    steps: raw ? nestedSteps(raw, pathway.worker_pathway_id, "worker_pathway_step_id") : [],
  };
}

export type DependentPathwayBundle = {
  pathway: DependentPathwayRecord;
  steps: PathwayStepRecord[];
};

/** Scores a dependent and returns the three pathways, each with steps. */
export async function saveDependentAssessment(
  dependentId: number,
  answers: string,
): Promise<DependentPathwayBundle[]> {
  const data = await vulcanWrite<unknown>("POST", "/dependent-assessment", {
    dependent_id: dependentId,
    answers,
  });
  return dataRows(data).flatMap((item) => {
    const pathway = toDependentPathway(item, dependentId);
    if (!pathway || pathway.dependent_pathway_id <= 0) return [];
    return [
      {
        pathway,
        steps: nestedSteps(item, pathway.dependent_pathway_id, "dependent_pathway_step_id"),
      },
    ];
  });
}

/**
 * Keeps a different dependent pathway. The assessment already marks one row chosen.
 * Call this only when the person taps an alternative.
 */
export async function chooseDependentPathway(
  dependentId: number,
  pathwayKind: string,
): Promise<DependentPathwayRecord> {
  const data = await vulcanWrite<unknown>("POST", "/dependent-pathway/choose", {
    dependent_id: dependentId,
    pathway_kind: pathwayKind,
  });
  const pathway = toDependentPathway(firstDataRow(data), dependentId);
  if (!pathway || pathway.dependent_pathway_id <= 0) {
    throw new VridhiApiError("Could not keep that pathway.", 500);
  }
  return { ...pathway, chosen: true };
}

/** The third answer is the recommended dependent pathway kind. */
export function dependentKindFromAnswers(answers: string): "higher_education" | "self_employment" | "employment" {
  const third = answers.split("|")[2];
  if (third === "2") return "higher_education";
  if (third === "0") return "self_employment";
  return "employment";
}

export type CaseloadPathway = {
  person: "worker" | "dependent";
  id: number;
  title: string | null;
  pathway_kind: string | null;
  status: string | null;
  chosen: boolean;
  summary: string | null;
  sector: string | null;
  qp_code: string | null;
  nsqf_level: number | null;
  counsellor_id: number | null;
  steps: PathwayStepRecord[];
};

export async function listCounsellorCaseload(counsellorId: number): Promise<CaseloadPathway[]> {
  const rows = await listRows(`/counsellor-caseload?counsellor_id=${counsellorId}`);
  return rows
    .map(toCaseloadPathway)
    .filter((row): row is CaseloadPathway => row != null);
}

function toCaseloadPathway(value: unknown): CaseloadPathway | null {
  const row = asRow(value);
  if (!row) return null;
  const person = readText(row, "person");
  const workerId = readNumber(row, "worker_pathway_id");
  const dependentId = readNumber(row, "dependent_pathway_id");
  const isDependent = person === "dependent" || (person !== "worker" && dependentId != null && workerId == null);
  const id = isDependent ? dependentId : workerId;
  if (id == null || id <= 0) return null;
  const idKey = isDependent ? "dependent_pathway_step_id" : "worker_pathway_step_id";
  return {
    person: isDependent ? "dependent" : "worker",
    id,
    title: readText(row, "title"),
    pathway_kind: readText(row, "pathway_kind"),
    status: readText(row, "status"),
    chosen: readFlag(row.chosen),
    summary: readText(row, "summary"),
    sector: readText(row, "sector"),
    qp_code: readText(row, "qp_code"),
    nsqf_level: readNumber(row, "nsqf_level"),
    counsellor_id: readNumber(row, "counsellor_id"),
    steps: nestedSteps(row, id, idKey),
  };
}

/** Marks a worker pathway final and returns its opportunity. */
export async function finaliseWorkerPathway(pathwayId: number): Promise<OpportunityRecord | null> {
  const data = await vulcanWrite<unknown>("POST", "/worker-opportunity", {
    worker_pathway_id: pathwayId,
  });
  return toOpportunity(firstDataRow(data), pathwayId, "worker_opportunity_id");
}

/** Marks a dependent pathway final and returns its opportunity. */
export async function finaliseDependentPathway(
  pathwayId: number,
): Promise<OpportunityRecord | null> {
  const data = await vulcanWrite<unknown>("POST", "/dependent-opportunity", {
    dependent_pathway_id: pathwayId,
  });
  return toOpportunity(firstDataRow(data), pathwayId, "dependent_opportunity_id");
}

export function scoreFromResult(
  result: { creative: number | null; analytical: number | null; enterprise: number | null; recommended_pathway: string | null } | null,
): PsychometricScore | null {
  if (!result) return null;
  const recommended = result.recommended_pathway;
  return {
    creative: result.creative ?? 0,
    analytical: result.analytical ?? 0,
    enterprise: result.enterprise ?? 0,
    recommended_pathway:
      recommended === "higher_education" || recommended === "self_employment" || recommended === "employment"
        ? recommended
        : "employment",
  };
}
