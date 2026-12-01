import { refreshRouteHandler } from "@stackshop/auth/server";

/** GET /api/auth/refresh?returnUrl=/products (shared implementation in @stackshop/auth). */
export const GET = refreshRouteHandler;
