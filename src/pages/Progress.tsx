import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import BackgroundManager from "../common/components/backgrounds/BackgroundManager";
import {
  PROGRESS,
  formatProgressDate,
  type ProgressData,
  type ProgressProject,
  type ProgressStage,
} from "../data/progress";

/**
 * Label and colour per stage, from the theme tokens so every theme keeps the
 * contrast it already guarantees (same approach as the case-study StatusBadge).
 */
const STAGES: Record<ProgressStage, { label: string; classes: string }> = {
  idea: { label: "Idea", classes: "ans-bg-th-muted ans-text-th-muted-fg" },
  prd: { label: "Spec", classes: "ans-bg-th-muted ans-text-th-muted-fg" },
  planned: {
    label: "Planned",
    classes: "ans-bg-th-muted ans-text-th-muted-fg",
  },
  building: {
    label: "Building",
    classes: "ans-bg-th-accent-subtle ans-text-th-accent",
  },
  beta: { label: "Beta", classes: "ans-bg-th-warning/15 ans-text-th-warning" },
  live: { label: "Live", classes: "ans-bg-th-success/15 ans-text-th-success" },
  done: { label: "Done", classes: "ans-bg-th-accent-subtle ans-text-th-accent" },
  paused: { label: "Paused", classes: "ans-bg-th-muted ans-text-th-muted-fg" },
};

function StageBadge({ stage }: { stage: ProgressStage }) {
  const { label, classes } = STAGES[stage];
  return (
    <span
      className={`ans-inline-flex ans-shrink-0 ans-items-center ans-rounded-full ans-px-2.5 ans-py-0.5 ans-text-0 ans-font-inter-2 ${classes}`}
    >
      {label}
    </span>
  );
}

