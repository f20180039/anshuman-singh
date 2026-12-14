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
        <h2 className="ans-text-3 ans-font-inter-3 ans-leading-9 ans-text-th-fg">
          {project.name}
        </h2>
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

/** Count of projects per stage, in the order the stages are defined. */
function StageSummary({ projects }: { projects: ProgressProject[] }) {
  const counts = (Object.keys(STAGES) as ProgressStage[])
    .map((stage) => ({
      stage,
      count: projects.filter((p) => p.stage === stage).length,
    }))
    .filter(({ count }) => count > 0);
  return (
    <ul
      aria-label="Projects by stage"
      className="ans-flex ans-list-none ans-flex-wrap ans-gap-2"
    >
      {counts.map(({ stage, count }) => (
        <li
          key={stage}
          className="ans-flex ans-items-center ans-gap-2 ans-rounded-full ans-border ans-border-th-border/40 ans-bg-th-surface/60 ans-py-1 ans-pl-1 ans-pr-3 ans-text-1 ans-text-th-secondary-fg"
        >
          <StageBadge stage={stage} />
          <span className="ans-tabular-nums">{count}</span>
        </li>
      ))}
    </ul>
  );
}

/** The page body, independent of the data module so tests can pass fixtures. */
export function ProgressList({ data }: { data: ProgressData }) {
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
          The side projects I&apos;m working on outside my day job, most
          important first, with how far along each one is and what comes next.
        </p>
        <p className="ans-text-1 ans-text-th-muted-fg">
          Updated{" "}
          <time dateTime={data.generated}>
            {formatProgressDate(data.generated)}
          </time>
        </p>
        {data.projects.length > 0 && (
          <StageSummary projects={data.projects} />
        )}
      </motion.header>

      {data.projects.length > 0 ? (
        <ol
          role="list"
          className="ans-grid ans-list-none ans-grid-cols-1 ans-gap-5 sm:ans-grid-cols-2 lg:ans-grid-cols-3 xl:ans-grid-cols-4"
        >
          {data.projects.map((project) => (
            <li key={project.id}>
              <ProgressCard project={project} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="ans-text-2 ans-text-th-muted-fg">
          Nothing to show right now.
        </p>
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
