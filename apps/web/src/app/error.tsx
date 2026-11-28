"use client";

import { Button } from "@stackshop/ui";

/** Last-resort boundary: never shows raw error messages or stack traces. */
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center"
    >
      <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
      <p className="text-muted-foreground">We hit an unexpected problem. Please try again.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
