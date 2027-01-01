"use server";

import { redirect } from "next/navigation";
import { createServerApi } from "@/lib/api";
import { mergeGuestCart } from "@/lib/cart-server";
import { persistSession, toTokenPair, validationFailure } from "@stackshop/auth/server";
import { fromProblem, networkFailure, type ActionFailure } from "@stackshop/auth";
import { safeReturnUrl } from "@stackshop/auth";
import { loginSchema, type LoginInput } from "@/lib/schemas/auth";

/** Returns only on failure; on success it sets the cookies and redirects. */
export async function loginAction(input: LoginInput, returnUrl?: string): Promise<ActionFailure> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);

  let tokens;
  try {
    const { data, error, response } = await createServerApi().POST("/api/v1/auth/login", {
      body: parsed.data,
    });
    tokens = data ? toTokenPair(data) : null;
    if (!tokens) return fromProblem(error, response);
  } catch {
    return networkFailure();
  }

  await persistSession(tokens);
  await mergeGuestCart(tokens.accessToken);
  redirect(safeReturnUrl(returnUrl, "/account"));
}
