/**
 * API error code -> friendly message for the back-office (F03 section 11). Raw server
 * messages are never shown. Field-level problems come back in `errors` and are mapped
 * onto form fields by fromProblem; these are the form-level summaries.
 */
export const FORBIDDEN = "FORBIDDEN";

export const catalogMessages: Record<string, string> = {
  [FORBIDDEN]:
    "Your account is not allowed to change the catalog. Ask an administrator for the catalog:write permission.",
  INVENTORY_BELOW_RESERVED: "You cannot remove more units than are available.",
  INVENTORY_CONCURRENT_UPDATE: "Someone else changed this stock at the same time. Try again.",
  INVENTORY_INVALID_ADJUSTMENT: "That change is not allowed. Check the number of units.",
  INVENTORY_SKU_NOT_FOUND: "That SKU has no stock row in this warehouse.",
  INVENTORY_VALIDATION_FAILED: "Please check the highlighted fields and try again.",
  CATALOG_VERSION_MISMATCH:
    "Someone else changed this record while you were editing. Reload to see the latest version.",
  CATALOG_IF_MATCH_REQUIRED:
    "The editor lost track of the record version (this is a bug). Reload the page and try again.",
  CATALOG_VALIDATION_FAILED: "Please check the highlighted fields and try again.",
  CATALOG_INVALID_ATTRIBUTES: "Some attributes do not match the category's attribute schema.",
  CATALOG_PUBLISH_REQUIREMENTS_NOT_MET:
    "This product cannot be published yet. Fix the items listed below.",
  CATALOG_SLUG_TAKEN: "That slug is already in use. Choose a different one.",
  CATALOG_SKU_TAKEN:
    "That SKU is already used by another variant. SKUs are unique across products.",
  CATALOG_VARIANT_COMBINATION_TAKEN: "Another variant already has this combination of options.",
  CATALOG_OPTIONS_IN_USE:
    "These options cannot be changed while existing variants use the removed values. Delete or update those variants first.",
  CATALOG_TOO_MANY_VARIANTS: "A product can have at most 100 variants.",
  CATALOG_INVALID_OPTIONS:
    "The options are invalid: use up to 3 options with up to 20 unique values each.",
  CATALOG_INVALID_VARIANT:
    "The variant is invalid: it must choose a value for every option, with a valid SKU and price.",
  CATALOG_VARIANT_NOT_FOUND: "That variant no longer exists.",
  CATALOG_VARIANT_HAS_STOCK: "This variant still has stock and cannot be removed.",
  CATALOG_INVALID_TRANSITION:
    "That status change is not allowed from the product's current status.",
  CATALOG_PRODUCT_NOT_FOUND: "This product no longer exists.",
  CATALOG_CATEGORY_NOT_FOUND: "This category no longer exists.",
  CATALOG_CATEGORY_TOO_DEEP: "Categories can be nested at most 3 levels deep.",
  CATALOG_CATEGORY_HAS_PRODUCTS:
    "This category still has products. Move them elsewhere or deactivate the category instead.",
  CATALOG_CATEGORY_HAS_CHILDREN:
    "This category still has sub-categories. Remove or move them first, or deactivate it instead.",
  CATALOG_BRAND_NOT_FOUND: "This brand no longer exists.",
  CATALOG_BRAND_IN_USE: "This brand is used by products. Deactivate it instead of deleting it.",
};

/** Labels for CATALOG_PUBLISH_REQUIREMENTS_NOT_MET `errors` keys. */
export const publishRequirementLabels: Record<string, string> = {
  variants: "Variants",
  images: "Images",
  description: "Description",
  primaryCategoryId: "Primary category",
};
