import { z } from "zod";

/**
 * Shared by the client forms and the Server Actions (re-validated server side). They mirror the
 * backend rules (F03 BR-01, BR-02, BR-06) but the API stays the authority.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SKU_PATTERN = /^[A-Z0-9][A-Z0-9._-]{1,63}$/;

const optionalSlug = z
  .string()
  .trim()
  .max(120, "Slug is too long")
  .refine((v) => v === "" || SLUG_PATTERN.test(v), "Use lowercase letters, numbers and hyphens");

export const seoSchema = z.object({
  title: z.string().trim().max(70, "Keep the SEO title under 70 characters"),
  description: z.string().trim().max(320, "Keep the SEO description under 320 characters"),
});

export const productDetailsSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200, "Name is too long"),
  slug: optionalSlug,
  description: z.string().max(20000, "Description is too long"),
  brandId: z.string(),
  categoryIds: z.array(z.string()),
  primaryCategoryId: z.string(),
  tags: z.string().max(500, "Too many tags"),
  seo: seoSchema,
  /** Dynamic: validated against the primary category's schema on the client, by the API on the server. */
  attributes: z.record(z.string(), z.unknown()),
});
export type ProductDetailsInput = z.infer<typeof productDetailsSchema>;

export const optionsSchema = z
  .array(
    z.object({
      name: z.string().trim().min(1, "Option name is required").max(40, "Name is too long"),
      values: z
        .array(z.string().trim().min(1).max(60))
        .min(1, "Add at least one value")
        .max(20, "At most 20 values per option"),
    }),
  )
  .max(3, "At most 3 options")
  .superRefine((options, ctx) => {
    const names = options.map((o) => o.name);
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: "custom", message: "Option names must be unique (case-sensitive)" });
    }
    options.forEach((o, i) => {
      if (new Set(o.values).size !== o.values.length) {
        ctx.addIssue({ code: "custom", path: [i, "values"], message: "Values must be unique" });
      }
    });
  });
export type OptionsInput = z.infer<typeof optionsSchema>;

const money = (label: string) =>
  z
    .number({ error: `${label} must be a number` })
    .finite()
    .refine((n) => Math.round(n * 100) / 100 === n, `${label} can have at most 2 decimals`);

export const variantSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .transform((s) => s.toUpperCase())
      .pipe(z.string().regex(SKU_PATTERN, "SKU: 2-64 characters, A-Z 0-9 . _ -")),
    options: z.record(z.string(), z.string()),
    price: money("Price").refine((n) => n > 0, "Price must be greater than 0"),
    compareAtPrice: money("Compare-at price").nullable(),
    weightG: z.number({ error: "Weight must be a number" }).int("Whole grams only").min(0),
    isActive: z.boolean(),
  })
  .refine((v) => v.compareAtPrice === null || v.compareAtPrice > v.price, {
    path: ["compareAtPrice"],
    message: "Compare-at price must be greater than the price",
  });
export type VariantInput = z.infer<typeof variantSchema>;

export const imagesSchema = z
  .array(
    z.object({
      url: z
        .string()
        .trim()
        .max(2000)
        .refine((u) => {
          try {
            const p = new URL(u).protocol;
            return p === "https:" || p === "http:";
          } catch {
            return false;
          }
        }, "Enter a valid http(s) image URL"),
      alt: z.string().trim().max(200).optional(),
    }),
  )
  .max(20, "At most 20 images");
export type ImagesInput = z.infer<typeof imagesSchema>;

export const attributeDefinitionSchema = z.object({
  key: z
    .string()
    .trim()
    .regex(/^[a-z][a-zA-Z0-9_]*$/, "Key: start with a letter, then letters, digits or _"),
  label: z.string().trim().min(1, "Label is required").max(80),
  type: z.enum(["text", "number", "bool", "enum"]),
  unit: z.string().trim().max(20).optional(),
  options: z.array(z.string().trim().min(1)).optional(),
  filterable: z.boolean(),
  required: z.boolean(),
});
export type AttributeDefinitionInput = z.infer<typeof attributeDefinitionSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: optionalSlug,
  parentId: z.string(),
  sort: z.number().int().min(0),
  isActive: z.boolean(),
  attributeSchema: z.array(attributeDefinitionSchema).superRefine((defs, ctx) => {
    const keys = defs.map((d) => d.key);
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: "custom", message: "Attribute keys must be unique" });
    }
    defs.forEach((d, i) => {
      if (d.type === "enum" && !(d.options && d.options.length)) {
        ctx.addIssue({
          code: "custom",
          path: [i, "options"],
          message: "Enum needs at least one option",
        });
      }
    });
  }),
});
export type CategoryInput = z.infer<typeof categorySchema>;

export const brandSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  slug: optionalSlug,
  logoUrl: z
    .string()
    .trim()
    .refine((u) => u === "" || /^https?:\/\//i.test(u), "Enter a valid http(s) URL"),
  isActive: z.boolean(),
});
export type BrandInput = z.infer<typeof brandSchema>;

export const statusActionSchema = z.enum(["publish", "unpublish", "archive"]);
export type StatusAction = z.infer<typeof statusActionSchema>;
