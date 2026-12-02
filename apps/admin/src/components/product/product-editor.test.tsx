import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  create: vi.fn(),
  get: vi.fn(),
  update: vi.fn(),
  options: vi.fn(),
  upsert: vi.fn(),
  del: vi.fn(),
  images: vi.fn(),
  status: vi.fn(),
}));

vi.mock("@/app/(admin)/products/actions", () => ({
  createProductAction: actions.create,
  getProductAction: actions.get,
  updateDetailsAction: actions.update,
  setOptionsAction: actions.options,
  upsertVariantAction: actions.upsert,
  deleteVariantAction: actions.del,
  setImagesAction: actions.images,
  changeStatusAction: actions.status,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { sampleProduct } from "@/mocks/handlers";
import { ProductEditor } from "./product-editor";
import type { AdminCategory } from "./product-types";

const categories: AdminCategory[] = [
  {
    id: "c1",
    name: "Laptops",
    slug: "laptops",
    level: 1,
    isActive: true,
    attributeSchema: [
      { key: "ram", label: "Memory", type: "number", unit: "GB", required: true },
      { key: "finish", label: "Finish", type: "enum", options: ["matte", "gloss"] },
    ],
  },
  {
    id: "c2",
    name: "Books",
    slug: "books",
    level: 1,
    isActive: true,
    attributeSchema: [{ key: "pages", label: "Pages", type: "number" }],
  },
];
const brands = [{ id: "b1", name: "Northwind", slug: "northwind", isActive: true }];

const fail = (code: string, extra: Record<string, unknown> = {}) => ({
  ok: false as const,
  code,
  formError: `msg for ${code}`,
  ...extra,
});

beforeEach(() => {
  Object.values(actions).forEach((fn) => fn.mockReset());
});

function setup(product = sampleProduct) {
  const user = userEvent.setup();
  render(<ProductEditor initial={product} categories={categories} brands={brands} />);
  return user;
}

describe("ProductEditor: dynamic attributes", () => {
  it("F03_US034_AttributesTab_IsGeneratedFromThePrimaryCategorySchema", async () => {
    const user = setup();
    await user.click(screen.getByRole("tab", { name: "Attributes" }));
    expect(screen.getByLabelText(/Memory \(GB\)/)).toHaveValue(16);
    expect(screen.getByLabelText("Finish")).toBeInTheDocument();
    expect(screen.queryByLabelText("Pages")).not.toBeInTheDocument();
  });

  it("F03_US034_ChangingPrimaryCategory_RegeneratesTheForm", async () => {
    const user = setup();
    await user.click(screen.getByLabelText("Books"));
    await user.selectOptions(screen.getByLabelText("Primary category"), "c2");
    await user.click(screen.getByRole("tab", { name: "Attributes" }));
    expect(screen.getByLabelText("Pages")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Memory/)).not.toBeInTheDocument();
  });

  it("F03_AC5_RequiredAttributeMissing_BlocksSaveWithFieldError", async () => {
    const user = setup({ ...sampleProduct, attributes: {} });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Memory is required")).toBeInTheDocument();
    expect(actions.update).not.toHaveBeenCalled();
  });

  it("F03_AC5_ServerAttributeError_LandsOnTheFieldAndSwitchesToTheAttributesTab", async () => {
    actions.update.mockResolvedValue(
      fail("CATALOG_INVALID_ATTRIBUTES", {
        fieldErrors: { "attributes.ram": ["Memory must be a number."] },
      }),
    );
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Memory must be a number.")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Attributes" })).toHaveAttribute("data-state", "active");
    // Attribute payload is sent as real numbers with the current version.
    expect(actions.update).toHaveBeenCalledWith(
      sampleProduct.id,
      3,
      expect.objectContaining({ attributes: { ram: 16 } }),
    );
  });
});

describe("ProductEditor: optimistic concurrency (AC-3)", () => {
  it("F03_AC3_Stale412_OpensConflictDialog_ReloadFetchesLatestAndResetsTheForm", async () => {
    actions.update.mockResolvedValue(fail("CATALOG_VERSION_MISMATCH"));
    actions.get.mockResolvedValue({
      ok: true,
      data: { ...sampleProduct, name: "Renamed by someone else", version: 9 },
    });
    const user = setup();
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "My local edit");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/changed by someone else/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: "Reload latest" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Name")).toHaveValue("Renamed by someone else"),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(actions.get).toHaveBeenCalledWith(sampleProduct.id);

    // The next save carries the reloaded version.
    actions.update.mockResolvedValue({ ok: true, data: { ...sampleProduct, version: 10 } });
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(actions.update).toHaveBeenLastCalledWith(sampleProduct.id, 9, expect.anything()),
    );
  });

  it("F03_AC3_KeepEditing_ClosesTheDialogWithoutReloading", async () => {
    actions.update.mockResolvedValue(fail("CATALOG_VERSION_MISMATCH"));
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(actions.get).not.toHaveBeenCalled();
  });

  it("F03_AC3_EachMutationUsesTheVersionReturnedByThePreviousOne", async () => {
    actions.update.mockResolvedValue({ ok: true, data: { ...sampleProduct, version: 4 } });
    actions.status.mockResolvedValue({
      ok: true,
      data: { ...sampleProduct, version: 5, status: "Published" },
    });
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Saved.");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() =>
      expect(actions.status).toHaveBeenCalledWith(sampleProduct.id, 4, "publish"),
    );
    expect(await screen.findByText("Published")).toBeInTheDocument();
  });
});

