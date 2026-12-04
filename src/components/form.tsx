"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode } from "react";
import type { ActionState } from "@/lib/actions";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

const FormState = createContext<ActionState & { pending?: boolean }>({});

/**
 * Submits through startTransition instead of <form action>, so React does not reset the
 * fields after an action that returned errors. The pressed button's name/value is kept.
 */
export function submitWithoutReset(event: FormEvent<HTMLFormElement>, dispatch: (form: FormData) => void) {
  event.preventDefault();
  const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
  const form = new FormData(event.currentTarget, submitter);
  startTransition(() => dispatch(form));
}

/** Form bound to a server action. Field errors and the user's input come back through context. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: Action;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <FormState.Provider value={{ ...state, pending }}>
      <form ref={ref} onSubmit={(e) => submitWithoutReset(e, formAction)} className={className ?? "space-y-4"} noValidate>
        <FormAlert />
        {children}
      </form>
    </FormState.Provider>
  );
}

function FormAlert() {
  const state = useContext(FormState);
  if (state.error) {
    return (
      <div role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
        {state.error}
      </div>
    );
  }
  if (state.ok && state.message) {
    return (
      <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {state.message}
      </div>
    );
  }
  return null;
}

const inputClass =
  "block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-100 aria-invalid:border-red-400";

function useField(name: string, defaultValue?: string | number | null) {
  const state = useContext(FormState);
  const error = state.fields?.[name];
  const value = state.values && name in state.values ? state.values[name] : (defaultValue ?? "");
  return { error, value: String(value), key: `${name}-${state.values ? JSON.stringify(state.values[name] ?? "") : "init"}` };
}

function Wrapper({ name, label, hint, error, children }: { name: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label htmlFor={name} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs text-red-700">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Field({
  name,
  label,
  type = "text",
  defaultValue,
  hint,
  required,
  ...rest
}: {
  name: string;
  label: string;
  type?: string;
  defaultValue?: string | number | null;
  hint?: string;
  required?: boolean;
  placeholder?: string;
  min?: string | number;
  max?: string | number;
  autoComplete?: string;
}) {
  const f = useField(name, defaultValue);
  return (
    <Wrapper name={name} label={required ? `${label} *` : label} hint={hint} error={f.error}>
      <input
        key={f.key}
        id={name}
        name={name}
        type={type}
        defaultValue={type === "password" ? undefined : f.value}
        aria-invalid={f.error ? true : undefined}
        aria-describedby={f.error ? `${name}-error` : undefined}
        className={inputClass}
        {...rest}
      />
    </Wrapper>
  );
}

export function TextArea({
  name,
  label,
  defaultValue,
  hint,
  required,
  rows = 3,
}: {
  name: string;
  label: string;
  defaultValue?: string | null;
  hint?: string;
  required?: boolean;
  rows?: number;
}) {
  const f = useField(name, defaultValue);
  return (
    <Wrapper name={name} label={required ? `${label} *` : label} hint={hint} error={f.error}>
      <textarea
        key={f.key}
        id={name}
        name={name}
        rows={rows}
        defaultValue={f.value}
        aria-invalid={f.error ? true : undefined}
        className={inputClass}
      />
    </Wrapper>
  );
}

export function Select({
  name,
  label,
  options,
  defaultValue,
  hint,
  required,
  placeholder,
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValue?: string | null;
  hint?: string;
  required?: boolean;
  placeholder?: string;
}) {
  const f = useField(name, defaultValue);
  return (
    <Wrapper name={name} label={required ? `${label} *` : label} hint={hint} error={f.error}>
      <select key={f.key} id={name} name={name} defaultValue={f.value} aria-invalid={f.error ? true : undefined} className={inputClass}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}

/** Error message for a field that has no input of its own (for example a checkbox list). */
export function FieldError({ name }: { name: string }) {
  const state = useContext(FormState);
  const error = state.fields?.[name];
  return error ? <p className="text-xs text-red-700">{error}</p> : null;
}

export function SubmitButton({
  children,
  pendingText = "Menyimpan...",
  variant = "primary",
  name,
  value,
}: {
  children: ReactNode;
  pendingText?: string;
  variant?: "primary" | "danger" | "secondary";
  name?: string;
  value?: string;
}) {
  const { pending } = useContext(FormState);
  const styles = {
    primary: "bg-teal-700 text-white hover:bg-teal-800",
    danger: "bg-red-600 text-white hover:bg-red-700",
    secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  }[variant];
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 ${styles}`}
    >
      {pending ? pendingText : children}
    </button>
  );
}

/** Submit button that asks for confirmation first (used for delete). */
export function ConfirmButton({ children, message }: { children: ReactNode; message: string }) {
  const { pending } = useContext(FormState);
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className="inline-flex items-center justify-center rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
    >
      {pending ? "Memproses..." : children}
    </button>
  );
}
