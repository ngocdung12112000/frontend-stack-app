import { Info } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  Alert,
  AlertDescription,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  Skeleton,
} from "@stackshop/ui";
import { isStaff, safeReturnUrl } from "@stackshop/auth";
import { getCurrentUser } from "@stackshop/auth/server";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

const NOTICES: Record<string, string> = {
  "not-authorised": "Not authorised. This area is for Admin and Support staff only.",
  unavailable:
    "We could not refresh your session because the service is unavailable. Please try again.",
};

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col px-4 py-16">
      <Card>
        <CardHeader>
          <h1 className="text-2xl leading-none font-semibold">StackShop admin</h1>
          <CardDescription>Sign in with your staff account.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
          <Suspense fallback={<Skeleton className="h-48 w-full" />}>
            <LoginContent searchParams={props.searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const returnUrl = safeReturnUrl(firstParam(params.returnUrl), "");
  const user = await getCurrentUser();

  // Already signed in as staff: nothing to do here.
  if (user && isStaff(user)) redirect(returnUrl || "/products");

  const notice =
    NOTICES[firstParam(params.notice) ?? ""] ?? (user ? NOTICES["not-authorised"] : undefined);

  return (
    <>
      {notice && (
        <Alert variant="default" role="status">
          <Info aria-hidden="true" />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}
      <LoginForm returnUrl={returnUrl || undefined} />
    </>
  );
}
