"use client";

import type { Path, UseFormReturn } from "react-hook-form";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  NativeSelect,
} from "@stackshop/ui";
import type { AttributeDef } from "@/lib/attributes";
import type { ProductDetailsInput } from "@/lib/schemas/catalog";

/**
 * Form generated dynamically from the primary category's attributeSchema (BR-04, US-03.4):
 * text -> input, number -> numeric input (+unit), bool -> checkbox, enum -> select.
 * Server errors for `errors["attributes.<key>"]` land on the matching field.
 */
export function AttributeFields({
  schema,
  form,
}: {
  schema: readonly AttributeDef[];
  form: UseFormReturn<ProductDetailsInput>;
}) {
  if (schema.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        The primary category defines no attributes. Pick a primary category on the General tab, or
        add attributes to the category.
      </p>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {schema.map((def) => {
        const key = def.key ?? "";
        const name = `attributes.${key}` as Path<ProductDetailsInput>;
        const label = `${def.label || key}${def.unit ? ` (${def.unit})` : ""}`;
        return (
          <FormField
            key={key}
            control={form.control}
            name={name}
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {label}
                  {def.required && <span className="text-destructive"> *</span>}
                </FormLabel>
                {def.type === "bool" ? (
                  <FormControl>
                    <input
                      type="checkbox"
                      className="size-4 self-start rounded border"
                      checked={field.value === true}
                      onChange={(e) => field.onChange(e.target.checked)}
                      onBlur={field.onBlur}
                      ref={field.ref}
                    />
                  </FormControl>
                ) : def.type === "enum" ? (
                  <FormControl>
                    <NativeSelect
                      value={typeof field.value === "string" ? field.value : ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                    >
                      <option value="">Select...</option>
                      {(def.options ?? []).map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormControl>
                ) : (
                  <FormControl>
                    <Input
                      type={def.type === "number" ? "number" : "text"}
                      step={def.type === "number" ? "any" : undefined}
                      inputMode={def.type === "number" ? "decimal" : undefined}
                      value={typeof field.value === "string" ? field.value : ""}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      ref={field.ref}
                    />
                  </FormControl>
                )}
                {def.filterable && <FormDescription>Used as a storefront filter.</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />
        );
      })}
    </div>
  );
}
