"use server";

import type { CatalogComponents } from "@ngocdung12112000/api-client";
import { z } from "zod";
import type { ActionResult } from "@stackshop/auth";
import { validationFailure } from "@stackshop/auth/server";
import { adminCall, ifMatch } from "@/lib/admin-api";
import { brandSchema, type BrandInput } from "@/lib/schemas/catalog";

export type Brand = CatalogComponents["schemas"]["AdminBrandDto"];
export type BrandResult = ActionResult<Brand>;

const idSchema = z.string().min(1).max(64);
const versionSchema = z.number().int().min(0);

const body = (v: BrandInput) => ({
  name: v.name,
  slug: v.slug || null,
  logoUrl: v.logoUrl || null,
  isActive: v.isActive,
});

export async function createBrandAction(input: BrandInput): Promise<BrandResult> {
  const parsed = brandSchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  return adminCall((api) => api.POST("/api/v1/admin/brands", { body: body(parsed.data) }));
}

export async function updateBrandAction(
  id: string,
  version: number,
  input: BrandInput,
): Promise<BrandResult> {
  const parsed = brandSchema.safeParse(input);
  const meta = z.object({ id: idSchema, version: versionSchema }).safeParse({ id, version });
  if (!meta.success) return validationFailure(meta.error);
  if (!parsed.success) return validationFailure(parsed.error);
  return adminCall((api) =>
    api.PUT("/api/v1/admin/brands/{id}", {
      params: { path: { id } },
      headers: ifMatch(version),
      body: body(parsed.data),
    }),
  );
}

export async function deleteBrandAction(id: string, version: number): Promise<ActionResult> {
  const meta = z.object({ id: idSchema, version: versionSchema }).safeParse({ id, version });
  if (!meta.success) return validationFailure(meta.error);
  return adminCall((api) =>
    api.DELETE("/api/v1/admin/brands/{id}", {
      params: { path: { id } },
      headers: ifMatch(version),
    }),
  );
}
