import "server-only";

// Gateway access lives in the shared session core so apps/web and apps/admin behave the same.
export { createServerApi, getApiBaseUrl } from "@stackshop/auth/server";
