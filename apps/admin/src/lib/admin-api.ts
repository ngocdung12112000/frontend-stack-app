import "server-only";
import type { ProblemDetails } from "@ngocdung12112000/api-client";
import { SESSION_EXPIRED, fromProblem, networkFailure, type ActionResult } from "@stackshop/auth";
import { createAuthedApi } from "@stackshop/auth/server";
import { FORBIDDEN, catalogMessages } from "./catalog-messages";

type ApiResult<T> = { data?: T; error?: unknown; response: Response };

/** `If-Match` value for an optimistic-concurrency version (the ETag is the quoted version). */
export function ifMatch(version: number): { "If-Match": string } {
  return { "If-Match": `"${version}"` };
}

export const adminApi = createAuthedApi;

/**
 * Runs an admin API call for a Server Action and turns the response into an ActionResult:
 * ProblemDetails -> friendly message + field errors, 401 -> SESSION_EXPIRED, 403 -> FORBIDDEN.
 */
export async function adminCall<T>(
  call: (api: ReturnType<typeof createAuthedApi>) => Promise<ApiResult<T>>,
  fieldAliases?: Record<string, string>,
): Promise<ActionResult<T>> {
  let result: ApiResult<T>;
  try {
    result = await call(createAuthedApi());
  } catch {
    return networkFailure();
  }
  const { data, error, response } = result;
  if (response.ok) return { ok: true, data };
  if (response.status === 401) {
    return {
      ok: false,
      code: SESSION_EXPIRED,
      formError: "Your session has expired. Please sign in again.",
    };
  }
  if (response.status === 403) {
    return { ok: false, code: FORBIDDEN, formError: catalogMessages[FORBIDDEN] };
  }
  return fromProblem(error as ProblemDetails | undefined, response, {
    messages: catalogMessages,
    fieldAliases,
  });
}

/** Outcome of a page-level read. Pages map it to redirect / notFound / a friendly panel. */
export type PageFetch<T> =
  | { kind: "ok"; data: T }
  | { kind: "unauthorized" }
  | { kind: "forbidden" }
  | { kind: "notfound" }
  | { kind: "error" };

export async function adminFetch<T>(
  call: (api: ReturnType<typeof createAuthedApi>) => Promise<ApiResult<T>>,
): Promise<PageFetch<T>> {
  try {
    const { data, response } = await call(createAuthedApi());
    if (response.ok && data !== undefined) return { kind: "ok", data };
    if (response.status === 401) return { kind: "unauthorized" };
    if (response.status === 403) return { kind: "forbidden" };
    if (response.status === 404) return { kind: "notfound" };
    return { kind: "error" };
  } catch {
    return { kind: "error" };
  }
}
