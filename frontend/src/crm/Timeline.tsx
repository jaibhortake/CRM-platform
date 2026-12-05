import { Link } from "react-router-dom";
import { api, type Activity } from "../core/api";
import { shortDate } from "../core/format";

export function Timeline({ items, onChange }: { items: Activity[] | null; onChange: () => void }) {
  if (!items) return <div className="empty">Loading…</div>;
  if (items.length === 0) return <div className="empty">Nothing logged yet.</div>;
  async function toggle(activity: Activity) {
    try {
      await api(`/activities/${activity.id}`, { method: "PATCH", body: { done: !activity.done } });
    } catch (err) {
      window.alert(`Could not update the task: ${(err as Error).message}`);
    }
    onChange();
  }
  return (
    <ul className="timeline" aria-label="Timeline">
      {items.map((a) => (
        <li key={a.id}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <strong>
              {a.type}: {a.summary}
            </strong>
            <span className="muted num">{shortDate(a.date)}</span>
          </div>
          <div className="muted">
            {a.contact_name && a.contact_id && <Link to={`/contacts/${a.contact_id}`}>{a.contact_name}</Link>}
            {a.contact_name && a.deal_title && " · "}
            {a.deal_title && a.deal_id && <Link to={`/deals/${a.deal_id}`}>{a.deal_title}</Link>}
            {a.type === "Task" && (
              <label style={{ marginLeft: 8 }}>
                <input type="checkbox" checked={Boolean(a.done)} onChange={() => toggle(a)} style={{ width: "auto" }} />{" "}
                Done
              </label>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
