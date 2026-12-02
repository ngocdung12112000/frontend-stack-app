import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Card, CardContent } from "@stackshop/ui";
import { ProfileCard, type ProfileView } from "@/components/account/profile-card";
import { LogoutForm } from "@/components/auth/logout-form";
import { refreshUrl } from "@stackshop/auth";
import { createAuthedApi } from "@stackshop/auth/server";

export const metadata: Metadata = { title: "Profile" };

export default function AccountPage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <Profile />
    </Suspense>
  );
}

function ProfileSkeleton() {
  return <div className="h-64 animate-pulse rounded-xl border bg-muted/40" aria-busy="true" />;
}

async function Profile() {
  // Request-time data first: the API client generates random ids, which Next only allows after it.
  await connection();
  let result;
  try {
    result = await createAuthedApi().GET("/api/v1/users/me");
  } catch {
    return <ProfileError />;
  }
  // The proxy normally refreshes first; a 401 here means the token died mid-request.
  if (result.response.status === 401) redirect(refreshUrl("/account"));
  if (!result.data) return <ProfileError />;
  const me = result.data;

  const profile: ProfileView = {
    fullName: me.fullName ?? "",
    email: me.email ?? "",
    phone: me.phone ?? "",
    roles: (me.roles ?? []).join(", "),
    emailConfirmed: !!me.emailConfirmed,
    memberSince: me.createdAt
      ? new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(new Date(me.createdAt))
      : "",
  };

  return (
    <div className="grid gap-6">
      <ProfileCard profile={profile} />
      <LogoutForm className="w-fit" />
    </div>
  );
}

function ProfileError() {
  return (
    <Card>
      <CardContent role="alert">
        We could not load your profile right now. Please refresh the page to try again.
      </CardContent>
    </Card>
  );
}
