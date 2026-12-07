export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  constructor(
    message: string,
    public fields: FieldErrors = {},
  ) {
    super(message);
  }
}

type Detail = string | { loc?: (string | number)[]; msg: string }[];

function toApiError(status: number, detail: Detail | undefined): ApiError {
  if (Array.isArray(detail)) {
    const fields: FieldErrors = {};
    for (const item of detail) {
      const field = String(item.loc?.[item.loc.length - 1] ?? "form");
      fields[field] = item.msg.replace(/^Value error, /, "");
    }
    return new ApiError("Please fix the highlighted fields.", fields);
  }
  return new ApiError(detail ?? `Request failed (${status})`);
}

export async function api<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    headers: options.body === undefined ? undefined : { "Content-Type": "application/json" },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw toApiError(response.status, data.detail);
  return data as T;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface Organization {
  id: number;
  name: string;
  industry: string;
  website: string;
  phone: string;
  notes: string;
  contact_count: number;
  deal_count: number;
}

export interface Contact {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  title: string;
  status: "Lead" | "Customer";
  organization_id: number | null;
  organization_name: string | null;
}

export interface HealthFlag {
  kind: "Overdue" | "Quiet" | "Stuck";
  days: number;
}

export interface Deal {
  id: number;
  title: string;
  value: number;
  stage: string;
  close_date: string | null;
  notes: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  probability: number;
  expected_revenue: number;
  flags?: HealthFlag[];
}

export interface Activity {
  id: number;
  type: string;
  summary: string;
  date: string;
  done: number;
  deal_id: number | null;
  deal_title: string | null;
  contact_id: number | null;
  contact_name: string | null;
  organization_name: string | null;
}
