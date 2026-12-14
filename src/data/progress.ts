import rawProgress from "./progress.json";

/**
 * Typed loader for `progress.json`, the data behind `/progress`.
 *
 * The JSON is generated outside this repo by a private build script that
 * filters it down to an allow-list of public fields. This module re-checks
 * that contract on the way in: an unexpected key, an unknown stage or a
 * malformed value throws rather than reaching the page, and the guard test
 * in progress.test.ts fails the build on the same conditions.
 */

export const PROGRESS_STAGES = [
  "idea",
  "prd",
  "planned",
  "building",
  "beta",
  "live",
  "done",
  "paused",
] as const;

export type ProgressStage = (typeof PROGRESS_STAGES)[number];

/** Every key a project entry may carry. Anything else is a leak. */
export const PROGRESS_FIELDS = [
  "id",
  "name",
  "one_liner",
  "stage",
  "percent_done",
  "last_activity",
  "next_step",
  "priority",
] as const;

/** Every top-level key the file may carry. */
export const PROGRESS_TOP_LEVEL_FIELDS = ["generated", "projects"] as const;

export interface ProgressProject {
  id: string;
  name: string;
  one_liner: string;
  stage: ProgressStage;
  /** 0–100, against the project's own V1 definition. */
  percent_done: number;
  /** YYYY-MM-DD. */
  last_activity: string;
  next_step: string;
  /** 1 is highest. */
  priority: number;
}

export interface ProgressData {
  /** YYYY-MM-DD the file was generated. */
  generated: string;
  /** Sorted by priority, highest first. */
  projects: ProgressProject[];
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStage(value: unknown): value is ProgressStage {
  return PROGRESS_STAGES.includes(value as ProgressStage);
}

function unexpectedKeys(
  record: Record<string, unknown>,
  allowed: readonly string[],
): string[] {
  return Object.keys(record).filter((key) => !allowed.includes(key));
}

function parseProject(value: unknown, index: number): ProgressProject {
  const where = `progress.json projects[${index}]`;
  if (!isRecord(value)) throw new Error(`${where} is not an object`);

  const extra = unexpectedKeys(value, PROGRESS_FIELDS);
  if (extra.length > 0) {
    throw new Error(
      `${where} has keys that are not allowed: ${extra.join(", ")}`,
    );
  }

  const {
    id,
    name,
    one_liner,
    stage,
    percent_done,
    last_activity,
    next_step,
    priority,
  } = value;
  if (!isText(id)) throw new Error(`${where}.id must be a non-empty string`);
  if (!isText(name))
    throw new Error(`${where}.name must be a non-empty string`);
  if (!isText(one_liner)) {
    throw new Error(`${where}.one_liner must be a non-empty string`);
  }
  if (!isText(next_step)) {
    throw new Error(`${where}.next_step must be a non-empty string`);
  }
  if (!isStage(stage))
    throw new Error(`${where}.stage "${String(stage)}" is unknown`);
  if (
    !Number.isInteger(percent_done) ||
    (percent_done as number) < 0 ||
    (percent_done as number) > 100
  ) {
    throw new Error(`${where}.percent_done must be an integer 0-100`);
  }
  if (!isIsoDate(last_activity)) {
    throw new Error(`${where}.last_activity must be a YYYY-MM-DD date`);
  }
  if (!Number.isInteger(priority) || (priority as number) < 1) {
    throw new Error(`${where}.priority must be a positive integer`);
  }

  return {
    id,
    name,
    one_liner,
    stage,
    percent_done: percent_done as number,
    last_activity,
    next_step,
    priority: priority as number,
  };
}

/** Validates raw progress data and returns it sorted by priority. */
export function parseProgress(input: unknown): ProgressData {
  if (!isRecord(input)) throw new Error("progress.json is not an object");

  const extra = unexpectedKeys(input, PROGRESS_TOP_LEVEL_FIELDS);
  if (extra.length > 0) {
    throw new Error(
      `progress.json has top-level keys that are not allowed: ${extra.join(", ")}`,
    );
  }
  if (!isIsoDate(input.generated)) {
    throw new Error("progress.json generated must be a YYYY-MM-DD date");
  }
  if (!Array.isArray(input.projects)) {
    throw new Error("progress.json projects must be an array");
  }

  const projects = input.projects
    .map(parseProject)
    .sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));

  return { generated: input.generated, projects };
}

export const PROGRESS: ProgressData = parseProgress(rawProgress);

/** Formats a YYYY-MM-DD date as "13 Dec 2026", independent of the viewer's time zone. */
export function formatProgressDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}
