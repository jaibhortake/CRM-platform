import { useState, type FormEvent } from "react";
import type { Contact, Deal, Organization, Page } from "../core/api";
import { today } from "../core/format";
import { Field, FormActions, Modal, useLoad, useSubmit } from "../core/ui";
import { ACTIVITY_TYPES, STAGES } from "./stages";

interface FormProps<T> {
  record?: T;
  onClose: () => void;
  onSaved: () => void;
}

function useForm<T extends Record<string, unknown>>(initial: T) {
  const [values, setValues] = useState(initial);
  const bind = (name: keyof T) => ({
    name: String(name),
    value: (values[name] ?? "") as string,
    onChange: (e: { target: { value: string } }) => setValues({ ...values, [name]: e.target.value }),
  });
  return { values, setValues, bind };
}

/** Form values from a record, as strings, falling back to defaults for new records. */
function initialValues<T extends Record<string, string>>(defaults: T, record?: object): T {
  const source = (record ?? {}) as Record<string, unknown>;
  const values = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof T)[]) {
    const value = source[key as string];
    if (value !== null && value !== undefined) values[key] = String(value) as T[keyof T];
  }
  return values;
}

/** PATCH an existing record, POST a new one. */
function target(path: string, record?: { id: number }): [string, string] {
  return record ? [`${path}/${record.id}`, "PATCH"] : [path, "POST"];
}

function idOrNull(value: string): number | null {
  return value === "" ? null : Number(value);
}

function useOrganizations() {
  return useLoad<Page<Organization>>("/organizations?sort=name&page=1&q=").data?.items ?? [];
}

export function OrganizationForm({ record, onClose, onSaved }: FormProps<Organization>) {
  const { values, bind } = useForm(
    initialValues({ name: "", industry: "", website: "", phone: "", notes: "" }, record),
  );
  const { errors, message, busy, submit } = useSubmit(onSaved);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    submit(...target("/organizations", record), values);
  };
  return (
    <Modal title={record ? "Edit organization" : "New organization"} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {message && <div className="form-error">{message}</div>}
        <Field label="Name" error={errors.name}>
          <input {...bind("name")} autoFocus />
        </Field>
        <Field label="Industry">
          <input {...bind("industry")} />
        </Field>
        <Field label="Website">
          <input {...bind("website")} />
        </Field>
        <Field label="Phone">
          <input {...bind("phone")} />
        </Field>
        <Field label="Notes">
          <textarea {...bind("notes")} rows={3} />
        </Field>
        <FormActions busy={busy} onCancel={onClose} />
      </form>
    </Modal>
  );
}

export function ContactForm({
  record,
  onClose,
  onSaved,
  organizationId,
}: FormProps<Contact> & { organizationId?: number }) {
  const organizations = useOrganizations();
  const { values, bind } = useForm(
    initialValues(
      {
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        title: "",
        status: "Lead",
        organization_id: String(organizationId ?? ""),
      },
      record,
    ),
  );
  const { errors, message, busy, submit } = useSubmit(onSaved);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const body = { ...values, organization_id: idOrNull(values.organization_id) };
    submit(...target("/contacts", record), body);
  };
  return (
    <Modal title={record ? "Edit contact" : "New contact"} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {message && <div className="form-error">{message}</div>}
        <Field label="First name" error={errors.first_name}>
          <input {...bind("first_name")} autoFocus />
        </Field>
        <Field label="Last name" error={errors.last_name}>
          <input {...bind("last_name")} />
        </Field>
        <Field label="Organization" error={errors.organization_id}>
          <select {...bind("organization_id")}>
            <option value="">Choose…</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Title">
          <input {...bind("title")} />
        </Field>
        <Field label="Email">
          <input {...bind("email")} type="email" />
        </Field>
        <Field label="Phone">
          <input {...bind("phone")} />
        </Field>
        <Field label="Status">
          <select {...bind("status")}>
            <option>Lead</option>
            <option>Customer</option>
          </select>
        </Field>
        <FormActions busy={busy} onCancel={onClose} />
      </form>
    </Modal>
  );
}

export function DealForm({ record, onClose, onSaved, organizationId }: FormProps<Deal> & { organizationId?: number }) {
  const organizations = useOrganizations();
  const { values, setValues, bind } = useForm(
    initialValues(
      {
        title: "",
        value: "",
        stage: "Lead",
        close_date: "",
        notes: "",
        organization_id: String(organizationId ?? ""),
        contact_id: "",
      },
      record,
    ),
  );
  const contacts = useLoad<{ contacts: Contact[] }>(
    values.organization_id ? `/organizations/${values.organization_id}` : null,
  ).data;
  const { errors, message, busy, submit } = useSubmit(onSaved);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const body = {
      ...values,
      value: idOrNull(values.value),
      close_date: values.close_date || null,
      organization_id: idOrNull(values.organization_id),
      contact_id: idOrNull(values.contact_id),
    };
    submit(...target("/deals", record), body);
  };
  return (
    <Modal title={record ? "Edit deal" : "New deal"} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {message && <div className="form-error">{message}</div>}
        <Field label="Title" error={errors.title}>
          <input {...bind("title")} autoFocus />
        </Field>
        <Field label="Organization" error={errors.organization_id}>
          <select
            {...bind("organization_id")}
            onChange={(e) => setValues({ ...values, organization_id: e.target.value, contact_id: "" })}
          >
            <option value="">Choose…</option>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Main contact" error={errors.contact_id}>
          <select {...bind("contact_id")}>
            <option value="">None</option>
            {(contacts?.contacts ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.first_name} {c.last_name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Value (USD)" error={errors.value}>
          <input {...bind("value")} type="number" min={0} step={1} />
        </Field>
        <Field label="Stage" error={errors.stage}>
          <select {...bind("stage")}>
            {STAGES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
        <Field label="Expected close date" error={errors.close_date}>
          <input {...bind("close_date")} type="date" />
        </Field>
        <Field label="Notes">
          <textarea {...bind("notes")} rows={3} />
        </Field>
        <FormActions busy={busy} onCancel={onClose} />
      </form>
    </Modal>
  );
}

export function ActivityForm({
  link,
  onClose,
  onSaved,
  contacts,
}: {
  link: { contact_id?: number | null; deal_id?: number | null };
  onClose: () => void;
  onSaved: () => void;
  contacts?: Contact[];
}) {
  const { values, bind } = useForm({ type: "Call", summary: "", date: today(), contact_id: "" });
  const { errors, message, busy, submit } = useSubmit(onSaved);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const { contact_id, ...rest } = values;
    const chosen = contacts ? { contact_id: contact_id ? Number(contact_id) : null } : {};
    submit("/activities", "POST", { ...rest, ...link, ...chosen });
  };
  return (
    <Modal title="Log activity" onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {message && <div className="form-error">{message}</div>}
        <Field label="Type">
          <select {...bind("type")}>
            {ACTIVITY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        {contacts && (
          <Field label="Contact" error={errors.contact_id}>
            <select {...bind("contact_id")}>
              <option value="">Choose…</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.first_name} {c.last_name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Summary" error={errors.summary}>
          <input {...bind("summary")} autoFocus />
        </Field>
        <Field label="Date" error={errors.date}>
          <input {...bind("date")} type="date" />
        </Field>
        <FormActions busy={busy} onCancel={onClose} label="Log" />
      </form>
    </Modal>
  );
}
