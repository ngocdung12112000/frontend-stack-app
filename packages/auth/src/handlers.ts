import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { createServerApi } from "./api";
import {
  AT_COOKIE,
  REFRESH_THRESHOLD_SECONDS,
  RT_COOKIE,
  applySessionCookies,
  clearSessionCookies,
  isSecureRequest,
  markRefreshed,
} from "./cookie-options";
import { getTokenExpiry } from "./jwt";
import { isSameOrigin } from "./origin";
import { refreshTokens } from "./refresh";
import { loginUrl, safeReturnUrl } from "./return-url";

/**
 * GET /api/auth/refresh?returnUrl=/account
 * proxy.ts sends navigations here when `at` is missing/expiring. `rt` is scoped to
 * /api/auth, so this is the only place that can read it. Rotates both cookies and
 * redirects back; on a dead session clears them and goes to /login.
 */
export async function refreshRouteHandler(request: NextRequest) {
  const returnUrl = safeReturnUrl(request.nextUrl.searchParams.get("returnUrl"), "/");
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, request.nextUrl));

  // A cross-site page must not be able to trigger token rotation. Same-site / direct
  // navigations (and the proxy's own redirect) are fine.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return redirectTo("/");
  }

  const secure = isSecureRequest(request.headers);
  const refreshToken = request.cookies.get(RT_COOKIE)?.value;

  if (!refreshToken) {
    const res = redirectTo(loginUrl(returnUrl));
    clearSessionCookies(res.cookies, secure);
    return res;
  }

  const outcome = await refreshTokens(refreshToken);

  if (outcome.kind === "ok") {
    const res = redirectTo(returnUrl);
    applySessionCookies(res.cookies, outcome.tokens, secure);
    markRefreshed(res.cookies, secure);
    return res;
  }

  if (outcome.kind === "invalid") {
    // IDENTITY_REFRESH_REUSED / IDENTITY_REFRESH_INVALID: the session is over.
    const res = redirectTo(loginUrl(returnUrl));
    clearSessionCookies(res.cookies, secure);
    return res;
  }

  // Gateway unavailable: keep cookies, show the login page's notice instead of looping
  // between proxy and this handler.
  const url = new URL(loginUrl(returnUrl), request.nextUrl);
  url.searchParams.set("notice", "unavailable");
  const res = NextResponse.redirect(url);
  // Make sure an unreadable stale `at` does not bounce the user straight back here.
  res.cookies.delete(AT_COOKIE);
  return res;
}

/**
 * POST /api/auth/logout  (form post; body fields: allDevices=1, returnUrl)
 * Revokes the refresh-token family (and, with allDevices, every session) and blacklists the
 * access token's jti, then clears both cookies. Cookies are cleared even if the API call fails.
 * `defaultReturnUrl` is per app ("/" for the storefront, "/login" for the admin).
 */
export function createLogoutHandler(options: { defaultReturnUrl: string }) {
  return async function logoutRouteHandler(request: NextRequest) {
    if (!isSameOrigin(request.headers)) {
      return NextResponse.json({ code: "FORBIDDEN_ORIGIN" }, { status: 403 });
    }

    const form = await request.formData().catch(() => null);
    const allDevices = form?.get("allDevices") === "1" || form?.get("allDevices") === "true";
    const returnUrl = safeReturnUrl(
      typeof form?.get("returnUrl") === "string" ? (form.get("returnUrl") as string) : null,
      options.defaultReturnUrl,
    );

    const secure = isSecureRequest(request.headers);
    let accessToken = request.cookies.get(AT_COOKIE)?.value;
    let refreshToken = request.cookies.get(RT_COOKIE)?.value;

    try {
      // The logout endpoint needs a live access token; rotate first if it lapsed.
      const exp = getTokenExpiry(accessToken);
      const stale = exp === null || exp - Date.now() / 1000 < REFRESH_THRESHOLD_SECONDS;
      if (stale && refreshToken) {
        const outcome = await refreshTokens(refreshToken);
        if (outcome.kind === "ok") {
          accessToken = outcome.tokens.accessToken;
          refreshToken = outcome.tokens.refreshToken;
        }
      }
      if (accessToken) {
        await createServerApi().POST("/api/v1/auth/logout", {
          headers: { Authorization: `Bearer ${accessToken}` },
          body: { refreshToken: refreshToken ?? null, allDevices },
        });
      }
    } catch {
      // Best effort: the local session is cleared regardless.
    }

    // 303 so the browser follows with GET.
    const res = NextResponse.redirect(new URL(returnUrl, request.nextUrl), 303);
    clearSessionCookies(res.cookies, secure);
    return res;
  };
}
