"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  NativeSelect,
} from "@stackshop/ui";
import { SESSION_EXPIRED, refreshUrl, type ActionResult } from "@stackshop/auth";
import {
  createBrandAction,
  deleteBrandAction,
  updateBrandAction,
  type Brand,
} from "@/app/(admin)/brands/actions";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
  type Category,
} from "@/app/(admin)/categories/actions";
import {
  brandSchema,
  categorySchema,
  type BrandInput,
  type CategoryInput,
} from "@/lib/schemas/catalog";
import { ConflictDialog } from "./product/conflict-dialog";
import { applyFailure, FormAlert } from "./form-utils";

function useConflict() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return {
    open,
    show: () => setOpen(true),
    dialog: (
      <ConflictDialog
        open={open}
        onKeepEditing={() => setOpen(false)}
        onReload={() => {
          setOpen(false);
          router.refresh(); // the page re-keys the form by version, so it remounts with fresh data
        }}
      />
    ),
  };
}

/** Two-step delete with If-Match. Errors (CATEGORY_HAS_PRODUCTS, BRAND_IN_USE, ...) are shown in the dialog. */
function DeleteButton({
  label,
  onDelete,
  onDone,
}: {
  label: string;
  onDelete: () => Promise<ActionResult>;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
        Delete
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {label}?</DialogTitle>
            <DialogDescription>
              This cannot be undone. If it is still in use you will be told, and can deactivate it
              instead.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  const result = await onDelete();
                  if (result.ok) onDone();
                  else if (result.code === SESSION_EXPIRED)
                    window.location.assign(refreshUrl(window.location.pathname));
                  else setError(result.formError ?? "Could not delete.");
                })
              }
            >
              {pending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function BrandForm({ brand, readOnly = false }: { brand?: Brand; readOnly?: boolean }) {
  const router = useRouter();
  const conflict = useConflict();
  const [version, setVersion] = useState(brand?.version ?? 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const form = useForm<BrandInput>({
    resolver: zodResolver(brandSchema),
    defaultValues: {
      name: brand?.name ?? "",
      slug: brand?.slug ?? "",
      logoUrl: brand?.logoUrl ?? "",
      isActive: brand?.isActive ?? true,
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    setSaved(false);
    startTransition(async () => {
      if (!brand?.id) {
        const result = await createBrandAction(values);
        if (result.ok) {
          router.push("/brands");
          router.refresh();
        } else setFormError(applyFailure(form, result));
        return;
      }
      const result = await updateBrandAction(brand.id, version, values);
      if (result.ok) {
        setVersion(result.data?.version ?? version);
        setSaved(true);
      } else if (result.code === "CATALOG_VERSION_MISMATCH") conflict.show();
      else setFormError(applyFailure(form, result));
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} noValidate className="max-w-xl">
        <fieldset disabled={readOnly} className="m-0 grid min-w-0 gap-4 border-0 p-0">
          <FormAlert message={formError} />
          {saved && (
            <Alert variant="success" role="status">
              <AlertDescription>Saved.</AlertDescription>
            </Alert>
          )}
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slug</FormLabel>
                <FormControl>
                  <Input placeholder="generated from the name" {...field} />
                </FormControl>
                <FormDescription>Editable; changes the storefront brand URL.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="logoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Logo URL</FormLabel>
                <FormControl>
                  <Input placeholder="https://..." {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2">
                <FormControl>
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </FormControl>
                <FormLabel>Active</FormLabel>
              </FormItem>
            )}
          />
          {!readOnly && (
            <div className="flex gap-2">
              <Button type="submit" disabled={pending} aria-busy={pending}>
                {pending ? "Saving..." : brand?.id ? "Save changes" : "Create brand"}
              </Button>
              {brand?.id && (
                <DeleteButton
                  label={`brand "${brand.name}"`}
                  onDelete={() => deleteBrandAction(brand.id as string, version)}
                  onDone={() => {
                    router.push("/brands");
                    router.refresh();
                  }}
                />
              )}
            </div>
          )}
          {conflict.dialog}
        </fieldset>
      </form>
    </Form>
  );
}

const ATTRIBUTE_TYPES = ["text", "number", "bool", "enum"] as const;

export function CategoryForm({
  category,
  parents,
  readOnly = false,
}: {
  readOnly?: boolean;
  category?: Category;
  /** Candidate parents for creation (levels 1-2; the API caps depth at 3). */
  parents: Category[];
}) {
  const router = useRouter();
  const conflict = useConflict();
  const [version, setVersion] = useState(category?.version ?? 0);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const editing = !!category?.id;

  const form = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: category?.name ?? "",
      slug: category?.slug ?? "",
      parentId: category?.parentId ?? "",
      sort: category?.sort ?? 0,
      isActive: category?.isActive ?? true,
      attributeSchema: (category?.attributeSchema ?? []).map((d) => ({
        key: d.key ?? "",
        label: d.label ?? "",
        type: (ATTRIBUTE_TYPES as readonly string[]).includes(d.type ?? "")
          ? (d.type as (typeof ATTRIBUTE_TYPES)[number])
          : "text",
        unit: d.unit ?? "",
        options: d.options ?? [],
        filterable: d.filterable ?? false,
        required: d.required ?? false,
      })),
    },
  });
  const attrs = useFieldArray({ control: form.control, name: "attributeSchema" });
  const watchedAttrs = useWatch({ control: form.control, name: "attributeSchema" });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);
    setSaved(false);
    startTransition(async () => {
      if (!editing) {
        const result = await createCategoryAction(values);
        if (result.ok) {
          router.push("/categories");
          router.refresh();
        } else setFormError(applyFailure(form, result));
        return;
      }
      const result = await updateCategoryAction(
        category!.id as string,
        version,
        category!.parentId ?? null,
        values,
      );
      if (result.ok) {
        setVersion(result.data?.version ?? version);
        setSaved(true);
      } else if (result.code === "CATALOG_VERSION_MISMATCH") conflict.show();
      else setFormError(applyFailure(form, result));
    });
  });

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} noValidate className="max-w-3xl">
        <fieldset disabled={readOnly} className="m-0 grid min-w-0 gap-4 border-0 p-0">
          <FormAlert message={formError} />
          {saved && (
            <Alert variant="success" role="status">
              <AlertDescription>Saved.</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Slug</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="generated from the name"
                      readOnly={editing}
                      aria-readonly={editing}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    {editing
                      ? "Fixed after creation."
                      : "Leave empty to generate it. Cannot be changed later."}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Parent</FormLabel>
                  <FormControl>
                    <NativeSelect {...field} disabled={editing}>
                      <option value="">None (top level)</option>
                      {parents
                        .filter((p) => (p.level ?? 1) < 3)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {"  ".repeat(Math.max(0, (p.level ?? 1) - 1))}
                            {p.name}
                          </option>
                        ))}
                    </NativeSelect>
                  </FormControl>
                  <FormDescription>Up to 3 levels. Fixed after creation.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sort"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sort order</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                      onBlur={field.onBlur}
                      ref={field.ref}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center gap-2">
                <FormControl>
                  <input
                    type="checkbox"
                    className="size-4"
                    checked={field.value}
                    onChange={(e) => field.onChange(e.target.checked)}
                  />
                </FormControl>
                <FormLabel>Active (visible in the storefront menu)</FormLabel>
              </FormItem>
            )}
          />

          <fieldset className="grid gap-3 rounded-lg border p-4">
            <legend className="px-1 text-sm font-medium">Attribute schema</legend>
            <p className="text-sm text-muted-foreground">
              Products in this category get a form generated from these attributes. Existing
              products are not re-validated when the schema changes.
            </p>
            {attrs.fields.map((f, i) => {
              const type = watchedAttrs?.[i]?.type;
              return (
                <div key={f.id} className="grid gap-3 rounded-md border p-3 sm:grid-cols-6">
                  <FormField
                    control={form.control}
                    name={`attributeSchema.${i}.key`}
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Key</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`attributeSchema.${i}.label`}
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Label</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`attributeSchema.${i}.type`}
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Type</FormLabel>
                        <FormControl>
                          <NativeSelect {...field}>
                            {ATTRIBUTE_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </NativeSelect>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name={`attributeSchema.${i}.unit`}
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Unit</FormLabel>
                        <FormControl>
                          <Input {...field} value={field.value ?? ""} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {type === "enum" && (
                    <FormField
                      control={form.control}
                      name={`attributeSchema.${i}.options`}
                      render={({ field }) => (
                        <FormItem className="sm:col-span-4">
                          <FormLabel>Allowed values (comma separated)</FormLabel>
                          <FormControl>
                            <Input
                              value={(field.value ?? []).join(", ")}
                              onChange={(e) =>
                                field.onChange(
                                  e.target.value
                                    .split(",")
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                  <div className="flex flex-wrap items-center gap-4 sm:col-span-6">
                    <FormField
                      control={form.control}
                      name={`attributeSchema.${i}.required`}
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <input
                              type="checkbox"
                              className="size-4"
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                            />
                          </FormControl>
                          <FormLabel>Required</FormLabel>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`attributeSchema.${i}.filterable`}
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <input
                              type="checkbox"
                              className="size-4"
                              checked={field.value}
                              onChange={(e) => field.onChange(e.target.checked)}
                            />
                          </FormControl>
                          <FormLabel>Filterable</FormLabel>
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-auto"
                      onClick={() => attrs.remove(i)}
                      aria-label={`Remove attribute ${i + 1}`}
                    >
                      <Trash2 aria-hidden="true" /> Remove
                    </Button>
                  </div>
                </div>
              );
            })}
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  attrs.append({
                    key: "",
                    label: "",
                    type: "text",
                    unit: "",
                    options: [],
                    filterable: false,
                    required: false,
                  })
                }
              >
                <Plus aria-hidden="true" /> Add attribute
              </Button>
            </div>
          </fieldset>

          {!readOnly && (
            <div className="flex gap-2">
              <Button type="submit" disabled={pending} aria-busy={pending}>
                {pending ? "Saving..." : editing ? "Save changes" : "Create category"}
              </Button>
              {editing && (
                <DeleteButton
                  label={`category "${category!.name}"`}
                  onDelete={() => deleteCategoryAction(category!.id as string, version)}
                  onDone={() => {
                    router.push("/categories");
                    router.refresh();
                  }}
                />
              )}
            </div>
          )}
          {conflict.dialog}
        </fieldset>
      </form>
    </Form>
  );
}
