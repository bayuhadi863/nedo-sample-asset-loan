import type { PostgrestError } from "@supabase/supabase-js";

/**
 * Business error codes shared by the REST API and the web screens.
 * Codes raised by the database workflow functions arrive in PostgrestError.details.
 */
export const ERROR_STATUS: Record<string, number> = {
  VALIDATION: 422,
  INVALID_JSON: 400,
  UNAUTHORIZED: 401,
  ACCOUNT_INACTIVE: 403,
  FORBIDDEN: 403,
  SELF_APPROVAL: 403,
  NOT_FOUND: 404,
  DUPLICATE: 409,
  IN_USE: 409,
  INVALID_STATE: 409,
  ASSET_BOOKED: 409,
  ASSET_UNAVAILABLE: 409,
  ASSET_NOT_READY: 409,
  ASSET_ON_LOAN: 409,
  BORROWER_HAS_OVERDUE: 409,
  PERIOD_PASSED: 409,
  SELF_CHANGE: 409,
  START_IN_PAST: 422,
  INVALID_PERIOD: 422,
  PERIOD_TOO_LONG: 422,
  TOO_MANY_ITEMS: 422,
  INTERNAL: 500,
};

export class AppError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fields?: Record<string, string>;

  constructor(code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.code = code;
    this.status = ERROR_STATUS[code] ?? 400;
    this.fields = fields;
  }
}

export function notFound(what: string): AppError {
  return new AppError("NOT_FOUND", `${what} tidak ditemukan`);
}

export function forbidden(message = "Peran Anda tidak boleh melakukan tindakan ini"): AppError {
  return new AppError("FORBIDDEN", message);
}

/** Translates a Supabase/PostgREST error into an AppError with a user-facing message. */
export function fromDb(error: PostgrestError, notFoundLabel = "Data"): AppError {
  if (error.code === "P0001" && error.details && error.details in ERROR_STATUS) {
    return new AppError(error.details, error.message);
  }
  switch (error.code) {
    case "23505":
      return new AppError("DUPLICATE", "Kode sudah dipakai data lain. Gunakan kode yang berbeda");
    case "23503":
      return new AppError("IN_USE", `${notFoundLabel} masih dipakai data lain sehingga tidak bisa dihapus`);
    case "42501":
      return forbidden("Anda tidak punya akses untuk tindakan ini");
    case "PGRST116":
      return notFound(notFoundLabel);
    case "22P02":
      return new AppError("VALIDATION", "Format ID tidak valid");
    default:
      console.error("Unexpected database error", error);
      return new AppError("INTERNAL", "Terjadi kesalahan pada server. Coba lagi beberapa saat lagi");
  }
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  console.error("Unexpected error", error);
  return new AppError("INTERNAL", "Terjadi kesalahan pada server. Coba lagi beberapa saat lagi");
}
