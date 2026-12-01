"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  clearSessionCookies,
  fromProblem,
  isSecureRequest,
  isStaff,
  networkFailure,
  safeReturnUrl,
  userFromToken,
  type ActionFailure,
} from "@stackshop/auth";
import {
  createServerApi,
  persistSession,
  toTokenPair,
  validationFailure,
} from "@stackshop/auth/server";
import { loginSchema, type LoginInput } from "@/lib/schemas/auth";

const NOT_AUTHORISED = "NOT_AUTHORISED";
const NOT_AUTHORISED_MESSAGE = "Not authorised. This area is for Admin and Support staff only.";

/**
 * F01 AC-8: only users whose roles include Admin or Support get a session here. For anyone else
 * the freshly issued tokens are revoked, no session cookie is ever written, and any existing
 * session cookies are cleared. Returns only on failure; success redirects.
 */
export async function loginAction(input: LoginInput, returnUrl?: string): Promise<ActionFailure> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  let tokens;
  try {
    const api = createServerApi();
    const { data, error, response } = await api.POST("/api/v1/auth/login", { body: parsed.data });
    tokens = data ? toTokenPair(data) : null;
    if (!tokens) return fromProblem(error, response);

    if (!isStaff(userFromToken(tokens.accessToken))) {
      try {
        await api.POST("/api/v1/auth/logout", {
          headers: { Authorization: `Bearer ${tokens.accessToken}` },
          body: { refreshToken: tokens.refreshToken, allDevices: false },
        });
      } catch {
        // Best effort: the tokens are discarded either way.
      }
      clearSessionCookies(await cookies(), isSecureRequest(await headers()));
      return { ok: false, code: NOT_AUTHORISED, formError: NOT_AUTHORISED_MESSAGE };
    }
  } catch {
    return networkFailure();
  }

  await persistSession(tokens);
  redirect(safeReturnUrl(returnUrl, "/products"));
}
