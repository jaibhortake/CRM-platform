import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { api, type Contact, type Deal, type Organization, type Page } from "../core/api";
import { money, shortDate } from "../core/format";
import { useLoad } from "../core/ui";
import { ContactForm, DealForm, OrganizationForm } from "./forms";
import { STAGE_COLOR } from "./stages";

interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  sortable?: boolean;
  right?: boolean;
}

interface FormRenderProps<T> {
  record?: T;
  onClose: () => void;
  onSaved: () => void;
}

interface ListProps<T> {
  title: string;
  path: string;
  noun: string;
  columns: Column<T>[];
  defaultSort: string;
  form: (props: FormRenderProps<T>) => ReactNode;
  describe: (row: T) => string;
}

function ListPage<T extends { id: number }>({ title, path, noun, columns, defaultSort, form, describe }: ListProps<T>) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState({ key: defaultSort, order: "asc" });
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<T | "new" | null>(null);
  const query = `${path}?q=${encodeURIComponent(q)}&sort=${sort.key}&order=${sort.order}&page=${page}`;
  const { data, error } = useLoad<Page<T>>(query, version);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const refresh = () => {
    setEditing(null);
    setVersion((v) => v + 1);
  };
  const toggleSort = (key: string) =>
    setSort((s) => ({ key, order: s.key === key && s.order === "asc" ? "desc" : "asc" }));
  async function remove(row: T) {
    if (!window.confirm(`Delete ${describe(row)}?`)) return;
    try {
      await api(`${path}/${row.id}`, { method: "DELETE" });
    } catch (err) {
      window.alert(`Could not delete: ${(err as Error).message}`);
    }
    refresh();
  }
  return (
    <>
      <div className="page-head">
        <h1>{title}</h1>
        <button className="primary" onClick={() => setEditing("new")}>
          New {noun}
        </button>
      </div>
      <div className="card">
        <div className="toolbar">
          <input
            type="search"
            placeholder={`Search ${title.toLowerCase()}`}
            aria-label={`Search ${title.toLowerCase()}`}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {error && <div className="form-error">{error}</div>}
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={c.right ? "right" : undefined}
                  aria-sort={sort.key === c.key ? (sort.order === "asc" ? "ascending" : "descending") : undefined}
                >
                  {c.sortable ? (
                    <button onClick={() => toggleSort(c.key)}>
                      {c.label}
                      {sort.key === c.key ? (sort.order === "asc" ? " ↑" : " ↓") : ""}
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
              <th className="right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((row) => (
              <tr key={row.id}>
                {columns.map((c) => (
                  <td key={c.key} className={c.right ? "right num" : undefined}>
                    {c.render(row)}
                  </td>
                ))}
                <td>
                  <div className="row-actions">
                    <button onClick={() => setEditing(row)} aria-label={`Edit ${describe(row)}`}>
                      Edit
                    </button>
                    <button className="danger" onClick={() => remove(row)} aria-label={`Delete ${describe(row)}`}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data && data.items.length === 0 && <div className="empty">No {title.toLowerCase()} found.</div>}
        <div className="pager">
          <span className="muted">
            {data?.total ?? 0} total · page {page} of {pages}
          </span>
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      </div>
      {editing &&
        form({ record: editing === "new" ? undefined : editing, onClose: () => setEditing(null), onSaved: refresh })}
    </>
  );
}

const orgLink = (id: number | null, name: string | null) =>
  id ? <Link to={`/organizations/${id}`}>{name}</Link> : <span className="muted">No organization</span>;

export function OrganizationsList() {
  return (
    <ListPage<Organization>
      title="Organizations"
      noun="organization"
      path="/organizations"
      defaultSort="name"
      describe={(o) => o.name}
      form={(props) => <OrganizationForm {...props} />}
      columns={[
        {
          key: "name",
          label: "Name",
          sortable: true,
          render: (o) => <Link to={`/organizations/${o.id}`}>{o.name}</Link>,
        },
        { key: "industry", label: "Industry", sortable: true, render: (o) => o.industry },
        { key: "contacts", label: "Contacts", right: true, render: (o) => o.contact_count },
        { key: "deals", label: "Deals", right: true, render: (o) => o.deal_count },
      ]}
    />
  );
}

export function ContactsList() {
  return (
    <ListPage<Contact>
      title="Contacts"
      noun="contact"
      path="/contacts"
      defaultSort="name"
      describe={(c) => `${c.first_name} ${c.last_name}`}
      form={(props) => <ContactForm {...props} />}
      columns={[
        {
          key: "name",
          label: "Name",
          sortable: true,
          render: (c) => (
            <Link to={`/contacts/${c.id}`}>
              {c.first_name} {c.last_name}
            </Link>
          ),
        },
        {
          key: "organization",
          label: "Organization",
          sortable: true,
          render: (c) => orgLink(c.organization_id, c.organization_name),
        },
        { key: "title", label: "Title", render: (c) => c.title },
        { key: "email", label: "Email", render: (c) => c.email },
        { key: "status", label: "Status", sortable: true, render: (c) => c.status },
      ]}
    />
  );
}

export function DealsList() {
  return (
    <ListPage<Deal>
      title="Deals"
      noun="deal"
      path="/deals"
      defaultSort="title"
      describe={(d) => d.title}
      form={(props) => <DealForm {...props} />}
      columns={[
        { key: "title", label: "Deal", sortable: true, render: (d) => <Link to={`/deals/${d.id}`}>{d.title}</Link> },
        {
          key: "organization",
          label: "Organization",
          sortable: true,
          render: (d) => orgLink(d.organization_id, d.organization_name),
        },
        {
          key: "stage",
          label: "Stage",
          sortable: true,
          render: (d) => (
            <span className="pill" style={{ background: STAGE_COLOR[d.stage] }}>
              {d.stage}
            </span>
          ),
        },
        { key: "value", label: "Value", sortable: true, right: true, render: (d) => money(d.value) },
        { key: "probability", label: "Probability", right: true, render: (d) => `${d.probability}%` },
        { key: "expected", label: "Expected", right: true, render: (d) => money(d.expected_revenue) },
        { key: "close_date", label: "Close date", sortable: true, render: (d) => shortDate(d.close_date) },
      ]}
    />
  );
}
