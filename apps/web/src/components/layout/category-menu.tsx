import { getCategoryTree } from "@/lib/catalog";
import { MegaMenu } from "./mega-menu";
import { MobileNav } from "./mobile-nav";

/** Desktop mega-menu. Renders nothing when the catalog is unreachable (the header still works). */
export async function CategoryMenu() {
  const result = await getCategoryTree();
  return result.ok ? <MegaMenu categories={result.data} /> : null;
}

/** Mobile drawer with the category tree appended. */
export async function MobileNavWithCategories() {
  const result = await getCategoryTree();
  return <MobileNav categories={result.ok ? result.data : []} />;
}
