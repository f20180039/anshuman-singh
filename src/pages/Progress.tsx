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
  paused: { label: "Paused", classes: "ans-bg-th-muted ans-text-th-muted-fg" },
};

function StageBadge({ stage }: { stage: ProgressStage }) {
  const { label, classes } = STAGES[stage];
  return (
    <span
      className={`ans-inline-flex ans-items-center ans-rounded-full ans-px-3 ans-py-1 ans-text-xs ans-font-inter-1 ${classes}`}
    >
      {label}
    </span>
  );
}

function PercentBar({ name, percent }: { name: string; percent: number }) {
  return (
    <div className="ans-flex ans-items-center ans-gap-3">
      <div
        role="progressbar"
        aria-label={`${name} progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className="ans-h-2 ans-flex-1 ans-overflow-hidden ans-rounded-full ans-bg-th-muted"
      >
        <div
          className="ans-h-full ans-rounded-full ans-bg-th-accent"
          style={{ width: `${percent}%` }}
        />
      </div>
      <span className="ans-w-12 ans-text-right ans-text-1 ans-tabular-nums ans-text-th-secondary-fg">
        {percent}%
      </span>
    </div>
  );
}

function ProgressCard({ project }: { project: ProgressProject }) {
  return (
    <article className="ans-flex ans-flex-col ans-gap-3 ans-rounded-lg ans-border ans-border-th-border/40 ans-bg-th-surface/80 ans-p-5 ans-shadow-md ans-backdrop-blur-sm">
      <div className="ans-flex ans-flex-wrap ans-items-center ans-justify-between ans-gap-2">
        <h2 className="ans-text-4 ans-font-inter-2 ans-text-th-fg">
          {project.name}
        </h2>
        <StageBadge stage={project.stage} />
      </div>
      <p className="ans-text-2 ans-leading-relaxed ans-text-th-secondary-fg">
        {project.one_liner}
      </p>
      <PercentBar name={project.name} percent={project.percent_done} />
      <dl className="ans-grid ans-gap-1 ans-text-1 ans-text-th-secondary-fg sm:ans-grid-cols-[auto_1fr] sm:ans-gap-x-4">
        <dt className="ans-font-inter-2 ans-text-th-muted-fg">Next</dt>
        <dd className="ans-leading-relaxed">{project.next_step}</dd>
        <dt className="ans-font-inter-2 ans-text-th-muted-fg">Last updated</dt>
        <dd>
          <time dateTime={project.last_activity}>
            {formatProgressDate(project.last_activity)}
          </time>
        </dd>
      </dl>
    </article>
  );
}

/** The page body, independent of the data module so tests can pass fixtures. */
export function ProgressList({ data }: { data: ProgressData }) {
  return (
    <section className="ans-mx-auto ans-flex ans-w-full ans-max-w-3xl ans-flex-col ans-gap-8 ans-px-4 ans-py-10 ans-text-th-fg sm:ans-px-6 sm:ans-py-14">
      <motion.header
        className="ans-flex ans-flex-col ans-gap-3"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="ans-text-5 ans-font-inter-3 ans-text-th-accent retro-glow sm:ans-text-6">
          What I&apos;m building
        </h1>
        <p className="ans-text-3 ans-leading-relaxed ans-text-th-secondary-fg">
          The side projects I&apos;m working on outside my day job, most
          important first, with how far along each one is and what comes next.
        </p>
        <p className="ans-text-1 ans-text-th-muted-fg">
          Updated{" "}
          <time dateTime={data.generated}>
            {formatProgressDate(data.generated)}
          </time>
        </p>
      </motion.header>

      {data.projects.length > 0 ? (
        <ol
          role="list"
          className="ans-flex ans-list-none ans-flex-col ans-gap-5"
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
