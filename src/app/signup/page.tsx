import type { Metadata } from "next";
import { SignupView } from "@/frontend/views/AuthViews";

export const metadata: Metadata = { title: "Sign up", robots: { index: false, follow: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignupView next={next} />;
}
