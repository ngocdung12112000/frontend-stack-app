import { Tabs, TabsContent, TabsList, TabsTrigger } from "@stackshop/ui";

export type SpecRow = { key: string; label: string; value: string };

/** Specification rows from the product's attributes, labelled/unit-ed by the category attributeSchema. */
export function buildSpecRows(
  attributes: Record<string, unknown> | null | undefined,
  schema: { key?: string | null; label?: string | null; unit?: string | null }[] | null | undefined,
): SpecRow[] {
  if (!attributes) return [];
  const defs = new Map((schema ?? []).map((d) => [d.key ?? "", d]));
  const rows: SpecRow[] = [];
  for (const [key, raw] of Object.entries(attributes)) {
    if (raw === null || raw === undefined || raw === "") continue;
    const def = defs.get(key);
    let value = typeof raw === "boolean" ? (raw ? "Yes" : "No") : String(raw);
    if (def?.unit) value = `${value} ${def.unit}`;
    rows.push({ key, label: def?.label || key, value });
  }
  return rows;
}

export function ProductTabs({
  description,
  specs,
}: {
  /** Pre-sanitised HTML from the API (the only place dangerouslySetInnerHTML is allowed). */
  description: string | null | undefined;
  specs: SpecRow[];
}) {
  return (
    <Tabs defaultValue="description">
      <TabsList>
        <TabsTrigger value="description">Description</TabsTrigger>
        <TabsTrigger value="specs">Specifications</TabsTrigger>
      </TabsList>
      <TabsContent value="description">
        {description ? (
          <div
            className="prose-sm max-w-none space-y-3 leading-relaxed [&_a]:underline [&_li]:ml-5 [&_li]:list-disc"
            dangerouslySetInnerHTML={{ __html: description }}
          />
        ) : (
          <p className="text-muted-foreground">No description yet.</p>
        )}
      </TabsContent>
      <TabsContent value="specs">
        {specs.length === 0 ? (
          <p className="text-muted-foreground">No specifications available.</p>
        ) : (
          <dl className="divide-y rounded-md border">
            {specs.map((row) => (
              <div key={row.key} className="grid grid-cols-3 gap-4 px-4 py-2 text-sm">
                <dt className="font-medium text-muted-foreground">{row.label}</dt>
                <dd className="col-span-2">{row.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </TabsContent>
    </Tabs>
  );
}
