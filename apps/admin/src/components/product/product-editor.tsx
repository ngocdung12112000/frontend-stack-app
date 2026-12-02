"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { useCallback, useMemo, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@stackshop/ui";
import { SESSION_EXPIRED, refreshUrl, type ActionFailure } from "@stackshop/auth";
import {
  changeStatusAction,
  createProductAction,
  getProductAction,
  updateDetailsAction,
} from "@/app/(admin)/products/actions";
import { publishRequirementLabels } from "@/lib/catalog-messages";
import {
  attributeDefaults,
  buildAttributeZod,
  toAttributePayload,
  type AttributeDef,
  type AttributeFormValues,
} from "@/lib/attributes";
import {
  productDetailsSchema,
  type ProductDetailsInput,
  type StatusAction,
} from "@/lib/schemas/catalog";
import { applyFailure, FormAlert } from "../form-utils";
import { AttributeFields } from "./attribute-fields";
import { ConflictDialog } from "./conflict-dialog";
import { ImagesPanel } from "./images-panel";
import type {
  AdminBrand,
  AdminCategory,
  AdminProduct,
  Mutate,
  ProductResult,
} from "./product-types";
import { VariantsPanel } from "./variants-panel";

const STATUS_VARIANT = { Draft: "secondary", Published: "success", Archived: "outline" } as const;

function toFormValues(
  product: AdminProduct | null,
  categories: AdminCategory[],
): ProductDetailsInput {
  const primary = product?.primaryCategoryId ?? "";
  const schema = categories.find((c) => c.id === primary)?.attributeSchema ?? [];
  return {
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    brandId: product?.brand?.id ?? "",
    categoryIds: product?.categoryIds ?? [],
    primaryCategoryId: primary,
    tags: (product?.tags ?? []).join(", "),
    seo: { title: product?.seo?.title ?? "", description: product?.seo?.description ?? "" },
    attributes: attributeDefaults(schema, product?.attributes),
  };
}

/** Read-only editors never call the API; this is what a mutation attempt resolves to. */
const forbiddenResult: ProductResult = {
  ok: false,
  code: "FORBIDDEN",
  formError: "You have read-only access to the catalog.",
};

