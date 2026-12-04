import { NextResponse, type NextRequest } from "next/server";
import { loadContext, type Ctx } from "./context";
import { AppError, toAppError } from "./errors";
import { createCookieClient, createTokenClient } from "./supabase/server";
import { paging } from "./validation";

/**
 * Response shapes of the REST API:
 *   single item  -> { data: {...} }
 *   list         -> { data: [...], meta: { page, pageSize, total } }
 *   error        -> { error: { code, message, fields? } }
 */
export function errorResponse(error: unknown): NextResponse {
  const err = toAppError(error);
  return NextResponse.json(
    { error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}) } },
    { status: err.status },
  );
}

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function list<T>(data: T[], total: number, page: { page: number; pageSize: number }): NextResponse {
  return NextResponse.json({ data, meta: { page: page.page, pageSize: page.pageSize, total } });
}

/** Signed-in user from `Authorization: Bearer <access token>`, falling back to the browser session cookie. */
export async function apiContext(req: NextRequest): Promise<Ctx> {
  const header = req.headers.get("authorization");
  if (header) {
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) throw new AppError("UNAUTHORIZED", "Header Authorization harus berformat 'Bearer <token>'");
    return loadContext(createTokenClient(match[1]), match[1]);
  }
  return loadContext(await createCookieClient());
}

export async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    const body = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    // handled below
  }
  throw new AppError("INVALID_JSON", "Body permintaan harus berupa objek JSON");
}

type Handler<P> = (args: { req: NextRequest; ctx: Ctx; params: P; query: URLSearchParams }) => Promise<NextResponse>;

/** Wraps a route handler with authentication and uniform error responses. */
export function route<P = Record<string, never>>(handler: Handler<P>) {
  return async (req: NextRequest, context: { params: Promise<P> }) => {
    try {
      const ctx = await apiContext(req);
      const params = await context.params;
      return await handler({ req, ctx, params, query: req.nextUrl.searchParams });
    } catch (error) {
      return errorResponse(error);
    }
  };
}

export { paging };