function PercentBar({ name, percent }: { name: string; percent: number }) {
  return (
    <div className="ans-flex ans-flex-col ans-gap-1.5">
      <div className="ans-flex ans-items-baseline ans-gap-1.5">
        <span className="ans-text-6 ans-font-inter-3 ans-leading-7 ans-tabular-nums ans-text-th-accent">
          {percent}%
        </span>
        <span className="ans-text-0 ans-text-th-muted-fg">complete</span>
      </div>
      <div
        role="progressbar"
        aria-label={`${name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="ans-h-1.5 ans-w-full ans-overflow-hidden ans-rounded-full ans-bg-th-muted"
      >
        <div
          className="ans-h-full ans-rounded-full ans-bg-th-accent"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

function ProgressCard({ project }: { project: ProgressProject }) {
  return (
    <article className="ans-flex ans-h-full ans-flex-col ans-gap-4 ans-rounded-lg ans-border ans-border-th-border/40 ans-bg-th-surface/80 ans-p-5 ans-shadow-md ans-backdrop-blur-sm ans-transition-colors hover:ans-border-th-accent/50">
      <header className="ans-flex ans-items-start ans-justify-between ans-gap-3">
        <h3 className="ans-text-3 ans-font-inter-3 ans-leading-9 ans-text-th-fg">
          {project.name}
        </h3>
        <StageBadge stage={project.stage} />
      </header>
      <PercentBar name={project.name} percent={project.percent_done} />
      <p className="ans-text-1 ans-leading-10 ans-text-th-secondary-fg">
        {project.one_liner}
      </p>
      <div className="ans-mt-auto ans-flex ans-flex-col ans-gap-1 ans-border-t ans-border-th-border/30 ans-pt-3">
        <span className="ans-text-0 ans-font-inter-2 ans-uppercase ans-text-th-muted-fg">
          Next
        </span>
        <p className="ans-text-1 ans-leading-10 ans-text-th-fg">
          {project.next_step}
        </p>
        <p className="ans-mt-1 ans-text-0 ans-text-th-muted-fg">
          Updated{" "}
          <time dateTime={project.last_activity}>
            {formatProgressDate(project.last_activity)}
          </time>
        </p>
      </div>
    </article>
  );
}

/**
 * Sections in reading order: what is out there first, then what is being
 * built, what is planned, what is on hold, and finished builds last.
 */
const GROUPS: { id: string; label: string; stages: ProgressStage[] }[] = [
  { id: "live", label: "Live", stages: ["live"] },
  { id: "building", label: "In progress", stages: ["beta", "building"] },
  { id: "planned", label: "Planned", stages: ["planned", "prd", "idea"] },
  { id: "paused", label: "On hold", stages: ["paused"] },
  { id: "done", label: "Done", stages: ["done"] },
];

export const SORTS = {
  priority: { label: "Priority", compare: (a: ProgressProject, b: ProgressProject) => a.priority - b.priority },
  progress: {
    label: "Most complete",
    compare: (a: ProgressProject, b: ProgressProject) =>
      b.percent_done - a.percent_done || a.priority - b.priority,
  },
  updated: {
    label: "Recently updated",
    compare: (a: ProgressProject, b: ProgressProject) =>
      b.last_activity.localeCompare(a.last_activity) || a.priority - b.priority,
  },
  name: {
    label: "Name (A–Z)",
    compare: (a: ProgressProject, b: ProgressProject) => a.name.localeCompare(b.name),
  },
} as const;
export type SortKey = keyof typeof SORTS;

const groupOf = (stage: ProgressStage) =>
  GROUPS.find((g) => g.stages.includes(stage))?.id ?? "planned";

const matches = (project: ProgressProject, query: string) => {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [project.name, project.one_liner, project.next_step, STAGES[project.stage].label]
    .join(" ")
    .toLowerCase()
    .includes(q);
};

const CONTROL =
  "ans-rounded-lg ans-border ans-border-th-border/60 ans-bg-th-surface/80 ans-px-3 ans-py-2 ans-text-1 ans-text-th-fg focus:ans-border-th-accent ans-outline-none";

function CardGrid({ projects }: { projects: ProgressProject[] }) {
  return (
    <ol
      role="list"
      className="ans-grid ans-list-none ans-grid-cols-1 ans-gap-5 sm:ans-grid-cols-2 lg:ans-grid-cols-3 xl:ans-grid-cols-4"
    >
      {projects.map((project) => (
        <li key={project.id}>
          <ProgressCard project={project} />
        </li>
      ))}
    </ol>
  );
}

/** The page body, independent of the data module so tests can pass fixtures. */
export function ProgressList({ data }: { data: ProgressData }) {
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("priority");
  const [grouped, setGrouped] = useState(true);

  const visible = useMemo(
    () =>
      data.projects
        .filter((p) => matches(p, query))
        .filter((p) => !groupFilter || groupOf(p.stage) === groupFilter)
        .sort(SORTS[sort].compare),
    [data.projects, query, groupFilter, sort],
  );

  const counts = GROUPS.map((g) => ({
    ...g,
    count: data.projects.filter((p) => matches(p, query) && g.stages.includes(p.stage)).length,
  })).filter((g) => g.count > 0 || g.id === groupFilter);

  const filtered = query.trim() !== "" || groupFilter !== null;
  const clear = () => {
    setQuery("");
    setGroupFilter(null);
  };

  return (
    <section className="ans-mx-auto ans-flex ans-w-full ans-max-w-7xl ans-flex-col ans-gap-8 ans-px-4 ans-py-10 ans-text-th-fg sm:ans-px-6 sm:ans-py-14">
      <motion.header
        className="ans-flex ans-flex-col ans-gap-3"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="ans-text-6 ans-font-inter-3 ans-text-th-accent retro-glow sm:ans-text-7">
          What I&apos;m building
        </h1>
        <p className="ans-max-w-3xl ans-text-3 ans-leading-8 ans-text-th-secondary-fg">
          The side projects I&apos;m working on outside my day job, with how far
          along each one is and what comes next.
        </p>
        <p className="ans-text-1 ans-text-th-muted-fg">
          Updated{" "}
          <time dateTime={data.generated}>
            {formatProgressDate(data.generated)}
          </time>
        </p>
      </motion.header>

      {data.projects.length === 0 ? (
        <p className="ans-text-2 ans-text-th-muted-fg">
          Nothing to show right now.
        </p>
      ) : (
        <>
          <div
            role="search"
            className="ans-flex ans-flex-col ans-gap-4 ans-rounded-lg ans-border ans-border-th-border/40 ans-bg-th-surface/60 ans-p-4 ans-backdrop-blur-sm"
          >
            <div className="ans-flex ans-flex-col ans-gap-3 md:ans-flex-row md:ans-items-center">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects…"
                aria-label="Search projects"
                className={`${CONTROL} ans-w-full md:ans-flex-1`}
              />
              <div className="ans-flex ans-flex-wrap ans-items-center ans-gap-3">
                <label className="ans-flex ans-items-center ans-gap-2 ans-text-1 ans-text-th-secondary-fg">
                  Sort
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortKey)}
                    className={CONTROL}
                  >
                    {(Object.keys(SORTS) as SortKey[]).map((key) => (
                      <option key={key} value={key}>
                        {SORTS[key].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ans-flex ans-cursor-pointer ans-items-center ans-gap-2 ans-text-1 ans-text-th-secondary-fg">
                  <input
                    type="checkbox"
                    checked={grouped}
                    onChange={(e) => setGrouped(e.target.checked)}
                  />
                  Group by status
                </label>
              </div>
            </div>
            <div
              role="group"
              aria-label="Filter by status"
              className="ans-flex ans-flex-wrap ans-gap-2"
            >
              <button
                type="button"
                aria-pressed={groupFilter === null}
                onClick={() => setGroupFilter(null)}
                className={`ans-rounded-full ans-border ans-px-3 ans-py-1 ans-text-1 ans-transition-colors ${
                  groupFilter === null
                    ? "ans-border-th-accent ans-bg-th-accent-subtle ans-text-th-accent"
                    : "ans-border-th-border/50 ans-text-th-secondary-fg hover:ans-border-th-accent/60"
                }`}
              >
                All <span className="ans-tabular-nums">{data.projects.filter((p) => matches(p, query)).length}</span>
              </button>
              {counts.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={groupFilter === g.id}
                  onClick={() => setGroupFilter(groupFilter === g.id ? null : g.id)}
                  className={`ans-rounded-full ans-border ans-px-3 ans-py-1 ans-text-1 ans-transition-colors ${
                    groupFilter === g.id
                      ? "ans-border-th-accent ans-bg-th-accent-subtle ans-text-th-accent"
                      : "ans-border-th-border/50 ans-text-th-secondary-fg hover:ans-border-th-accent/60"
                  }`}
                >
                  {g.label} <span className="ans-tabular-nums">{g.count}</span>
                </button>
              ))}
            </div>
            <p className="ans-text-0 ans-text-th-muted-fg" aria-live="polite">
              Showing {visible.length} of {data.projects.length} projects
              {filtered && (
                <>
                  {" · "}
                  <button
                    type="button"
                    onClick={clear}
                    className="ans-text-th-accent hover:ans-underline"
                  >
                    Clear filters
                  </button>
                </>
              )}
            </p>
          </div>

          {visible.length === 0 ? (
            <p className="ans-text-2 ans-text-th-muted-fg">
              No projects match. Try another word or clear the filters.
            </p>
          ) : grouped ? (
            GROUPS.map((g) => {
              const inGroup = visible.filter((p) => g.stages.includes(p.stage));
              if (inGroup.length === 0) return null;
              return (
                <section key={g.id} aria-labelledby={`group-${g.id}`} className="ans-flex ans-flex-col ans-gap-4">
                  <h2
                    id={`group-${g.id}`}
                    className="ans-flex ans-items-baseline ans-gap-2 ans-text-4 ans-font-inter-3 ans-text-th-fg"
                  >
                    {g.label}
                    <span className="ans-text-1 ans-font-inter-1 ans-tabular-nums ans-text-th-muted-fg">
                      {inGroup.length}
                    </span>
                  </h2>
                  <CardGrid projects={inGroup} />
                </section>
              );
            })
          ) : (
            <CardGrid projects={visible} />
          )}
        </>
      )}
    </section>
  );
}

/** `/progress`. */
export default function Progress() {
  return (
    <BackgroundManager showGrid showGradient gradientIntensity="low">
      <ProgressList data={PROGRESS} />
    </BackgroundManager>
  );
}
