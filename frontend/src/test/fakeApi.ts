// An in-memory stand-in for the backend, so component tests exercise real pages without a server.
type Row = Record<string, unknown> & { id: number };
type Db = Record<string, Row[]>;
type Reply = [number, unknown];

const PROB: Record<string, number> = { Lead: 5, Qualified: 20, Proposal: 40, Negotiation: 70, Won: 100, Lost: 0 };

function seed(): Db {
  return {
    organizations: [
      { id: 1, name: "Acme", industry: "Tools", website: "https://acme.example", phone: "", notes: "" },
      { id: 2, name: "Globex", industry: "Energy", website: "javascript:alert(1)", phone: "", notes: "" },
    ],
    contacts: [
      {
        id: 1,
        first_name: "Ann",
        last_name: "Lee",
        email: "ann@acme.example",
        phone: "",
        title: "CEO",
        status: "Lead",
        organization_id: 1,
      },
    ],
    deals: [
      {
        id: 1,
        title: "Big deal",
        value: 1000,
        stage: "Lead",
        close_date: "2027-01-10",
        notes: "",
        organization_id: 1,
        contact_id: 1,
      },
      {
        id: 2,
        title: "Won deal",
        value: 500,
        stage: "Won",
        close_date: "2026-12-01",
        notes: "",
        organization_id: 1,
        contact_id: null,
      },
    ],
    activities: [
      { id: 1, type: "Task", summary: "Call back", date: "2027-01-02", done: 0, deal_id: 1, contact_id: 1 },
      { id: 2, type: "Note", summary: "Met them", date: "2026-11-02", done: 0, deal_id: null, contact_id: 1 },
    ],
  };
}

function byId(rows: Row[], id: unknown) {
  return rows.find((r) => r.id === id);
}

function fullName(c: Row | undefined) {
  return c ? `${c.first_name} ${c.last_name}` : null;
}

function enricher(db: Db): Record<string, (r: Row) => Row> {
  const orgName = (id: unknown) => byId(db.organizations, id)?.name ?? null;
  return {
    organizations: (r) => ({
      ...r,
      contact_count: db.contacts.filter((c) => c.organization_id === r.id).length,
      deal_count: db.deals.filter((d) => d.organization_id === r.id).length,
    }),
    contacts: (r) => ({ ...r, organization_name: orgName(r.organization_id) }),
    deals: (r) => ({
      ...r,
      organization_name: orgName(r.organization_id),
      contact_name: fullName(byId(db.contacts, r.contact_id)),
      probability: PROB[String(r.stage)],
      expected_revenue: Math.round((Number(r.value) * PROB[String(r.stage)]) / 100),
    }),
    activities: (r) => {
      const deal = byId(db.deals, r.deal_id);
      const contact = byId(db.contacts, r.contact_id);
      return {
        ...r,
        deal_title: deal?.title ?? null,
        contact_name: fullName(contact),
        organization_name: orgName(deal?.organization_id ?? contact?.organization_id),
      };
    },
  };
}

function timelineFilter(db: Db, kind: string, id: number): (a: Row) => boolean {
  const filters: Record<string, (a: Row) => boolean> = {
    deals: (a) => a.deal_id === id,
    contacts: (a) => a.contact_id === id,
    organizations: (a) => byId(db.contacts, a.contact_id)?.organization_id === id,
  };
  return filters[kind];
}

function related(db: Db, kind: string, id: number, enrich: Record<string, (r: Row) => Row>): Record<string, Row[]> {
  if (kind === "organizations")
    return {
      contacts: db.contacts.filter((c) => c.organization_id === id).map(enrich.contacts),
      deals: db.deals.filter((d) => d.organization_id === id).map(enrich.deals),
    };
  if (kind === "contacts") return { deals: db.deals.filter((d) => d.contact_id === id).map(enrich.deals) };
  return {};
}

