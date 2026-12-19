import type { Metadata } from "next";
import { ResetView } from "@/frontend/views/PasswordViews";
import { resetTokenValid } from "@/backend/services/password-reset";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = (await searchParams).token ?? "";
  return <ResetView token={token} valid={await resetTokenValid(token)} />;
}
