import { getProducts } from "@/lib/catalog";
import { ProductCard, ProductCardSkeleton } from "./product-card";

/** Home page product grid (newest first). Never throws: the gateway may be down. */
export async function ProductList({ pageSize = 8 }: { pageSize?: number } = {}) {
  const result = await getProducts({ sort: "newest", page: 1, pageSize });

  if (!result.ok) {
    return (
      <p role="alert" className="text-muted-foreground">
        We could not load products right now. Please try again in a moment.
      </p>
    );
  }

  const items = result.data.items ?? [];
  if (items.length === 0) {
    return <p className="text-muted-foreground">No products yet. Check back soon.</p>;
  }

  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map((p) => (
        <li key={p.id}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}

export function ProductListSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      role="status"
      aria-label="Loading products"
    >
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}
