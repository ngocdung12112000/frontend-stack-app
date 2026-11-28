import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { laptopDetail, laptopsCategory } from "@/mocks/catalog-fixtures";
import { buildProductJsonLd, serializeJsonLd } from "@/lib/product-jsonld";
import { ProductGallery } from "./product-gallery";
import { ProductPurchase } from "./product-purchase";
import { ProductTabs, buildSpecRows } from "./product-tabs";
import { listingHref } from "./listing-controls";

const purchaseProps = {
  options: (laptopDetail.options ?? []).map((o) => ({ name: o.name, values: o.values })),
  variants: (laptopDetail.variants ?? []).map((v) => ({ ...v })),
  currency: "USD",
};

describe("PDP variant resolution (US-03.3)", () => {
  it("F03_US033_DefaultsToFirstActiveVariant_ShowsSalePrice", () => {
    render(<ProductPurchase {...purchaseProps} />);
    expect(screen.getByTestId("selected-sku")).toHaveTextContent("AUR-SIL-256");
    expect(screen.getByText("$999.00")).toBeInTheDocument();
    // compareAtPrice renders as a strikethrough
    expect(screen.getByText("$1,199.00").tagName).toBe("S");
  });

  it("F03_US033_SelectingOptionValue_ResolvesMatchingSkuAndPrice", async () => {
    const user = userEvent.setup();
    render(<ProductPurchase {...purchaseProps} />);
    await user.click(screen.getByRole("button", { name: "512GB" }));
    expect(screen.getByTestId("selected-sku")).toHaveTextContent("AUR-SIL-512");
    expect(screen.getByText("$1,199.00")).toBeInTheDocument();
  });

  it("F03_US033_ValueWithoutAnActiveVariant_IsDisabled", async () => {
    const user = userEvent.setup();
    render(<ProductPurchase {...purchaseProps} />);
    // Black exists only with 256GB; choose Black, then 512GB must be unavailable.
    await user.click(screen.getByRole("button", { name: "Black" }));
    expect(screen.getByRole("button", { name: "512GB" })).toBeDisabled();
    expect(screen.getByTestId("selected-sku")).toHaveTextContent("AUR-BLK-256");
  });

  it("F03_US033_InactiveVariants_AreNeverSelectable", () => {
    const variants = purchaseProps.variants.map((v) =>
      v.sku === "AUR-SIL-256" ? { ...v, isActive: false } : v,
    );
    render(<ProductPurchase {...purchaseProps} variants={variants} />);
    expect(screen.getByTestId("selected-sku")).not.toHaveTextContent("AUR-SIL-256");
  });

  it("F03_PDP_NoVariants_ShowsUnavailableState", () => {
    render(<ProductPurchase options={[]} variants={[]} currency="USD" />);
    expect(screen.getByRole("status")).toHaveTextContent(/not available/i);
  });
});

describe("PDP gallery, tabs and SEO", () => {
  it("F03_US032_Gallery_ThumbnailsSwitchMainImage", async () => {
    const user = userEvent.setup();
    render(
      <ProductGallery
        name="Aurora"
        images={[
          { url: "https://picsum.photos/a", alt: "First" },
          { url: "https://picsum.photos/b", alt: "Second" },
        ]}
      />,
    );
    expect(screen.getByAltText("First")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show image 2 of 2" }));
    expect(screen.getByAltText("Second")).toBeInTheDocument();
  });

  it("F03_US032_Specifications_UseSchemaLabelsAndUnits", async () => {
    const rows = buildSpecRows(laptopDetail.attributes, laptopsCategory.attributeSchema);
    expect(rows).toEqual([
      { key: "ram", label: "Memory", value: "16 GB" },
      { key: "touch", label: "Touch screen", value: "Yes" },
    ]);
    const user = userEvent.setup();
    render(<ProductTabs description={laptopDetail.description} specs={rows} />);
    expect(screen.getByText("13-inch")).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "Specifications" }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText("Memory")).toBeInTheDocument();
    expect(within(panel).getByText("16 GB")).toBeInTheDocument();
  });

  it("F03_PDP_JsonLd_IsSchemaOrgProductWithAggregateOffer", () => {
    const ld = buildProductJsonLd(laptopDetail, "https://shop.example");
    expect(ld).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Product",
      name: "Aurora Laptop",
      brand: { "@type": "Brand", name: "Northwind" },
      url: "https://shop.example/p/aurora-laptop",
      offers: {
        "@type": "AggregateOffer",
        lowPrice: "999.00",
        highPrice: "1199.00",
        priceCurrency: "USD",
      },
      aggregateRating: { ratingValue: 4.5, reviewCount: 12 },
    });
    expect(ld.image).toHaveLength(2);
  });

  it("F03_PDP_JsonLd_SingleVariantUsesOfferAndEscapesScriptBreakout", () => {
    const one = { ...laptopDetail, name: "</script><b>", variants: [laptopDetail.variants![0]!] };
    const ld = buildProductJsonLd(one, "https://shop.example");
    expect(ld.offers).toMatchObject({ "@type": "Offer", price: "999.00" });
    expect(serializeJsonLd(ld)).not.toContain("</script>");
  });
});

describe("listing URLs", () => {
  it("F03_Listing_StateLivesInUrl_DefaultsOmitted", () => {
    expect(listingHref("/c/laptops", {})).toBe("/c/laptops");
    expect(listingHref("/c/laptops", { sort: "newest", page: 1 })).toBe("/c/laptops");
    expect(listingHref("/c/laptops", { sort: "price_asc", page: 3 })).toBe(
      "/c/laptops?sort=price_asc&page=3",
    );
  });
});