describe("ProductEditor: publish requirements (AC-1)", () => {
  it("F03_AC1_Publish422_ListsEachMissingRequirementClearly", async () => {
    actions.status.mockResolvedValue(
      fail("CATALOG_PUBLISH_REQUIREMENTS_NOT_MET", {
        formError: "This product cannot be published yet.",
        fieldErrors: {
          images: ["At least one image is required."],
          variants: ["At least one active variant is required."],
          primaryCategoryId: ["A primary category is required."],
        },
      }),
    );
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Publish" }));
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText("This product cannot be published yet.")).toBeInTheDocument();
    expect(within(alert).getByText("Images:")).toBeInTheDocument();
    expect(within(alert).getByText("Variants:")).toBeInTheDocument();
    expect(within(alert).getByText("Primary category:")).toBeInTheDocument();
  });

  it("F03_AC6_Archive_AsksForConfirmation", async () => {
    actions.status.mockResolvedValue({
      ok: true,
      data: { ...sampleProduct, status: "Archived", version: 4 },
    });
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Archive" }));
    expect(actions.status).not.toHaveBeenCalled();
    const dialog = await screen.findByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Archive" }));
    await waitFor(() =>
      expect(actions.status).toHaveBeenCalledWith(sampleProduct.id, 3, "archive"),
    );
  });
});

describe("ProductEditor: options and variants", () => {
  it("F03_US036_GenerateMatrix_ShowsOneRowPerOptionValueAndSavesAVariant", async () => {
    actions.upsert.mockImplementation(
      async (_id: string, _v: number, variant: { sku: string }) => ({
        ok: true,
        data: { ...sampleProduct, version: 4, variants: [{ ...variant, isActive: true }] },
      }),
    );
    const user = setup();
    await user.click(screen.getByRole("tab", { name: /Options/ }));
    await user.click(screen.getByRole("button", { name: "Generate matrix" }));
    const rows = screen.getAllByTestId("variant-row");
    expect(rows).toHaveLength(2); // Color: Silver, Black
    expect(within(rows[0]!).getByText("Silver")).toBeInTheDocument();

    const sku = within(rows[0]!).getByLabelText(/^SKU for/);
    expect(sku).toHaveValue("ALAPTOP-SILVER".replace("ALAPTOP", "AURORALAPTOP"));
    await user.type(within(rows[0]!).getByLabelText(/^Price for/), "99.5");
    await user.click(within(rows[0]!).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(actions.upsert).toHaveBeenCalledTimes(1));
    expect(actions.upsert).toHaveBeenCalledWith(
      sampleProduct.id,
      3,
      expect.objectContaining({
        sku: "AURORALAPTOP-SILVER",
        price: 99.5,
        options: { Color: "Silver" },
      }),
    );
  });

  it("F03_US036_InvalidRow_ShowsErrorAndDoesNotCallTheServer", async () => {
    const user = setup();
    await user.click(screen.getByRole("tab", { name: /Options/ }));
    await user.click(screen.getByRole("button", { name: "Generate matrix" }));
    const rows = screen.getAllByTestId("variant-row");
    await user.click(within(rows[0]!).getByRole("button", { name: "Save" }));
    expect(await within(rows[0]!).findByRole("alert")).toHaveTextContent(/price/i);
    expect(actions.upsert).not.toHaveBeenCalled();
  });

  it("F03_AC2_DuplicateSku409_IsShownOnTheRow", async () => {
    actions.upsert.mockResolvedValue(
      fail("CATALOG_SKU_TAKEN", { formError: "That SKU is already used." }),
    );
    const user = setup();
    await user.click(screen.getByRole("tab", { name: /Options/ }));
    await user.click(screen.getByRole("button", { name: "Generate matrix" }));
    const rows = screen.getAllByTestId("variant-row");
    await user.type(within(rows[0]!).getByLabelText(/^Price for/), "10");
    await user.click(within(rows[0]!).getByRole("button", { name: "Save" }));
    expect(await within(rows[0]!).findByRole("alert")).toHaveTextContent("already used");
  });

  it("F03_US036_SaveOptions_SendsParsedUniqueValues", async () => {
    actions.options.mockResolvedValue({ ok: true, data: { ...sampleProduct, version: 4 } });
    const user = setup();
    await user.click(screen.getByRole("tab", { name: /Options/ }));
    const values = screen.getByLabelText("Values");
    await user.clear(values);
    await user.type(values, "Silver, Black, Silver");
    // duplicates are collapsed before validation
    await user.click(screen.getByRole("button", { name: "Save options" }));
    await waitFor(() => expect(actions.options).toHaveBeenCalled());
    expect(actions.options).toHaveBeenCalledWith(sampleProduct.id, 3, [
      { name: "Color", values: ["Silver", "Black"] },
    ]);
  });
});

