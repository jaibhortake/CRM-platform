import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

describe("dashboard", () => {
  it("shows KPIs, funnel, follow-ups and recent activity", async () => {
    renderApp("/");
    expect(await screen.findByText("Open pipeline")).toBeInTheDocument();
    expect(screen.getByText("$1k")).toBeInTheDocument();
    expect(screen.getByLabelText("Sales funnel")).toHaveTextContent("Negotiation");
    expect(screen.getAllByText("Call back").length).toBeGreaterThan(0);
  });
});

describe("lists", () => {
  it("searches, sorts and pages", async () => {
    const api = renderApp("/organizations");
    expect(await screen.findByRole("link", { name: "Acme" })).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Search organizations"), "glob");
    await waitFor(() => expect(screen.queryByRole("link", { name: "Acme" })).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: /Name/ }));
    await userEvent.click(screen.getByRole("button", { name: /Name/ }));
    expect(api.calls.some((c) => c.path.includes("order=desc"))).toBe(true);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
  });

  it("creates, edits and deletes an organization, with focus moved into the dialog", async () => {
    const api = renderApp("/organizations");
    await userEvent.click(await screen.findByRole("button", { name: "New organization" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Name")).toHaveFocus();
    await userEvent.type(within(dialog).getByLabelText("Name"), "Initech");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(api.db.organizations.some((o) => o.name === "Initech")).toBe(true);

    await userEvent.click(screen.getByRole("button", { name: "Edit Acme" }));
    await userEvent.clear(screen.getByLabelText("Industry"));
    await userEvent.type(screen.getByLabelText("Industry"), "Hardware");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.db.organizations[0].industry).toBe("Hardware"));

    await userEvent.click(screen.getByRole("button", { name: "Delete Globex" }));
    await waitFor(() => expect(api.db.organizations.some((o) => o.name === "Globex")).toBe(false));
  });

  it("shows field errors from the API and closes with Escape", async () => {
    const api = renderApp("/contacts");
    await userEvent.click(await screen.findByRole("button", { name: "New contact" }));
    api.failNextWrite(422, [{ loc: ["body", "organization_id"], msg: "Choose an existing organization" }]);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Choose an existing organization")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("creates a deal with an organization and contact, and reports a failed delete", async () => {
    const api = renderApp("/deals");
    expect(await screen.findByText("Won deal")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "New deal" }));
    await userEvent.type(screen.getByLabelText("Title"), "New one");
    await userEvent.selectOptions(screen.getByLabelText("Organization"), "1");
    await screen.findByRole("option", { name: "Ann Lee" });
    await userEvent.selectOptions(screen.getByLabelText("Main contact"), "1");
    await userEvent.type(screen.getByLabelText("Value (USD)"), "250");
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "Proposal");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.db.deals.some((d) => d.title === "New one" && d.value === 250)).toBe(true));

    api.failNextWrite(500, "Server down");
    await userEvent.click(screen.getByRole("button", { name: "Delete Big deal" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
  });
});

describe("record pages", () => {
  it("organization page: safe website link, log activity, add contact and deal", async () => {
    const api = renderApp("/organizations/1");
    expect(await screen.findByRole("heading", { name: "Acme" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "https://acme.example" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await userEvent.selectOptions(screen.getByLabelText("Contact"), "1");
    await userEvent.type(screen.getByLabelText("Summary"), "Lunch");
    await userEvent.click(screen.getByRole("button", { name: "Log" }));
    await waitFor(() => expect(api.db.activities.some((a) => a.summary === "Lunch")).toBe(true));
    for (const name of ["Add contact", "Add deal", "Edit"]) {
      await userEvent.click(screen.getByRole("button", { name }));
      await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    }
  });

  it("never renders a javascript: website as a link", async () => {
    renderApp("/organizations/2");
    expect(await screen.findByText("javascript:alert(1)")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "javascript:alert(1)" })).not.toBeInTheDocument();
  });

  it("contact page: mark a task done, log, edit, delete", async () => {
    const api = renderApp("/contacts/1");
    expect(await screen.findByRole("heading", { name: "Ann Lee" })).toBeInTheDocument();
    const timeline = await screen.findByLabelText("Timeline");
    await userEvent.click(within(timeline).getByRole("checkbox"));
    await waitFor(() => expect(api.db.activities[0].done).toBe(true));
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await userEvent.type(screen.getByLabelText("Summary"), "Emailed");
    await userEvent.click(screen.getByRole("button", { name: "Log" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(api.db.contacts.length).toBe(0));
  });

  it("deal page: details, log, edit, failed delete", async () => {
    const api = renderApp("/deals/1");
    expect(await screen.findByRole("heading", { name: "Big deal" })).toBeInTheDocument();
    expect(screen.getByText("5%")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await userEvent.type(screen.getByLabelText("Summary"), "Called");
    await userEvent.click(screen.getByRole("button", { name: "Log" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    await userEvent.clear(screen.getByLabelText("Title"));
    await userEvent.type(screen.getByLabelText("Title"), "Bigger deal");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.db.deals[0].title).toBe("Bigger deal"));
    api.failNextWrite(500, "Server down");
    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
  });

  it("shows an error for a missing record", async () => {
    renderApp("/deals/999");
    expect(await screen.findByText(/not found/)).toBeInTheDocument();
  });
});

describe("pipeline", () => {
  it("moves a deal with the stage menu and explains a failed move", async () => {
    const api = renderApp("/pipeline");
    fireEvent.change(await screen.findByLabelText("Move Big deal to stage"), { target: { value: "Proposal" } });
    await waitFor(() => expect(api.db.deals[0].stage).toBe("Proposal"));
    api.failNextWrite(500, "Server down");
    fireEvent.change(await screen.findByLabelText("Move Big deal to stage"), { target: { value: "Won" } });
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not move Big deal");
    expect(screen.getByTestId("column-Proposal")).toHaveTextContent("Big deal");
  });
});

describe("navigation", () => {
  it("redirects unknown paths to the dashboard", async () => {
    renderApp("/nowhere");
    expect(await screen.findByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
  });
});
