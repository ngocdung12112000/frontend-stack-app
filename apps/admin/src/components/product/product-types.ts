import type { CatalogComponents } from "@ngocdung12112000/api-client";
import type { ActionResult } from "@stackshop/auth";

type S = CatalogComponents["schemas"];
export type AdminProduct = S["AdminProductDto"];
export type AdminCategory = S["AdminCategoryDto"];
export type AdminBrand = S["AdminBrandDto"];
export type ProductResult = ActionResult<AdminProduct>;

/** Runs a mutation with the latest known version and applies the outcome (state, conflict dialog). */
export type Mutate = (call: (version: number) => Promise<ProductResult>) => Promise<ProductResult>;
