import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { makeFakeApi } from "./fakeApi";

/** Render the whole app at a route against a fresh fake API. */
export function renderApp(path: string) {
  const api = makeFakeApi();
  vi.stubGlobal("fetch", api.fetchMock);
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.spyOn(window, "alert").mockImplementation(() => {});
  render(
    <MemoryRouter initialEntries={[path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </MemoryRouter>,
  );
  return api;
}