export function ProductEditor({
  initial,
  categories,
  brands,
  readOnly = false,
}: {
  /** Support users with only catalog:read: every field and mutation control is disabled/hidden. */
  readOnly?: boolean;
  /** null = create mode */
  initial: AdminProduct | null;
  categories: AdminCategory[];
  brands: AdminBrand[];
}) {
  const [product, setProduct] = useState<AdminProduct | null>(initial);
  // The latest version lives in a ref too: several saves in a row (variant rows) must each send
  // the version returned by the previous one, before React has re-rendered.
  const versionRef = useRef<number>(initial?.version ?? 0);
  const [epoch, setEpoch] = useState(0);
  const [conflict, setConflict] = useState(false);
  const [reloading, setReloading] = useState(false);
  const [tab, setTab] = useState("general");
  const [saved, setSaved] = useState<string | null>(null);

  const form = useForm<ProductDetailsInput>({
    resolver: zodResolver(productDetailsSchema),
    defaultValues: toFormValues(initial, categories),
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const primaryCategoryId = useWatch({ control: form.control, name: "primaryCategoryId" });
  const selectedCategoryIds = useWatch({ control: form.control, name: "categoryIds" });
  const attributeSchema: AttributeDef[] = useMemo(
    () => categories.find((c) => c.id === primaryCategoryId)?.attributeSchema ?? [],
    [categories, primaryCategoryId],
  );

  const mutate: Mutate = useCallback(
    async (call) => {
      if (readOnly) return forbiddenResult;
      const result = await call(versionRef.current);
      if (result.ok && result.data) {
        versionRef.current = result.data.version ?? versionRef.current;
        setProduct(result.data);
      } else if (result.code === "CATALOG_VERSION_MISMATCH") {
        setConflict(true);
      } else if (result.code === SESSION_EXPIRED) {
        window.location.assign(refreshUrl(window.location.pathname));
      }
      return result;
    },
    [readOnly],
  );

  async function reload() {
    if (!product?.id) return;
    setReloading(true);
    const fresh = await getProductAction(product.id);
    setReloading(false);
    if (fresh.ok && fresh.data) {
      versionRef.current = fresh.data.version ?? 0;
      setProduct(fresh.data);
      form.reset(toFormValues(fresh.data, categories));
      setEpoch((e) => e + 1); // remount the variant/image panels so their local state resets
      setConflict(false);
      setFormError(null);
      setSaved("Reloaded the latest version.");
    } else {
      setFormError(fresh.formError ?? "Could not reload the product.");
      setConflict(false);
    }
  }

  function onPrimaryChange(id: string) {
    form.setValue("primaryCategoryId", id, { shouldDirty: true });
    const schema = categories.find((c) => c.id === id)?.attributeSchema ?? [];
    form.setValue("attributes", attributeDefaults(schema, product?.attributes), {
      shouldDirty: true,
    });
    form.clearErrors("primaryCategoryId");
  }

  function toggleCategory(id: string, checked: boolean) {
    const next = checked
      ? [...new Set([...selectedCategoryIds, id])]
      : selectedCategoryIds.filter((c) => c !== id);
    form.setValue("categoryIds", next, { shouldDirty: true });
    // The primary category must stay one of the selected categories.
    if (checked && !primaryCategoryId) onPrimaryChange(id);
    if (!checked && primaryCategoryId === id) onPrimaryChange(next[0] ?? "");
  }

  const onValid = (values: ProductDetailsInput) => {
    setFormError(null);
    setSaved(null);
    // Dynamic attribute validation from the category schema (AC-5, client side).
    const attributeCheck = buildAttributeZod(attributeSchema).safeParse(values.attributes);
    if (!attributeCheck.success) {
      let first = true;
      for (const issue of attributeCheck.error.issues) {
        form.setError(
          `attributes.${String(issue.path[0])}` as never,
          { type: "validate", message: issue.message },
          { shouldFocus: first },
        );
        first = false;
      }
      setTab("attributes");
      return;
    }
    const payload: ProductDetailsInput = {
      ...values,
      attributes: toAttributePayload(attributeSchema, values.attributes as AttributeFormValues),
    };
    startTransition(async () => {
      const result: ProductResult = product?.id
        ? await mutate((version) => updateDetailsAction(product.id as string, version, payload))
        : await createProductAction(payload); // redirects to the editor on success
      if (result.ok) {
        setSaved("Saved.");
        if (result.data) form.reset(toFormValues(result.data, categories));
        return;
      }
      if (result.code === "CATALOG_VERSION_MISMATCH") return; // dialog is open
      setFormError(applyFailure(form, result as ActionFailure));
      if (Object.keys(result.fieldErrors ?? {}).some((k) => k.startsWith("attributes."))) {
        setTab("attributes");
      }
    });
  };
  const submit = () => void form.handleSubmit(onValid)();

  const isNew = !product?.id;

  return (
    <div className="flex flex-col gap-4">
      {!isNew && product && (
        <StatusBar product={product} mutate={mutate} onSaved={setSaved} readOnly={readOnly} />
      )}

      {saved && (
        <Alert variant="success" role="status">
          <CheckCircle2 aria-hidden="true" />
          <AlertDescription>{saved}</AlertDescription>
        </Alert>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="attributes">Attributes</TabsTrigger>
          <TabsTrigger value="variants" disabled={isNew}>
            Options &amp; variants
          </TabsTrigger>
          <TabsTrigger value="images" disabled={isNew}>
            Images
          </TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
        </TabsList>

        <Form {...form}>
          <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0">
            <TabsContent value="general" className="grid gap-4">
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
                    <FormDescription>
                      Leave empty to generate it from the name. Changing it changes the storefront
                      URL.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea rows={8} {...field} />
                    </FormControl>
                    <FormDescription>
                      HTML is sanitised by the API. Required to publish.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="brandId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Brand</FormLabel>
                    <FormControl>
                      <NativeSelect {...field}>
                        <option value="">No brand</option>
                        {brands.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                            {b.isActive === false ? " (inactive)" : ""}
                          </option>
                        ))}
                      </NativeSelect>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <fieldset className="grid gap-2">
                <legend className="mb-1 text-sm font-medium">Categories</legend>
                {categories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No categories yet. Create one under Categories first.
                  </p>
                ) : (
                  <ul className="grid gap-1 sm:grid-cols-2">
                    {categories.map((c) => (
                      <li key={c.id}>
                        <label className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-4"
                            checked={selectedCategoryIds.includes(c.id as string)}
                            onChange={(e) => toggleCategory(c.id as string, e.target.checked)}
                          />
                          <span style={{ paddingLeft: `${((c.level ?? 1) - 1) * 12}px` }}>
                            {c.name}
                            {c.isActive === false ? " (inactive)" : ""}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>
              <FormField
                control={form.control}
                name="primaryCategoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary category</FormLabel>
                    <FormControl>
                      <NativeSelect
                        value={field.value}
                        onChange={(e) => onPrimaryChange(e.target.value)}
                        onBlur={field.onBlur}
                        ref={field.ref}
                      >
                        <option value="">Select...</option>
                        {categories
                          .filter((c) => selectedCategoryIds.includes(c.id as string))
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </NativeSelect>
                    </FormControl>
                    <FormDescription>
                      Drives the breadcrumbs and the attribute form. Required to publish.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </TabsContent>

            <TabsContent value="attributes" className="grid gap-4">
              <p className="text-sm text-muted-foreground">
                Fields come from the primary category&apos;s attribute schema.
              </p>
              <AttributeFields schema={attributeSchema} form={form} />
            </TabsContent>

            <TabsContent value="seo" className="grid gap-4">
              <FormField
                control={form.control}
                name="seo.title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SEO title</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="seo.description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>SEO description</FormLabel>
                    <FormControl>
                      <Textarea rows={3} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tags</FormLabel>
                    <FormControl>
                      <Input placeholder="comma, separated" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </TabsContent>
          </fieldset>

          {!readOnly && (tab === "general" || tab === "attributes" || tab === "seo") && (
            <div className="mt-4 grid gap-3 border-t pt-4">
              <FormAlert message={formError} />
              <div>
                <Button type="button" onClick={submit} disabled={pending} aria-busy={pending}>
                  {pending ? "Saving..." : isNew ? "Create draft" : "Save changes"}
                </Button>
              </div>
            </div>
          )}
        </Form>

        {product?.id && (
          <fieldset disabled={readOnly} className="m-0 min-w-0 border-0 p-0">
            <TabsContent value="variants">
              <VariantsPanel key={`v-${epoch}`} product={product} mutate={mutate} />
            </TabsContent>
            <TabsContent value="images">
              <ImagesPanel key={`i-${epoch}`} product={product} mutate={mutate} />
            </TabsContent>
          </fieldset>
        )}
      </Tabs>

      <ConflictDialog
        open={conflict}
        reloading={reloading}
        onReload={reload}
        onKeepEditing={() => setConflict(false)}
      />
    </div>
  );
}

function StatusBar({
  product,
  mutate,
  onSaved,
  readOnly = false,
}: {
  product: AdminProduct;
  mutate: Mutate;
  onSaved: (message: string | null) => void;
  readOnly?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [failureState, setFailure] = useState<{ failure: ActionFailure; version?: number } | null>(
    null,
  );
  // A failure only describes the version it was raised against: any later save clears it.
  const failure =
    failureState && failureState.version === product.version ? failureState.failure : null;
  const [confirmArchive, setConfirmArchive] = useState(false);
  const status = product.status ?? "Draft";

  function run(action: StatusAction) {
    setFailure(null);
    onSaved(null);
    startTransition(async () => {
      const result = await mutate((version) =>
        changeStatusAction(product.id as string, version, action),
      );
      if (result.ok) {
        onSaved(
          action === "publish"
            ? "Published. It appears on the storefront within about a minute."
            : action === "unpublish"
              ? "Unpublished (back to draft)."
              : "Archived.",
        );
      } else if (result.code !== "CATALOG_VERSION_MISMATCH") {
        setFailure({ failure: result, version: product.version });
      }
    });
  }

  const requirementRows = Object.entries(failure?.fieldErrors ?? {}).filter(([key]) =>
    Object.hasOwn(publishRequirementLabels, key),
  );

  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-muted-foreground">Status</span>
        <Badge variant={STATUS_VARIANT[status]}>{status}</Badge>
        <span className="text-xs text-muted-foreground">version {product.version}</span>
        <div className="ml-auto flex flex-wrap gap-2">
          {readOnly && <Badge variant="outline">Read-only</Badge>}
          {!readOnly && status === "Draft" && (
            <Button size="sm" onClick={() => run("publish")} disabled={pending}>
              Publish
            </Button>
          )}
          {!readOnly && status === "Published" && (
            <Button size="sm" variant="outline" onClick={() => run("unpublish")} disabled={pending}>
              Unpublish
            </Button>
          )}
          {!readOnly && status !== "Archived" && (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirmArchive(true)}
              disabled={pending}
            >
              Archive
            </Button>
          )}
        </div>
      </div>

      {failure && (
        <Alert variant="destructive" role="alert">
          <AlertTitle>{failure.formError}</AlertTitle>
          {requirementRows.length > 0 && (
            <AlertDescription>
              <ul className="list-disc pl-5">
                {requirementRows.map(([key, messages]) => (
                  <li key={key}>
                    <strong>{publishRequirementLabels[key]}:</strong> {messages.join(" ")}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          )}
        </Alert>
      )}

      <Dialog open={confirmArchive} onOpenChange={setConfirmArchive}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Archive this product?</DialogTitle>
            <DialogDescription>
              Archived products disappear from the storefront and cannot be restored. They stay
              visible here and on past orders.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmArchive(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setConfirmArchive(false);
                run("archive");
              }}
            >
              Archive
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
