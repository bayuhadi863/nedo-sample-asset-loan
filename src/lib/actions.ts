import { AppError, toAppError } from "./errors";

/** State returned by every form server action and read by <ActionForm>. */
export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  code?: string;
  fields?: Record<string, string>;
  values?: Record<string, string>;
};

export function formToObject(form: FormData, arrays: string[] = []): Record<string, unknown> {
  const raw: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$")) continue;
    raw[key] = arrays.includes(key) ? form.getAll(key) : form.get(key);
  }
  return raw;
}

/** Turns an error into form state; keeps what the user typed so the form can show it again. */
export function failure(error: unknown, form?: FormData): ActionState {
  const err = toAppError(error);
  const values: Record<string, string> = {};
  form?.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$")) values[key] = value;
  });
  return {
    error: err.message,
    code: err.code,
    fields: err instanceof AppError ? err.fields : undefined,
    values,
  };
}
