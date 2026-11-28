import { describe, expect, it } from "vitest";
import {
  attributeDefaults,
  buildAttributeZod,
  toAttributePayload,
  type AttributeDef,
} from "./attributes";

const schema: AttributeDef[] = [
  { key: "ram", label: "Memory", type: "number", unit: "GB", required: true },
  { key: "cpu", label: "CPU", type: "text" },
  { key: "touch", label: "Touch", type: "bool" },
  { key: "finish", label: "Finish", type: "enum", options: ["matte", "gloss"], required: true },
];

describe("dynamic attribute form (BR-04, AC-5)", () => {
  it("F03_AC5_RequiredAttributes_AreEnforcedFromTheCategorySchema", () => {
    const result = buildAttributeZod(schema).safeParse({
      ram: "",
      cpu: "",
      touch: false,
      finish: "",
    });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((i) => i.path[0]);
    expect(paths).toEqual(expect.arrayContaining(["ram", "finish"]));
  });

  it("F03_AC5_TypesAreChecked_NumberAndEnum", () => {
    const result = buildAttributeZod(schema).safeParse({ ram: "lots", finish: "rough" });
    const messages = result.error?.issues.map((i) => i.message) ?? [];
    expect(messages).toContain("Memory must be a number");
    expect(messages.some((m) => m.startsWith("Finish must be one of"))).toBe(true);
  });

  it("F03_AC5_ValidValues_Pass", () => {
    expect(buildAttributeZod(schema).safeParse({ ram: "16", finish: "matte" }).success).toBe(true);
  });

  it("F03_Attributes_PayloadHasRealNumbersAndDropsEmptyOptionals", () => {
    expect(
      toAttributePayload(schema, { ram: "16", cpu: "  ", touch: false, finish: "matte" }),
    ).toEqual({ ram: 16, finish: "matte" });
    expect(toAttributePayload(schema, { ram: "8", touch: true, finish: "gloss" })).toEqual({
      ram: 8,
      touch: true,
      finish: "gloss",
    });
  });

  it("F03_Attributes_DefaultsReflectStoredValuesAndSchemaShape", () => {
    expect(attributeDefaults(schema, { ram: 16, touch: true })).toEqual({
      ram: "16",
      cpu: "",
      touch: true,
      finish: "",
    });
  });

  it("F03_Attributes_ChangingCategory_ProducesAnotherFormShape", () => {
    const other: AttributeDef[] = [{ key: "pages", label: "Pages", type: "number" }];
    expect(Object.keys(attributeDefaults(other, { ram: 16 }))).toEqual(["pages"]);
  });
});
