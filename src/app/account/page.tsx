import type { Metadata } from "next";
import AccountView from "@/frontend/views/AccountView";
import { requireUser } from "@/backend/auth/session";
import { listAddressesForUser } from "@/backend/services/orders";
import { getAccountProfile } from "@/backend/services/support";

export const metadata: Metadata = { title: "Your account", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const user = await requireUser("/account");
  const [profile, addresses] = await Promise.all([getAccountProfile(user.id), listAddressesForUser(user.id)]);
  return <AccountView profile={profile} addresses={addresses} />;
}