describe("ProductEditor: images", () => {
  it("F03_US036_Images_CanBeReorderedWithButtonsAndSaved", async () => {
    actions.images.mockResolvedValue({ ok: true, data: { ...sampleProduct, version: 4 } });
    const user = setup({
      ...sampleProduct,
      images: [
        { url: "https://x.test/a.jpg", alt: "A", sort: 0 },
        { url: "https://x.test/b.jpg", alt: "B", sort: 1 },
      ],
    });
    await user.click(screen.getByRole("tab", { name: "Images" }));
    await user.click(screen.getByRole("button", { name: "Move image 2 up" }));
    await user.click(screen.getByRole("button", { name: "Save images" }));
    await waitFor(() => expect(actions.images).toHaveBeenCalled());
    expect(actions.images).toHaveBeenCalledWith(sampleProduct.id, 3, [
      { url: "https://x.test/b.jpg", alt: "B" },
      { url: "https://x.test/a.jpg", alt: "A" },
    ]);
  });

  it("F03_Images_InvalidUrl_IsRejectedBeforeTheServer", async () => {
    const user = setup({ ...sampleProduct, images: [{ url: "not a url", alt: "" }] });
    await user.click(screen.getByRole("tab", { name: "Images" }));
    await user.click(screen.getByRole("button", { name: "Save images" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/valid http/i);
    expect(actions.images).not.toHaveBeenCalled();
  });
});

describe("ProductEditor: create mode", () => {
  it("F03_US036_NewProduct_ShowsOnlyDetailsTabsUntilTheDraftExists", () => {
    render(<ProductEditor initial={null} categories={categories} brands={brands} />);
    expect(screen.getByRole("tab", { name: /Options/ })).toBeDisabled();
    expect(screen.getByRole("tab", { name: "Images" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Create draft" })).toBeInTheDocument();
    expect(screen.queryByText("Publish")).not.toBeInTheDocument();
  });

  it("F03_US036_Create_ValidatesNameBeforeCallingTheServer", async () => {
    const user = userEvent.setup();
    render(<ProductEditor initial={null} categories={categories} brands={brands} />);
    await user.click(screen.getByRole("button", { name: "Create draft" }));
    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(actions.create).not.toHaveBeenCalled();
  });

  it("F03_AC_SlugTaken_409_IsShownOnTheForm", async () => {
    actions.create.mockResolvedValue(
      fail("CATALOG_SLUG_TAKEN", {
        formError: "That slug is already in use.",
        fieldErrors: { slug: ["taken"] },
      }),
    );
    const user = userEvent.setup();
    render(<ProductEditor initial={null} categories={categories} brands={brands} />);
    await user.type(screen.getByLabelText("Name"), "Thing");
    await user.click(screen.getByRole("button", { name: "Create draft" }));
    expect(await screen.findByText("taken")).toBeInTheDocument();
    expect(screen.getByText("That slug is already in use.")).toBeInTheDocument();
  });
});

describe("ProductEditor: read-only mode (catalog:read without catalog:write)", () => {
  function setupReadOnly() {
    const user = userEvent.setup();
    render(
      <ProductEditor initial={sampleProduct} categories={categories} brands={brands} readOnly />,
    );
    return user;
  }

  it("F03_AC8_ReadOnly_HidesSaveAndStatusButtons_AndDisablesFields", () => {
    setupReadOnly();
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive" })).not.toBeInTheDocument();
    expect(screen.getByText("Read-only")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toBeDisabled();
  });

  it("F03_AC8_ReadOnly_StillLetsTheUserBrowseTabs", async () => {
    const user = setupReadOnly();
    await user.click(screen.getByRole("tab", { name: "Attributes" }));
    expect(screen.getByLabelText(/Memory \(GB\)/)).toBeDisabled();
    expect(screen.queryByRole("button", { name: /save/i })).not.toBeInTheDocument();
  });
});
