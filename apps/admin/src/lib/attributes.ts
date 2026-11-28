import { z } from "zod";

/** Subset of AttributeDefinitionDto the dynamic form needs. */
export type AttributeDef = {
  key?: string | null;
  label?: string | null;
  type?: string | null;
  unit?: string | null;
  options?: string[] | null;
  filterable?: boolean;
  required?: boolean;
};

/** Form-side values: numbers stay strings while typing; booleans are real booleans. */
export type AttributeFormValues = Record<string, string | boolean | undefined>;

const keyOf = (d: AttributeDef) => d.key ?? "";

/** Initial form values from the product's stored attributes, shaped to the schema. */
export function attributeDefaults(
  schema: readonly AttributeDef[],
  stored: Record<string, unknown> | null | undefined,
): AttributeFormValues {
  const out: AttributeFormValues = {};
  for (const def of schema) {
    const key = keyOf(def);
    const value = stored?.[key];
    if (def.type === "bool") out[key] = value === true;
    else out[key] = value === undefined || value === null ? "" : String(value);
  }
  return out;
}

/**
 * zod schema generated from a category's attributeSchema (BR-04). Required fields must be
 * present; numbers must parse; enums must be one of the allowed options. The API remains the
 * authority (AC-5): its errors["attributes.<key>"] land on the same fields.
 */
export function buildAttributeZod(schema: readonly AttributeDef[]) {
  const shape: Record<string, z.ZodType> = {};
  for (const def of schema) {
    const key = keyOf(def);
    const label = def.label || key;
    const required = def.required === true;
    switch (def.type) {
      case "bool":
        shape[key] = z.boolean().optional();
        break;
      case "number": {
        shape[key] = z
          .string()
          .optional()
          .superRefine((v, ctx) => {
            const s = (v ?? "").trim();
            if (s === "") {
              if (required) ctx.addIssue({ code: "custom", message: `${label} is required` });
              return;
            }
            if (!Number.isFinite(Number(s))) {
              ctx.addIssue({ code: "custom", message: `${label} must be a number` });
            }
          });
        break;
      }
      case "enum": {
        const allowed = def.options ?? [];
        shape[key] = z
          .string()
          .optional()
          .superRefine((v, ctx) => {
            const s = v ?? "";
            if (s === "") {
              if (required) ctx.addIssue({ code: "custom", message: `${label} is required` });
              return;
            }
            if (!allowed.includes(s)) {
              ctx.addIssue({
                code: "custom",
                message: `${label} must be one of: ${allowed.join(", ")}`,
              });
            }
          });
        break;
      }
      default:
        shape[key] = z
          .string()
          .optional()
          .superRefine((v, ctx) => {
            if (required && (v ?? "").trim() === "") {
              ctx.addIssue({ code: "custom", message: `${label} is required` });
            }
          });
    }
  }
  return z.object(shape);
}

/** Form values -> API payload: empty optional values are dropped, numbers are real numbers. */
export function toAttributePayload(
  schema: readonly AttributeDef[],
  values: AttributeFormValues,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const def of schema) {
    const key = keyOf(def);
    const raw = values[key];
    if (def.type === "bool") {
      // A false optional checkbox is "unset"; required booleans still send false.
      if (raw === true || (raw === false && def.required)) out[key] = raw;
      continue;
    }
    const s = typeof raw === "string" ? raw.trim() : "";
    if (s === "") continue;
    out[key] = def.type === "number" ? Number(s) : s;
  }
  return out;
}
