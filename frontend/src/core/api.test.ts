import { api, ApiError } from "./api";

function reply(status: number, body?: unknown) {
  return vi.fn().mockResolvedValue({
    status,
    ok: status < 400,
    json: () => (body === undefined ? Promise.reject(new Error("no body")) : Promise.resolve(body)),
  });
}

describe("api", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("returns JSON and sends bodies as JSON", async () => {
    const fetchMock = reply(200, { id: 1 });
    vi.stubGlobal("fetch", fetchMock);
    expect(await api("/deals/1", { method: "PATCH", body: { stage: "Won" } })).toEqual({ id: 1 });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals/1",
      expect.objectContaining({ method: "PATCH", body: '{"stage":"Won"}' }),
    );
  });

  it("returns nothing for 204", async () => {
    vi.stubGlobal("fetch", reply(204));
    expect(await api("/deals/1", { method: "DELETE" })).toBeUndefined();
  });

  it("maps validation errors to fields", async () => {
    vi.stubGlobal("fetch", reply(422, { detail: [{ loc: ["body", "name"], msg: "Value error, Name is required" }] }));
    const error = await api("/organizations").catch((e: ApiError) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).fields).toEqual({ name: "Name is required" });
  });

  it("uses the server message or the status", async () => {
    vi.stubGlobal("fetch", reply(404, { detail: "Deal not found" }));
    await expect(api("/deals/9")).rejects.toThrow("Deal not found");
    vi.stubGlobal("fetch", reply(500));
    await expect(api("/x")).rejects.toThrow("Request failed (500)");
  });
});
