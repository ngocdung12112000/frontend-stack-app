import type { Metadata } from "next";
import { Suspense } from "react";
import { Alert, AlertDescription } from "@stackshop/ui";
import { ProductListSkeleton } from "@/components/catalog/product-list";
import { SearchResults } from "@/components/search/search-results";
import { getPopularSearches, searchProducts } from "@/lib/search";
import { parseSearchState } from "@/lib/search-state";

export const metadata: Metadata = {
  title: "Search",
  description: "Search products at StackShop.",
  robots: { index: false },
};

export default function SearchPage(props: PageProps<"/search">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Suspense fallback={<ProductListSkeleton count={8} />}>
        <SearchContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchContent({
  searchParams,
}: {
  searchParams: PageProps<"/search">["searchParams"];
}) {
  const state = parseSearchState(await searchParams);
  const result = await searchProducts(state);
  const popular = result && Number(result.total) === 0 ? await getPopularSearches() : [];

  return (
    <>
      <h1 className="mb-6 text-3xl font-bold tracking-tight">
        {state.q ? `Results for “${state.q}”` : "All products"}
      </h1>
      {result ? (
        <SearchResults state={state} result={result} popular={popular} />
      ) : (
        <Alert variant="destructive" role="alert">
          <AlertDescription>
            Search is not available right now. Please try again in a moment.
          </AlertDescription>
        </Alert>
      )}
    </>
  );
}
