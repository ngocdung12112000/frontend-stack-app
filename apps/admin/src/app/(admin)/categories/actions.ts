"use server";

import type { CatalogComponents } from "@ngocdung12112000/api-client";
import { z } from "zod";
import type { ActionResult } from "@stackshop/auth";
import { validationFailure } from "@stackshop/auth/server";
import { adminCall, ifMatch } from "@/lib/admin-api";
import { categorySchema, type CategoryInput } from "@/lib/schemas/catalog";

export type Category = CatalogComponents["schemas"]["AdminCategoryDto"];
export type CategoryResult = ActionResult<Category>;

const idSchema = z.string().min(1).max(64);
const versionSchema = z.number().int().min(0);

const attributeSchema = (v: CategoryInput) =>
  v.attributeSchema.map((d) => ({
    key: d.key,
    label: d.label,
    type: d.type,
    unit: d.unit || null,
    options: d.type === "enum" ? (d.options ?? []) : null,
    filterable: d.filterable,
    required: d.required,
  }));

export async function createCategoryAction(input: CategoryInput): Promise<CategoryResult> {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return validationFailure(parsed.error);
  const v = parsed.data;
  return adminCall((api) =>
    api.POST("/api/v1/admin/categories", {
      body: {
        name: v.name,
        slug: v.slug || null,
        parentId: v.parentId || null,
        sort: v.sort,
        isActive: v.isActive,
        attributeSchema: attributeSchema(v),
      },
    }),
  );
}

/** Slug and parent are immutable after creation (F03 section 11): the update never sends them as changes. */
export async function updateCategoryAction(
  id: string,
  version: number,
  parentId: string | null,
  input: CategoryInput,
): Promise<CategoryResult> {
  const parsed = categorySchema.safeParse(input);
  const meta = z.object({ id: idSchema, version: versionSchema }).safeParse({ id, version });
  if (!meta.success) return validationFailure(meta.error);
  if (!parsed.success) return validationFailure(parsed.error);
  const v = parsed.data;
  return adminCall((api) =>
    api.PUT("/api/v1/admin/categories/{id}", {
      params: { path: { id } },
      headers: ifMatch(version),
      body: {
        name: v.name,
        slug: v.slug || null,
        parentId,
        sort: v.sort,
        isActive: v.isActive,
        attributeSchema: attributeSchema(v),
      },
    }),
  );
}

export async function deleteCategoryAction(id: string, version: number): Promise<ActionResult> {
  const meta = z.object({ id: idSchema, version: versionSchema }).safeParse({ id, version });
  if (!meta.success) return validationFailure(meta.error);
  return adminCall((api) =>
    api.DELETE("/api/v1/admin/categories/{id}", {
      params: { path: { id } },
      headers: ifMatch(version),
    }),
  );
}
