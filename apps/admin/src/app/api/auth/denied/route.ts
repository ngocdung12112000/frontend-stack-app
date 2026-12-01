import { NextResponse, type NextRequest } from "next/server";
import { clearSessionCookies, isSecureRequest } from "@stackshop/auth";

/**
 * GET /api/auth/denied: a signed-in user without the Admin/Support role reached the back-office
 * (F01 AC-8). Cookies are host-scoped, not port-scoped, so a customer session from the storefront
 * is visible here. Clear it and send them to the login page with a notice.
 */
export function GET(request: NextRequest) {
  const res = NextResponse.redirect(new URL("/login?notice=not-authorised", request.nextUrl));
  clearSessionCookies(res.cookies, isSecureRequest(request.headers));
  return res;
}
