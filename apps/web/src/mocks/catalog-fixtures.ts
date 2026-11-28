import type { CatalogComponents } from "@ngocdung12112000/api-client";

type S = CatalogComponents["schemas"];

export const categoryTree: S["CategoryNodeDto"][] = [
  {
    id: "0197a2b0-0000-7000-8000-0000000000c1",
    name: "Electronics",
    slug: "electronics",
    level: 1,
    children: [
      {
        id: "0197a2b0-0000-7000-8000-0000000000c2",
        name: "Laptops",
        slug: "laptops",
        level: 2,
        children: [],
      },
    ],
  },
  {
    id: "0197a2b0-0000-7000-8000-0000000000c3",
    name: "Books",
    slug: "books",
    level: 1,
    children: [],
  },
];

export const laptopsCategory: S["CategoryDto"] = {
  id: "0197a2b0-0000-7000-8000-0000000000c2",
  name: "Laptops",
  slug: "laptops",
  parentId: "0197a2b0-0000-7000-8000-0000000000c1",
  path: ["electronics", "laptops"],
  level: 2,
  attributeSchema: [
    { key: "ram", label: "Memory", type: "number", unit: "GB", filterable: true, required: true },
    { key: "touch", label: "Touch screen", type: "bool", filterable: false, required: false },
  ],
};

export const laptopDetail: S["ProductDetailDto"] = {
  id: "0197a2b0-0000-7000-8000-0000000000p1",
  slug: "aurora-laptop",
  name: "Aurora Laptop",
  brand: { id: "0197a2b0-0000-7000-8000-0000000000b1", name: "Northwind", slug: "northwind" },
  categoryPath: ["electronics", "laptops"],
  description: "<p>A fast <strong>13-inch</strong> laptop.</p>",
  attributes: { ram: 16, touch: true },
  options: [
    { name: "Color", values: ["Silver", "Black"] },
    { name: "Storage", values: ["256GB", "512GB"] },
  ],
  variants: [
    {
      sku: "AUR-SIL-256",
      options: { Color: "Silver", Storage: "256GB" },
      price: 999,
      compareAtPrice: 1199,
      weightG: 1200,
      isActive: true,
    },
    {
      sku: "AUR-SIL-512",
      options: { Color: "Silver", Storage: "512GB" },
      price: 1199,
      weightG: 1200,
      isActive: true,
    },
    {
      sku: "AUR-BLK-256",
      options: { Color: "Black", Storage: "256GB" },
      price: 1019,
      weightG: 1200,
      isActive: true,
    },
  ],
  images: [
    { url: "https://picsum.photos/seed/aurora1/800/800", alt: "Aurora front", sort: 0 },
    { url: "https://picsum.photos/seed/aurora2/800/800", alt: "Aurora side", sort: 1 },
  ],
  tags: [],
  seo: { title: "Aurora Laptop 13", description: "Fast and light." },
  rating: { average: 4.5, count: 12 },
  currency: "USD",
};

export function toCard(p: S["ProductDetailDto"]): S["ProductDto"] {
  const active = (p.variants ?? []).filter((v) => v.isActive);
  const cheapest = [...active].sort((a, b) => (a.price ?? 0) - (b.price ?? 0))[0];
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: cheapest?.price ?? 0,
    compareAtPrice: cheapest?.compareAtPrice ?? null,
    currency: p.currency,
    brandName: p.brand?.name,
    imageUrl: p.images?.[0]?.url,
    ratingAverage: p.rating?.average ?? 0,
    ratingCount: p.rating?.count ?? 0,
  };
}
