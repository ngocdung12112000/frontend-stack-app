import { NextResponse, type NextRequest } from "next/server";
import { AT_COOKIE, REFRESHED_COOKIE, decideProxyAction, protectAllExcept } from "@stackshop/auth";

/** Back-office policy: every page needs a session except the login page (F01 AC-8 role check is in the layout). */
const policy = protectAllExcept(["/login"]);

/**
 * Next 16 `proxy`. Network-free: inspects only the `at` cookie, then redirects to /login or to
 * GET /api/auth/refresh (the only place that can read `rt`). Route handlers under /api are
 * excluded by the matcher, as are prefetches (a prefetch must not rotate tokens early).
 */
export function proxy(request: NextRequest) {
  const decision = decideProxyAction(
    {
      pathname: request.nextUrl.pathname,
      search: request.nextUrl.search,
      accessToken: request.cookies.get(AT_COOKIE)?.value,
      justRefreshed: request.cookies.has(REFRESHED_COOKIE),
      nowSeconds: Math.floor(Date.now() / 1000),
    },
    policy,
  );
  if (decision.action === "redirect") {
    return NextResponse.redirect(new URL(decision.to, request.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    {
      source: "/((?!api/|_next/|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|txt)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
