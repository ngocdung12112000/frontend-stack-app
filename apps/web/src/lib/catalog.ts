import "server-only";
import type { CatalogComponents } from "@ngocdung12112000/api-client";
import { cacheLife, cacheTag } from "next/cache";
import { createServerApi } from "@/lib/api";

type Schemas = CatalogComponents["schemas"];
export type CategoryNode = Schemas["CategoryNodeDto"];
export type CategoryDetail = Schemas["CategoryDto"];
export type ProductCardData = Schemas["ProductDto"];
export type ProductPage = Schemas["ProductDtoPagedResult"];
export type ProductDetail = Schemas["ProductDetailDto"];

export type CatalogResult<T> =
  { ok: true; data: T } | { ok: false; notFound: boolean; code?: string };

export type ProductSort = "newest" | "price_asc" | "price_desc" | "name";
export const PRODUCT_SORTS: readonly { value: ProductSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name", label: "Name" },
];

export function parseSort(value: string | undefined): ProductSort {
  return PRODUCT_SORTS.some((s) => s.value === value) ? (value as ProductSort) : "newest";
}

export function parsePage(value: string | undefined): number {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : 1;
}

/**
 * Cache policy. There is no backend revalidate webhook yet (F03 section 11), so entries live
 * for ~1 minute and carry tags (`product:{slug}`, `product:{id}`, `category-tree`, ...) that a
 * future POST /revalidate route can pass to revalidateTag. Failures are cached for ~1 second
 * only (profile "seconds" is too short to be stored, so it resolves at request time).
 */
const LIFE = { stale: 30, revalidate: 60, expire: 300 } as const;

type Failure = { ok: false; notFound: boolean; code?: string };

function failureFrom(error: unknown, response: { status: number } | undefined): Failure {
  const code =
    error && typeof error === "object" && typeof (error as { code?: unknown }).code === "string"
      ? (error as { code: string }).code
      : undefined;
  return { ok: false, notFound: response?.status === 404, code };
}

const NETWORK_FAILURE: Failure = { ok: false, notFound: false };

export async function getCategoryTree(): Promise<CatalogResult<CategoryNode[]>> {
  "use cache";
  cacheTag("category-tree");
  try {
    const { data, error, response } = await createServerApi().GET("/api/v1/categories/tree");
    if (data) {
      cacheLife(LIFE);
      return { ok: true, data };
    }
    cacheLife("seconds");
    return failureFrom(error, response);
  } catch {
    cacheLife("seconds");
    return NETWORK_FAILURE;
  }
}

export async function getCategory(slug: string): Promise<CatalogResult<CategoryDetail>> {
  "use cache";
  cacheTag("category-tree", `category:${slug}`);
  try {
    const { data, error, response } = await createServerApi().GET("/api/v1/categories/{slug}", {
      params: { path: { slug } },
    });
    if (data) {
      cacheLife(LIFE);
      return { ok: true, data };
    }
    // A missing category is cacheable (short): the tree changes rarely.
    if (response?.status === 404) cacheLife(LIFE);
    else cacheLife("seconds");
    return failureFrom(error, response);
  } catch {
    cacheLife("seconds");
    return NETWORK_FAILURE;
  }
}

export async function getProducts(query: {
  category?: string;
  brand?: string;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
}): Promise<CatalogResult<ProductPage>> {
  "use cache";
  cacheTag("products", ...(query.category ? [`category:${query.category}`] : []));
  try {
    const { data, error, response } = await createServerApi().GET("/api/v1/products", {
      params: { query },
    });
    if (data) {
      cacheLife(LIFE);
      return { ok: true, data };
    }
    cacheLife("seconds");
    return failureFrom(error, response);
  } catch {
    cacheLife("seconds");
    return NETWORK_FAILURE;
  }
}

export async function getProduct(slug: string): Promise<CatalogResult<ProductDetail>> {
  "use cache";
  cacheTag(`product:${slug}`);
  try {
    const { data, error, response } = await createServerApi().GET("/api/v1/products/{slug}", {
      params: { path: { slug } },
    });
    if (data) {
      // Same entry is also reachable by id, as the spec's webhook sends `product:{id}`.
      if (data.id) cacheTag(`product:${data.id}`);
      cacheLife(LIFE);
      return { ok: true, data };
    }
    // CATALOG_PRODUCT_NOT_FOUND: keep it short so a freshly published product appears quickly.
    cacheLife("seconds");
    return failureFrom(error, response);
  } catch {
    cacheLife("seconds");
    return NETWORK_FAILURE;
  }
}
