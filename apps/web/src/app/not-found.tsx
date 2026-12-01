import Link from "next/link";
import { Button } from "@stackshop/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        We could not find what you were looking for. It may have been removed or the link is wrong.
      </p>
      <Button asChild>
        <Link href="/">Back to the shop</Link>
      </Button>
    </div>
  );
}