function dashboard(db: Db, enrich: Record<string, (r: Row) => Row>): Reply {
  const activities = db.activities.map(enrich.activities);
  return [
    200,
    {
      open_pipeline: 1000,
      weighted_forecast: 50,
      won_this_month: 500,
      open_deals: 1,
      revenue_by_month: [
        { month: "Nov", value: 0 },
        { month: "Dec", value: 500 },
      ],
      by_stage: Object.keys(PROB).map((stage) => ({ stage, count: 1, value: 100 })),
      follow_ups: activities.filter((a) => a.type === "Task"),
      recent_activity: activities,
    },
  ];
}

function pipelineHealth(db: Db, enrich: Record<string, (r: Row) => Row>): Reply {
  return [
    200,
    {
      flagged: [
        {
          ...enrich.deals(db.deals[0]),
          flags: [
            { kind: "Overdue", days: 3 },
            { kind: "Stuck", days: 40 },
          ],
        },
        { ...enrich.deals({ ...db.deals[1], organization_id: null }), flags: [{ kind: "Quiet", days: 15 }] },
      ],
      open_deals: 2,
      value_at_risk: 1500,
      verdict: "Too pessimistic: deals win more often than we assume",
      calibration: [
        { stage: "Lead", assumed: 5, closed: 8, real: 25, gap: 20, suggested: 25 },
        { stage: "Negotiation", assumed: 70, closed: 2, real: null, gap: null, suggested: null },
      ],
      thresholds: { quiet_days: 14, stuck_days: 30, min_closed: 5 },
    },
  ];
}

function listRows(table: Row[], query: string, enrich: (r: Row) => Row): Reply {
  const params = new URLSearchParams(query);
  const q = (params.get("q") ?? "").toLowerCase();
  const items = table.filter((r) => JSON.stringify(r).toLowerCase().includes(q)).map(enrich);
  return [200, { items, total: items.length, page: Number(params.get("page") ?? 1), page_size: 25 }];
}

function recordCall(db: Db, method: string, kind: string, id: number, body: Record<string, unknown>): Reply {
  const enrich = enricher(db);
  const table = db[kind];
  if (method === "POST") {
    const created = { id: table.length + 10, ...body } as Row;
    table.push(created);
    return [201, enrich[kind](created)];
  }
  const row = byId(table, id);
  if (!row) return [404, { detail: `${kind} not found` }];
  if (method === "DELETE") {
    table.splice(table.indexOf(row), 1);
    return [204, undefined];
  }
  if (method === "PATCH") Object.assign(row, body);
  return [200, { ...enrich[kind](row), ...related(db, kind, id, enrich) }];
}

function route(db: Db, method: string, path: string, body: Record<string, unknown>): Reply {
  const [pathname, query = ""] = path.split("?");
  const [kind, idText, sub] = pathname.split("/").filter(Boolean);
  const enrich = enricher(db);
  if (kind === "dashboard") return dashboard(db, enrich);
  if (kind === "pipeline")
    return [200, db.deals.map((d) => ({ ...enrich.deals(d), flags: d.id === 1 ? [{ kind: "Quiet", days: 20 }] : [] }))];
  if (kind === "pipeline-health") return pipelineHealth(db, enrich);
  if (!db[kind]) return [404, { detail: "Not found" }];
  if (sub === "timeline")
    return [200, db.activities.filter(timelineFilter(db, kind, Number(idText))).map(enrich.activities)];
  if (method === "GET" && !idText) return listRows(db[kind], query, enrich[kind]);
  return recordCall(db, method, kind, Number(idText), body);
}

export function makeFakeApi() {
  const db = seed();
  const calls: { method: string; path: string; body?: unknown }[] = [];
  let failure: Reply | null = null;

  const fetchMock = async (url: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const path = url.replace(/^\/api/, "");
    calls.push({ method, path, body });
    const useFailure = failure !== null && method !== "GET";
    const [status, data] = useFailure ? (failure as Reply) : route(db, method, path, body);
    if (useFailure) failure = null;
    return {
      status,
      ok: status < 400,
      json: () => (data === undefined ? Promise.reject(new Error("no body")) : Promise.resolve(data)),
    };
  };

  return {
    db,
    calls,
    fetchMock,
    failNextWrite(status: number, detail: unknown) {
      failure = [status, { detail }];
    },
  };
}
