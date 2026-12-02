"use client";

import { Info } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@stackshop/ui";

/** Shown on / after account deletion (F02 US-02.4): `/?notice=account-deleted`. */
export function AccountDeletedNotice() {
  const params = useSearchParams();
  if (params.get("notice") !== "account-deleted") return null;
  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 sm:px-6">
      <Alert role="status">
        <Info aria-hidden="true" />
        <AlertDescription>
          Your account has been deleted and you have been signed out. We are sorry to see you go.
        </AlertDescription>
      </Alert>
    </div>
  );
}
