import type { Metadata } from "next";
import { LoginView } from "@/frontend/views/AuthViews";

export const metadata: Metadata = { title: "Log in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginView next={next} />;
}
