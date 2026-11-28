"use server";

import type { CatalogComponents } from "@ngocdung12112000/api-client";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@stackshop/auth";
import { validationFailure } from "@stackshop/auth/server";
import { adminCall, ifMatch } from "@/lib/admin-api";
import {
  imagesSchema,
  optionsSchema,
  productDetailsSchema,
  statusActionSchema,
  variantSchema,
  type ImagesInput,
  type OptionsInput,
  type ProductDetailsInput,
  type StatusAction,
  type VariantInput,
} from "@/lib/schemas/catalog";

export type AdminProduct = CatalogComponents["schemas"]["AdminProductDto"];
export type ProductResult = ActionResult<AdminProduct>;

const idSchema = z.string().min(1).max(64);
const versionSchema = z.number().int().min(0);

function guard(...checks: z.ZodSafeParseResult<unknown>[]) {
  for (const c of checks) if (!c.success) return validationFailure(c.error);
  return null;
}

function toRequest(d: ProductDetailsInput) {
  const tags = d.tags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  return {
    name: d.name,
    slug: d.slug || null,
    description: d.description,
    brandId: d.brandId || null,
    categoryIds: d.categoryIds,
    primaryCategoryId: d.primaryCategoryId || null,
    attributes: d.attributes,
    tags,
    seo: { title: d.seo.title || null, description: d.seo.description || null },
  };
}

/** Attribute errors come back as `attributes.<key>`; the form uses the same field names. */
export async function createProductAction(input: ProductDetailsInput): Promise<ProductResult> {
  const bad = guard(productDetailsSchema.safeParse(input));
  if (bad) return bad;
  const result = await adminCall((api) =>
    api.POST("/api/v1/admin/products", { body: toRequest(input) }),
  );
  if (result.ok && result.data?.id) redirect(`/products/${result.data.id}`);
  return result;
}

export async function getProductAction(id: string): Promise<ProductResult> {
  const bad = guard(idSchema.safeParse(id));
  if (bad) return bad;
  return adminCall((api) => api.GET("/api/v1/admin/products/{id}", { params: { path: { id } } }));
}

export async function updateDetailsAction(
  id: string,
  version: number,
  input: ProductDetailsInput,
): Promise<ProductResult> {
  const bad = guard(
    idSchema.safeParse(id),
    versionSchema.safeParse(version),
    productDetailsSchema.safeParse(input),
  );
  if (bad) return bad;
  return adminCall((api) =>
    api.PUT("/api/v1/admin/products/{id}", {
      params: { path: { id } },
      headers: ifMatch(version),
      body: toRequest(input),
    }),
  );
}

export async function setOptionsAction(
  id: string,
  version: number,
  options: OptionsInput,
): Promise<ProductResult> {
  const bad = guard(
    idSchema.safeParse(id),
    versionSchema.safeParse(version),
    optionsSchema.safeParse(options),
  );
  if (bad) return bad;
  return adminCall((api) =>
    api.PUT("/api/v1/admin/products/{id}/options", {
      params: { path: { id } },
      headers: ifMatch(version),
      body: { options },
    }),
  );
}

export async function upsertVariantAction(
  id: string,
  version: number,
  variant: VariantInput,
): Promise<ProductResult> {
  const parsed = variantSchema.safeParse(variant);
  const bad = guard(idSchema.safeParse(id), versionSchema.safeParse(version), parsed);
  if (bad || !parsed.success) return bad ?? { ok: false };
  const { sku, ...body } = parsed.data;
  return adminCall((api) =>
    api.PUT("/api/v1/admin/products/{id}/variants/{sku}", {
      params: { path: { id, sku } },
      headers: ifMatch(version),
      body,
    }),
  );
}

export async function deleteVariantAction(
  id: string,
  version: number,
  sku: string,
): Promise<ProductResult> {
  const bad = guard(
    idSchema.safeParse(id),
    versionSchema.safeParse(version),
    z.string().min(1).max(64).safeParse(sku),
  );
  if (bad) return bad;
  return adminCall((api) =>
    api.DELETE("/api/v1/admin/products/{id}/variants/{sku}", {
      params: { path: { id, sku } },
      headers: ifMatch(version),
    }),
  );
}

export async function setImagesAction(
  id: string,
  version: number,
  images: ImagesInput,
): Promise<ProductResult> {
  const bad = guard(
    idSchema.safeParse(id),
    versionSchema.safeParse(version),
    imagesSchema.safeParse(images),
  );
  if (bad) return bad;
  return adminCall((api) =>
    api.PUT("/api/v1/admin/products/{id}/images", {
      params: { path: { id } },
      headers: ifMatch(version),
      body: { images: images.map((i) => ({ url: i.url, alt: i.alt || null })) },
    }),
  );
}

export async function changeStatusAction(
  id: string,
  version: number,
  action: StatusAction,
): Promise<ProductResult> {
  const bad = guard(
    idSchema.safeParse(id),
    versionSchema.safeParse(version),
    statusActionSchema.safeParse(action),
  );
  if (bad) return bad;
  const path = `/api/v1/admin/products/{id}/${action}` as const;
  return adminCall((api) =>
    api.POST(path, { params: { path: { id } }, headers: ifMatch(version) }),
  );
}
