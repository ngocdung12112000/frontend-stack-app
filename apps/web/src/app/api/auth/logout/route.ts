import { createLogoutHandler } from "@stackshop/auth/server";

/** POST /api/auth/logout (shared implementation in @stackshop/auth). */
export const POST = createLogoutHandler({ defaultReturnUrl: "/" });
