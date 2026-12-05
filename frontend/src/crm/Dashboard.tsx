import { Link } from "react-router-dom";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Activity } from "../core/api";
import { compactMoney, money, shortDate } from "../core/format";
import { useLoad } from "../core/ui";
import { STAGE_COLOR } from "./stages";

interface DashboardData {
  open_pipeline: number;
  weighted_forecast: number;
  won_this_month: number;
  open_deals: number;
  revenue_by_month: { month: string; value: number }[];
  by_stage: { stage: string; count: number; value: number }[];
  follow_ups: Activity[];
  recent_activity: Activity[];
}

function ActivityRows({ items, empty }: { items: Activity[]; empty: string }) {
  if (items.length === 0) return <div className="empty">{empty}</div>;
  return (
    <>
      {items.map((a) => (
        <div className="list-row" key={a.id}>
          <span>
            {a.deal_id ? <Link to={`/deals/${a.deal_id}`}>{a.summary}</Link> : a.summary}
            <span className="muted"> · {a.organization_name ?? a.contact_name ?? ""}</span>
          </span>
          <span className="muted num">{shortDate(a.date)}</span>
        </div>
      ))}
    </>
  );
}

function Funnel({ stages }: { stages: DashboardData["by_stage"] }) {
  const open = stages.filter((s) => s.stage !== "Lost");
  const widest = Math.max(1, ...open.map((s) => s.value));
  return (
    <div aria-label="Sales funnel">
      {open.map((s) => (
        <div key={s.stage} style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0" }}>
          <div className="muted" style={{ width: 92 }}>
            {s.stage}
          </div>
          <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
            <div
              style={{
                height: 22,
                width: `${Math.max(8, (s.value / widest) * 100)}%`,
                background: STAGE_COLOR[s.stage],
                borderRadius: 4,
              }}
            />
          </div>
          <div className="num" style={{ width: 96, textAlign: "right" }}>
            {s.count} · {compactMoney(s.value)}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { data, error } = useLoad<DashboardData>("/dashboard");
  if (error) return <div className="form-error">{error}</div>;
  if (!data) return <div className="empty">Loading…</div>;
  const sixMonths = data.revenue_by_month.reduce((sum, m) => sum + m.value, 0);
  const kpis = [
    ["Open pipeline", compactMoney(data.open_pipeline)],
    ["Weighted forecast", compactMoney(data.weighted_forecast)],
    ["Won this month", compactMoney(data.won_this_month)],
    ["Open deals", String(data.open_deals)],
  ];
  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
      </div>
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <h3>Revenue won, last 6 months</h3>
          <span className="num" style={{ fontSize: 28, fontWeight: 700 }} data-testid="six-month-revenue">
            {money(sixMonths)}
          </span>
        </div>
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.revenue_by_month} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <YAxis tickFormatter={compactMoney} tickLine={false} axisLine={false} width={56} />
              <Tooltip formatter={(value: number) => money(value)} cursor={{ fill: "#F1F5F9" }} />
              <Bar dataKey="value" name="Won" fill="#0F766E" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="grid kpis">
        {kpis.map(([label, value]) => (
          <div className="card kpi" key={label}>
            <span className="muted">{label}</span>
            <b className="num">{value}</b>
          </div>
        ))}
      </div>
      <div className="grid two">
        <div className="card">
          <h3>Sales funnel</h3>
          <Funnel stages={data.by_stage} />
        </div>
        <div className="card">
          <h3>Next follow-ups</h3>
          <ActivityRows items={data.follow_ups} empty="No open tasks." />
        </div>
        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <h3>Recent activity</h3>
          <ActivityRows items={data.recent_activity} empty="No activity yet." />
        </div>
      </div>
    </>
  );
}
