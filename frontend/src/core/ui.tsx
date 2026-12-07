import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, ApiError, type FieldErrors } from "./api";

export function useLoad<T>(path: string | null, version = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (path === null) return;
    let live = true;
    api<T>(path)
      .then((result) => live && (setData(result), setError(null)))
      .catch((err: Error) => live && setError(err.message));
    return () => {
      live = false;
    };
  }, [path, version]);
  return { data, error };
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDivElement>(null);
  // An accessible dialog moves focus inside itself when it opens, instead of autoFocus on a field.
  useEffect(() => {
    dialog.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="presentation" className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialog} className="card modal" role="dialog" aria-modal="true" aria-label={title}>
        <h1 style={{ marginBottom: 16 }}>{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className={`field${error ? " invalid" : ""}`}>
      <span>{label}</span>
      {children}
      {error && <div className="error">{error}</div>}
    </label>
  );
}

/** Submit a form to the API and expose field errors next to inputs (spec Q3). */
export function useSubmit(onDone: () => void) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(path: string, method: string, body: unknown) {
    setBusy(true);
    try {
      await api(path, { method, body });
      onDone();
    } catch (err) {
      const apiError = err instanceof ApiError ? err : new ApiError(String(err));
      setErrors(apiError.fields);
      setMessage(apiError.message);
    } finally {
      setBusy(false);
    }
  }
  return { errors, message, busy, submit };
}

export function FormActions({
  busy,
  onCancel,
  label = "Save",
}: {
  busy: boolean;
  onCancel: () => void;
  label?: string;
}) {
  return (
    <div className="modal-actions">
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="primary" disabled={busy}>
        {busy ? "Saving…" : label}
      </button>
    </div>
  );
}
