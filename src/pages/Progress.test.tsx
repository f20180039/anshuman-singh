import { beforeAll, describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PROGRESS, type ProgressData } from "../data/progress";
import Progress, { ProgressList } from "./Progress";

beforeAll(() => {
  // jsdom has no matchMedia. Report "reduced motion" so BackgroundManager
  // skips the lazy three.js constellation, as it does for such users.
  window.matchMedia = (query: string) =>
    ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
});

const FIXTURE: ProgressData = {
  generated: "2026-12-14",
  projects: [
    {
      id: "alpha",
      name: "Alpha",
      one_liner: "The first project.",
      stage: "live",
      percent_done: 90,
      last_activity: "2026-12-13",
      next_step: "Promote it.",
      priority: 1,
    },
    {
      id: "beta",
      name: "Beta",
      one_liner: "The second project.",
      stage: "paused",
      percent_done: 40,
      last_activity: "2026-10-03",
      next_step: "Decide whether to resume.",
      priority: 2,
    },
  ],
};

describe("Progress page", () => {
  it("renders the title and every public project in priority order", () => {
    render(
      <MemoryRouter>
        <Progress />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "What I'm building" }),
    ).toBeInTheDocument();

    const names = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(names).toEqual(
      [...PROGRESS.projects]
        .sort((a, b) => a.priority - b.priority)
        .map((project) => project.name),
    );
  });

  it("shows name, one-liner, stage, percent, last updated and next step", () => {
    render(<ProgressList data={FIXTURE} />);

    const [first] = screen.getAllByRole("article");
    const card = within(first);
    expect(card.getByRole("heading", { name: "Alpha" })).toBeInTheDocument();
    expect(card.getByText("The first project.")).toBeInTheDocument();
    expect(card.getByText("Live")).toBeInTheDocument();
    expect(
      card.getByRole("progressbar", { name: "Alpha progress" }),
    ).toHaveAttribute("aria-valuenow", "90");
    expect(card.getByText("90%")).toBeInTheDocument();
    expect(card.getByText("13 Dec 2026")).toHaveAttribute(
      "datetime",
      "2026-12-13",
    );
    expect(card.getByText("Promote it.")).toBeInTheDocument();

    expect(screen.getByText("14 Dec 2026")).toHaveAttribute(
      "datetime",
      "2026-12-14",
    );
  });

  it("keeps the order it is given (the loader sorts)", () => {
    render(<ProgressList data={FIXTURE} />);
    expect(
      screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent),
    ).toEqual(["Alpha", "Beta"]);
  });

  it("shows an empty state when nothing is public", () => {
    render(<ProgressList data={{ generated: "2026-12-14", projects: [] }} />);
    expect(screen.getByText("Nothing to show right now.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
