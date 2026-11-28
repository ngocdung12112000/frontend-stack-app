import { refreshRouteHandler } from "@stackshop/auth/server";

/** GET /api/auth/refresh?returnUrl=/account (shared implementation in @stackshop/auth). */
export const GET = refreshRouteHandler;
