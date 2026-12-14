import { beforeAll, describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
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
    {
      id: "gamma",
      name: "Gamma",
      one_liner: "A tax helper still being built.",
      stage: "building",
      percent_done: 65,
      last_activity: "2026-12-08",
      next_step: "Get a CA review.",
      priority: 3,
    },
    {
      id: "delta",
      name: "Delta",
      one_liner: "Another live tool.",
      stage: "live",
      percent_done: 95,
      last_activity: "2026-11-11",
      next_step: "Repairs only.",
      priority: 4,
    },
  ],
};

const cardNames = () =>
  screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
const groupNames = () =>
  screen
    .getAllByRole("heading", { level: 2 })
    .map((h) => h.firstChild?.textContent);

describe("Progress page", () => {
  it("renders the title and every public project", () => {
    render(
      <MemoryRouter>
        <Progress />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "What I'm building" }),
    ).toBeInTheDocument();
    expect([...cardNames()].sort()).toEqual(
      PROGRESS.projects.map((project) => project.name).sort(),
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

  it("groups by status in reading order, priority within a group", () => {
    render(<ProgressList data={FIXTURE} />);
    expect(groupNames()).toEqual(["Live", "In progress", "On hold"]);
    expect(cardNames()).toEqual(["Alpha", "Delta", "Gamma", "Beta"]);
  });

  it("lists everything in one grid when grouping is off", () => {
    render(<ProgressList data={FIXTURE} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by status" }));
    expect(screen.queryAllByRole("heading", { level: 2 })).toHaveLength(0);
    expect(cardNames()).toEqual(["Alpha", "Beta", "Gamma", "Delta"]);
  });

  it("sorts by completeness, recency and name", () => {
    render(<ProgressList data={FIXTURE} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Group by status" }));
    const sort = screen.getByRole("combobox", { name: "Sort" });

    fireEvent.change(sort, { target: { value: "progress" } });
    expect(cardNames()).toEqual(["Delta", "Alpha", "Gamma", "Beta"]);

    fireEvent.change(sort, { target: { value: "updated" } });
    expect(cardNames()).toEqual(["Alpha", "Gamma", "Delta", "Beta"]);

    fireEvent.change(sort, { target: { value: "name" } });
    expect(cardNames()).toEqual(["Alpha", "Beta", "Delta", "Gamma"]);
  });

  it("searches name, description and next step", () => {
    render(<ProgressList data={FIXTURE} />);
    const search = screen.getByRole("searchbox", { name: "Search projects" });

    fireEvent.change(search, { target: { value: "tax" } });
    expect(cardNames()).toEqual(["Gamma"]);

    fireEvent.change(search, { target: { value: "REPAIRS" } });
    expect(cardNames()).toEqual(["Delta"]);
    expect(screen.getByText(/Showing 1 of 4 projects/)).toBeInTheDocument();
  });

  it("filters by status and clears", () => {
    render(<ProgressList data={FIXTURE} />);
    const filters = within(
      screen.getByRole("group", { name: "Filter by status" }),
    );

    fireEvent.click(filters.getByRole("button", { name: /^Live/ }));
    expect(cardNames()).toEqual(["Alpha", "Delta"]);
    expect(filters.getByRole("button", { name: /^Live/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(cardNames()).toHaveLength(4);
  });

  it("says so when nothing matches", () => {
    render(<ProgressList data={FIXTURE} />);
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search projects" }),
      {
        target: { value: "zzz" },
      },
    );
    expect(screen.getByText(/No projects match/)).toBeInTheDocument();
  });

  it("shows an empty state when nothing is public", () => {
    render(<ProgressList data={{ generated: "2026-12-14", projects: [] }} />);
    expect(screen.getByText("Nothing to show right now.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
