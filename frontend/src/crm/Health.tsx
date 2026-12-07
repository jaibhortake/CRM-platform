import { Link } from "react-router-dom";
import type { HealthFlag } from "../core/api";
import { compactMoney, money } from "../core/format";
import { useLoad } from "../core/ui";
import { HealthFlags } from "./HealthFlags";

interface CalibrationRow {
  stage: string;
  assumed: number;
  closed: number;
  real: number | null;
  gap: number | null;
  suggested: number | null;
}

interface FlaggedDeal {
  id: number;
  title: string;
  stage: string;
  value: number;
  organization_name: string | null;
  flags: HealthFlag[];
}

interface HealthReport {
  flagged: FlaggedDeal[];
  open_deals: number;
  value_at_risk: number;
  calibration: CalibrationRow[];
  verdict: string;
  thresholds: { quiet_days: number; stuck_days: number; min_closed: number };
}

function CalibrationStage({ row }: { row: CalibrationRow }) {
  return (
    <div style={{ margin: "12px 0" }} aria-label={`${row.stage} calibration`}>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <strong>{row.stage}</strong>
        <span className="muted">{row.closed} closed</span>
      </div>
      {row.real === null ? (
        <div className="muted">Not enough data ({row.closed} closed)</div>
      ) : (
        <>
          <div className="calibration-bar">
            <div className="real" style={{ width: `${row.real}%` }} />
            <div className="assumed" style={{ left: `${row.assumed}%` }} />
          </div>
          <div className="muted" style={{ fontSize: 12 }}>
            Real {row.real}% · assumed {row.assumed}% (orange line) · suggest {row.suggested}%
          </div>
        </>
      )}
    </div>
  );
}

export default function Health() {
  const { data, error } = useLoad<HealthReport>("/pipeline-health");
  if (error) return <div className="form-error">{error}</div>;
  if (!data) return <div className="empty">Loading…</div>;
  const { thresholds: t } = data;
  return (
    <>
      <div className="page-head">
        <h1>Pipeline health</h1>
        <span className="muted">
          {data.flagged.length} of {data.open_deals} open deals need attention · {compactMoney(data.value_at_risk)} at
          risk
        </span>
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        <h3>Forecast calibration: real win rate vs assumed</h3>
        <p style={{ margin: "0 0 4px", fontWeight: 600 }} data-testid="verdict">
          {data.verdict}
        </p>
        {data.calibration.map((row) => (
          <CalibrationStage key={row.stage} row={row} />
        ))}
        <p className="muted" style={{ fontSize: 12, margin: 0 }}>
          Suggestions only: probabilities change only when you decide. Each stage needs {t.min_closed} closed deals.
        </p>
      </div>
      <div className="card">
        <h3>Needs attention, worst first</h3>
        {data.flagged.length === 0 ? (
          <div className="empty">Every open deal looks healthy.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Deal</th>
                <th>Stage</th>
                <th className="right">Value</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {data.flagged.map((d) => (
                <tr key={d.id}>
                  <td>
                    <Link to={`/deals/${d.id}`}>{d.title}</Link>
                    <div className="muted">{d.organization_name ?? "No organization"}</div>
                  </td>
                  <td>{d.stage}</td>
                  <td className="right num">{money(d.value)}</td>
                  <td>
                    <HealthFlags flags={d.flags} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="muted" style={{ fontSize: 12, marginBottom: 0 }}>
          Quiet: no activity for {t.quiet_days}+ days · Stuck: {t.stuck_days}+ days in one stage · Overdue: close date
          passed
        </p>
      </div>
    </>
  );
}
