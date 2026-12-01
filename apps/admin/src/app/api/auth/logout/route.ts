import { createLogoutHandler } from "@stackshop/auth/server";

/** POST /api/auth/logout (shared implementation in @stackshop/auth). Returns to the login page. */
export const POST = createLogoutHandler({ defaultReturnUrl: "/login" });
