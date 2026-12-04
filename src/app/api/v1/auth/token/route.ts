import { NextResponse, type NextRequest } from "next/server";
import { AppError } from "@/lib/errors";
import { errorResponse, readBody } from "@/lib/http";
import { createAnonClient } from "@/lib/supabase/server";
import { validator } from "@/lib/validation";

/**
 * POST /api/v1/auth/token
 * Signs in with email and password and returns a Supabase access token for the
 * `Authorization: Bearer <token>` header of every other endpoint.
 */
export async function POST(req: NextRequest) {
  try {
    const v = validator(await readBody(req));
    const email = v.text("email", "Email", { required: true, max: 200 });
    const password = v.text("password", "Kata sandi", { required: true, max: 200 });
    v.done();

    const { data, error } = await createAnonClient().auth.signInWithPassword({ email: email!, password: password! });
    if (error || !data.session) throw new AppError("UNAUTHORIZED", "Email atau kata sandi salah");

    return NextResponse.json({
      data: {
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
        token_type: "bearer",
        expires_in: data.session.expires_in,
        user_id: data.user.id,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
