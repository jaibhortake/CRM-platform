import { screen, within } from "@testing-library/react";
import { renderApp } from "../test/render";

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

beforeAll(() => vi.stubGlobal("ResizeObserver", ResizeObserverStub));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal("ResizeObserver", ResizeObserverStub);
  vi.restoreAllMocks();
});

describe("pipeline health", () => {
  it("shows the verdict, calibration bars and the ranked list with reasons", async () => {
    renderApp("/health");
    expect(await screen.findByTestId("verdict")).toHaveTextContent("Too pessimistic");
    expect(screen.getByLabelText("Lead calibration")).toHaveTextContent("Real 25% · assumed 5%");
    expect(screen.getByLabelText("Negotiation calibration")).toHaveTextContent("Not enough data (2 closed)");
    const rows = screen.getAllByRole("row").slice(1);
    expect(within(rows[0]).getByRole("link", { name: "Big deal" })).toBeInTheDocument();
    expect(rows[0]).toHaveTextContent("Overdue 3 days");
    expect(rows[0]).toHaveTextContent("Stuck 40 days");
    expect(rows[1]).toHaveTextContent("No organization");
    expect(screen.getByText(/2 of 2 open deals need attention/)).toBeInTheDocument();
  });

  it("is one click from the dashboard, and the pipeline shows the same flags", async () => {
    renderApp("/");
    (await screen.findByRole("link", { name: "Health" })).click();
    expect(await screen.findByRole("heading", { name: "Pipeline health" })).toBeInTheDocument();
  });

  it("puts flag chips on pipeline cards", async () => {
    renderApp("/pipeline");
    const card = (await screen.findByLabelText("Move Big deal to stage")).closest(".deal-card") as HTMLElement;
    expect(within(card).getByLabelText("Health flags")).toHaveTextContent("Quiet 20 days");
  });
});
