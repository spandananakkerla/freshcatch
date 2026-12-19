import type { Metadata } from "next";
import { ForgotView } from "@/frontend/views/PasswordViews";

export const metadata: Metadata = { title: "Forgot your password", robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return <ForgotView />;
}
