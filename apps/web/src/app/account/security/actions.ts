"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { validationFailure } from "@stackshop/auth/server";
import {
  clearSessionCookies,
  fromProblem,
  isSecureRequest,
  networkFailure,
  type ActionResult,
} from "@stackshop/auth";
import { createAuthedApi, getAccessToken } from "@stackshop/auth/server";
import { deleteAccountSchema, type DeleteAccountInput } from "@/lib/schemas/account";
import {
  changePasswordSchema,
  revokeSessionSchema,
  type ChangePasswordInput,
} from "@/lib/schemas/auth";

// Server Actions on /account/** run behind the proxy, but `rt` is not sent here, so an
// action cannot refresh. A 401 comes back as code SESSION_EXPIRED and the client navigates
// to /api/auth/refresh?returnUrl= to rotate the cookies.
const expired = () => fromProblem(undefined, { status: 401, headers: new Headers() });

export async function changePasswordAction(input: ChangePasswordInput): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!(await getAccessToken())) return expired();

  try {
    const { currentPassword, newPassword } = parsed.data;
    const { error, response } = await createAuthedApi().POST("/api/v1/auth/change-password", {
      body: { currentPassword, newPassword },
    });
    if (!response.ok) {
      return fromProblem(error, response, {
        fieldAliases: { password: "newPassword" },
      });
    }
  } catch {
    return networkFailure();
  }
  return { ok: true };
}

export async function revokeSessionAction(familyId: string): Promise<ActionResult> {
  const parsed = revokeSessionSchema.safeParse({ familyId });
  if (!parsed.success) return validationFailure(parsed.error);
  if (!(await getAccessToken())) return expired();

  try {
    const { error, response } = await createAuthedApi().DELETE(
      "/api/v1/users/me/sessions/{familyId}",
      { params: { path: { familyId: parsed.data.familyId } } },
    );
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  revalidatePath("/account/security");
  return { ok: true };
}

export async function resendConfirmationAction(): Promise<ActionResult> {
  if (!(await getAccessToken())) return expired();
  try {
    const { error, response } = await createAuthedApi().POST("/api/v1/auth/resend-confirmation");
    if (!response.ok) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }
  return { ok: true };
}

/** Where the storefront shows the "account deleted" notice. */
const ACCOUNT_DELETED_URL = "/?notice=account-deleted";

/**
 * US-02.4: DELETE /users/me with the password. 202 means the account is gone and its tokens are
 * dead, so the cookies are cleared here and the user is sent home with a notice. A wrong password
 * is a 400 (not 401), so it never triggers a refresh attempt.
 */
export async function deleteAccountAction(input: DeleteAccountInput): Promise<ActionResult> {
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  if (!(await getAccessToken())) return expired();

  try {
    const { error, response } = await createAuthedApi().DELETE("/api/v1/users/me", {
      body: { password: parsed.data.password },
    });
    if (!response.ok) {
      return fromProblem(error, response, {
        messages: { IDENTITY_INVALID_CURRENT_PASSWORD: "That password is incorrect." },
        fieldAliases: {},
      });
    }
  } catch {
    return networkFailure();
  }

  clearSessionCookies(await cookies(), isSecureRequest(await headers()));
  redirect(ACCOUNT_DELETED_URL);
}
