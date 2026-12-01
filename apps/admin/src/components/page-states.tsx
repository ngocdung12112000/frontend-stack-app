import { AlertCircle, ShieldAlert } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@stackshop/ui";
import { refreshUrl } from "@stackshop/auth";
import { catalogMessages, FORBIDDEN } from "@/lib/catalog-messages";
import type { PageFetch } from "@/lib/admin-api";

export function ForbiddenPanel() {
  return (
    <Alert variant="warning" role="alert">
      <ShieldAlert aria-hidden="true" />
      <AlertTitle>You do not have access to this</AlertTitle>
      <AlertDescription>{catalogMessages[FORBIDDEN]}</AlertDescription>
    </Alert>
  );
}

export function LoadErrorPanel({ what = "this page" }: { what?: string }) {
  return (
    <Alert variant="destructive" role="alert">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>Could not load {what}</AlertTitle>
      <AlertDescription>
        The catalog service did not respond as expected. Reload the page to try again.
      </AlertDescription>
    </Alert>
  );
}

/**
 * Maps a non-ok page read to what the page returns: 401 -> refresh (the token died mid-request),
 * 404 -> notFound(), 403 -> a friendly permission notice, anything else -> an error panel.
 */
export function fallbackFor(
  result: Exclude<PageFetch<unknown>, { kind: "ok" }>,
  returnPath: string,
  what?: string,
): ReactNode {
  if (result.kind === "unauthorized") redirect(refreshUrl(returnPath));
  if (result.kind === "notfound") notFound();
  if (result.kind === "forbidden") return <ForbiddenPanel />;
  return <LoadErrorPanel what={what} />;
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
