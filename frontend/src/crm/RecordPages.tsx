import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, type Activity, type Contact, type Deal, type Organization } from "../core/api";
import { money, shortDate } from "../core/format";
import { useLoad } from "../core/ui";
import { ActivityForm, ContactForm, DealForm, OrganizationForm } from "./forms";
import { STAGE_COLOR } from "./stages";
import { Timeline } from "./Timeline";

type Dialog = "edit" | "log" | "contact" | "deal" | null;

function useRecord<T>(kind: string) {
  const id = Number(useParams().id);
  const [version, setVersion] = useState(0);
  const record = useLoad<T>(`/${kind}/${id}`, version);
  const timeline = useLoad<Activity[]>(`/${kind}/${id}/timeline`, version);
  return { id, ...record, timeline: timeline.data, refresh: () => setVersion((v) => v + 1) };
}

function RecordShell(props: {
  title: ReactNode;
  subtitle?: ReactNode;
  error: string | null;
  onEdit: () => void;
  onDelete: () => void;
  onLog: () => void;
  details: ReactNode;
  timeline: Activity[] | null;
  refresh: () => void;
  extra?: ReactNode;
}) {
  if (props.error) return <div className="form-error">{props.error}</div>;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{props.title}</h1>
          {props.subtitle && <div className="muted">{props.subtitle}</div>}
        </div>
        <div className="row-actions">
          <button className="primary" onClick={props.onLog}>
            Log activity
          </button>
          <button onClick={props.onEdit}>Edit</button>
          <button className="danger" onClick={props.onDelete}>
            Delete
          </button>
        </div>
      </div>
      <div className="grid two">
        <div className="grid">
          <div className="card">
            <h3>Details</h3>
            <dl className="details">{props.details}</dl>
          </div>
          {props.extra}
        </div>
        <div className="card">
          <h3>Timeline</h3>
          <Timeline items={props.timeline} onChange={props.refresh} />
        </div>
      </div>
    </>
  );
}

function useDelete(path: string, back: string, label: string) {
  const navigate = useNavigate();
  return async () => {
    if (!window.confirm(`Delete ${label}?`)) return;
    try {
      await api(path, { method: "DELETE" });
      navigate(back);
    } catch (err) {
      window.alert(`Could not delete: ${(err as Error).message}`);
    }
  };
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{children || "—"}</dd>
    </>
  );
}

const orgLink = (id: number | null, name: string | null) =>
  id ? <Link to={`/organizations/${id}`}>{name}</Link> : <span className="muted">No organization</span>;

function DealRows({ deals }: { deals: Deal[] }) {
  if (deals.length === 0) return <div className="empty">No deals.</div>;
  return (
    <>
      {deals.map((d) => (
        <div className="list-row" key={d.id}>
          <Link to={`/deals/${d.id}`}>{d.title}</Link>
          <span>
            <span className="pill" style={{ background: STAGE_COLOR[d.stage] }}>
              {d.stage}
            </span>{" "}
            <span className="num">{money(d.value)}</span>
          </span>
        </div>
      ))}
    </>
  );
}

