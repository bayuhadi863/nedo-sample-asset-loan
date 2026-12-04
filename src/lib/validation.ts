import { AppError } from "./errors";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

type Opts = { required?: boolean };

function isBlank(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "");
}

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Collects field errors for one request body. Each reader returns the cleaned value
 * (or undefined when absent), and done() throws a VALIDATION error listing every field.
 * For partial updates, read a field only when has(name) is true.
 */
export function validator(raw: Record<string, unknown>) {
  const fields: Record<string, string> = {};

  const fail = (name: string, message: string) => {
    if (!fields[name]) fields[name] = message;
    return undefined;
  };

  return {
    fields,
    has: (name: string) => Object.prototype.hasOwnProperty.call(raw, name),

    text(name: string, label: string, opts: Opts & { max?: number; pattern?: RegExp; patternHint?: string } = {}) {
      const value = raw[name];
      if (isBlank(value)) return opts.required ? fail(name, `${label} wajib diisi`) : null;
      if (typeof value !== "string") return fail(name, `${label} harus berupa teks`);
      const text = value.trim();
      if (opts.max && text.length > opts.max) return fail(name, `${label} paling banyak ${opts.max} karakter`);
      if (opts.pattern && !opts.pattern.test(text)) return fail(name, opts.patternHint ?? `${label} tidak valid`);
      return text;
    },

    int(name: string, label: string, opts: Opts & { min?: number; max?: number } = {}) {
      const value = raw[name];
      if (isBlank(value)) return opts.required ? fail(name, `${label} wajib diisi`) : null;
      const num = typeof value === "number" ? value : Number(value);
      if (!Number.isInteger(num)) return fail(name, `${label} harus bilangan bulat`);
      if (opts.min !== undefined && num < opts.min) return fail(name, `${label} minimal ${opts.min}`);
      if (opts.max !== undefined && num > opts.max) return fail(name, `${label} maksimal ${opts.max}`);
      return num;
    },

    oneOf<T extends string>(name: string, label: string, values: readonly T[], opts: Opts = {}) {
      const value = raw[name];
      if (isBlank(value)) return opts.required ? fail(name, `${label} wajib dipilih`) : null;
      if (typeof value !== "string" || !values.includes(value as T)) {
        return fail(name, `${label} harus salah satu dari: ${values.join(", ")}`);
      }
      return value as T;
    },

    bool(name: string, label: string, opts: Opts = {}) {
      const value = raw[name];
      if (isBlank(value)) return opts.required ? fail(name, `${label} wajib diisi`) : null;
      if (typeof value === "boolean") return value;
      if (value === "true") return true;
      if (value === "false") return false;
      return fail(name, `${label} harus true atau false`);
    },

    date(name: string, label: string, opts: Opts = {}) {
      const value = raw[name];
      if (isBlank(value)) return opts.required ? fail(name, `${label} wajib diisi`) : null;
      if (typeof value !== "string" || !DATE_RE.test(value) || Number.isNaN(Date.parse(value))) {
        return fail(name, `${label} harus tanggal berformat YYYY-MM-DD`);
      }
      return value;
    },

    uuid(name: string, label: string, opts: Opts = {}) {
      const value = raw[name];
      if (isBlank(value)) return opts.required ? fail(name, `${label} wajib dipilih`) : null;
      if (typeof value !== "string" || !UUID_RE.test(value)) return fail(name, `${label} tidak valid`);
      return value;
    },

    uuidList(name: string, label: string, opts: Opts & { max?: number } = {}) {
      const value = raw[name];
      const list = Array.isArray(value) ? value : isBlank(value) ? [] : [value];
      if (list.length === 0) return opts.required ? fail(name, `Pilih minimal satu ${label}`) : [];
      if (!list.every((v) => typeof v === "string" && UUID_RE.test(v))) return fail(name, `Daftar ${label} tidak valid`);
      const unique = [...new Set(list as string[])];
      if (opts.max && unique.length > opts.max) return fail(name, `Paling banyak ${opts.max} ${label}`);
      return unique;
    },

    done() {
      if (Object.keys(fields).length > 0) {
        throw new AppError("VALIDATION", "Periksa kembali isian yang ditandai", { ...fields });
      }
    },
  };
}

export function requireUuid(id: string, label: string): string {
  if (!UUID_RE.test(id)) throw new AppError("NOT_FOUND", `${label} tidak ditemukan`);
  return id;
}

/** Strips characters that would break a PostgREST or() filter. */
export function searchTerm(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.replace(/[%,()*\\]/g, " ").trim().slice(0, 60);
  return cleaned || null;
}

export function paging(params: URLSearchParams, defaultSize = 20) {
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, Number.parseInt(params.get("pageSize") ?? String(defaultSize), 10) || defaultSize));
  return { page, pageSize, from: (page - 1) * pageSize, to: page * pageSize - 1 };
}

export type Paging = ReturnType<typeof paging>;
