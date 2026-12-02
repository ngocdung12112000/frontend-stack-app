"use server";

import { revalidatePath } from "next/cache";
import { fromProblem, networkFailure, type ActionResult } from "@stackshop/auth";
import { createAuthedApi, getAccessToken, validationFailure } from "@stackshop/auth/server";
import { profileSchema, type ProfileInput } from "@/lib/schemas/account";

// See security/actions.ts: an action cannot refresh (no `rt`), so a 401 is SESSION_EXPIRED and
// the client navigates to /api/auth/refresh.
const expired = () => fromProblem(undefined, { status: 401, headers: new Headers() });

/** US-02.1: PATCH /users/me. An empty phone clears it; both fields are always sent. */
export async function updateProfileAction(input: ProfileInput): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!(await getAccessToken())) return expired();

  try {
    const { error, response } = await createAuthedApi().PATCH("/api/v1/users/me", {
      body: { fullName: parsed.data.fullName, phone: parsed.data.phone },
    });
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  revalidatePath("/account");
  return { ok: true };
}