export function OrganizationPage() {
  const { id, data, error, timeline, refresh } = useRecord<Organization & { contacts: Contact[]; deals: Deal[] }>(
    "organizations",
  );
  const [dialog, setDialog] = useState<Dialog>(null);
  const remove = useDelete(`/organizations/${id}`, "/organizations", data?.name ?? "this organization");
  const done = () => {
    setDialog(null);
    refresh();
  };
  if (!data)
    return (
      <RecordShell
        title=""
        error={error}
        onEdit={() => {}}
        onDelete={() => {}}
        onLog={() => {}}
        details={null}
        timeline={null}
        refresh={refresh}
      />
    );
  return (
    <>
      <RecordShell
        title={data.name}
        subtitle={data.industry}
        error={error}
        onEdit={() => setDialog("edit")}
        onDelete={remove}
        onLog={() => setDialog("log")}
        timeline={timeline}
        refresh={refresh}
        details={
          <>
            <Detail label="Website">
              {/^https?:\/\//i.test(data.website) ? <a href={data.website}>{data.website}</a> : data.website}
            </Detail>
            <Detail label="Phone">{data.phone}</Detail>
            <Detail label="Notes">{data.notes}</Detail>
          </>
        }
        extra={
          <>
            <div className="card">
              <div className="page-head" style={{ marginBottom: 4 }}>
                <h3 style={{ margin: 0 }}>Contacts</h3>
                <button onClick={() => setDialog("contact")}>Add contact</button>
              </div>
              {data.contacts.length === 0 && <div className="empty">No contacts.</div>}
              {data.contacts.map((c) => (
                <div className="list-row" key={c.id}>
                  <Link to={`/contacts/${c.id}`}>
                    {c.first_name} {c.last_name}
                  </Link>
                  <span className="muted">{c.title}</span>
                </div>
              ))}
            </div>
            <div className="card">
              <div className="page-head" style={{ marginBottom: 4 }}>
                <h3 style={{ margin: 0 }}>Deals</h3>
                <button onClick={() => setDialog("deal")}>Add deal</button>
              </div>
              <DealRows deals={data.deals} />
            </div>
          </>
        }
      />
      {dialog === "edit" && <OrganizationForm record={data} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog === "contact" && <ContactForm organizationId={data.id} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog === "deal" && <DealForm organizationId={data.id} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog === "log" && (
        <ActivityForm link={{}} contacts={data.contacts} onClose={() => setDialog(null)} onSaved={done} />
      )}
    </>
  );
}

export function ContactPage() {
  const { id, data, error, timeline, refresh } = useRecord<Contact & { deals: Deal[] }>("contacts");
  const [dialog, setDialog] = useState<Dialog>(null);
  const name = data ? `${data.first_name} ${data.last_name}` : "";
  const remove = useDelete(`/contacts/${id}`, "/contacts", name || "this contact");
  const done = () => {
    setDialog(null);
    refresh();
  };
  if (!data)
    return (
      <RecordShell
        title=""
        error={error}
        onEdit={() => {}}
        onDelete={() => {}}
        onLog={() => {}}
        details={null}
        timeline={null}
        refresh={refresh}
      />
    );
  return (
    <>
      <RecordShell
        title={name}
        subtitle={
          <>
            {data.title} · {orgLink(data.organization_id, data.organization_name)}
          </>
        }
        error={error}
        onEdit={() => setDialog("edit")}
        onDelete={remove}
        onLog={() => setDialog("log")}
        timeline={timeline}
        refresh={refresh}
        details={
          <>
            <Detail label="Status">{data.status}</Detail>
            <Detail label="Email">{data.email && <a href={`mailto:${data.email}`}>{data.email}</a>}</Detail>
            <Detail label="Phone">{data.phone}</Detail>
          </>
        }
        extra={
          <div className="card">
            <h3>Deals</h3>
            <DealRows deals={data.deals} />
          </div>
        }
      />
      {dialog === "edit" && <ContactForm record={data} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog === "log" && (
        <ActivityForm link={{ contact_id: data.id }} onClose={() => setDialog(null)} onSaved={done} />
      )}
    </>
  );
}

export function DealPage() {
  const { id, data, error, timeline, refresh } = useRecord<Deal>("deals");
  const [dialog, setDialog] = useState<Dialog>(null);
  const remove = useDelete(`/deals/${id}`, "/deals", data?.title ?? "this deal");
  const done = () => {
    setDialog(null);
    refresh();
  };
  if (!data)
    return (
      <RecordShell
        title=""
        error={error}
        onEdit={() => {}}
        onDelete={() => {}}
        onLog={() => {}}
        details={null}
        timeline={null}
        refresh={refresh}
      />
    );
  return (
    <>
      <RecordShell
        title={data.title}
        subtitle={orgLink(data.organization_id, data.organization_name)}
        error={error}
        onEdit={() => setDialog("edit")}
        onDelete={remove}
        onLog={() => setDialog("log")}
        timeline={timeline}
        refresh={refresh}
        details={
          <>
            <Detail label="Stage">
              <span className="pill" style={{ background: STAGE_COLOR[data.stage] }}>
                {data.stage}
              </span>
            </Detail>
            <Detail label="Value">{money(data.value)}</Detail>
            <Detail label="Probability">{`${data.probability}%`}</Detail>
            <Detail label="Expected revenue">{money(data.expected_revenue)}</Detail>
            <Detail label="Close date">{shortDate(data.close_date)}</Detail>
            <Detail label="Main contact">
              {data.contact_id && <Link to={`/contacts/${data.contact_id}`}>{data.contact_name}</Link>}
            </Detail>
            <Detail label="Notes">{data.notes}</Detail>
          </>
        }
      />
      {dialog === "edit" && <DealForm record={data} onClose={() => setDialog(null)} onSaved={done} />}
      {dialog === "log" && (
        <ActivityForm
          link={{ deal_id: data.id, contact_id: data.contact_id }}
          onClose={() => setDialog(null)}
          onSaved={done}
        />
      )}
    </>
  );
}
