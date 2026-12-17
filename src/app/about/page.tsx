import type { Metadata } from "next";
import PolicyView from "@/frontend/views/PolicyView";
import { ABOUT } from "@/shared/content/policies";

export const metadata: Metadata = { title: ABOUT.title, description: ABOUT.description, alternates: { canonical: ABOUT.path } };

export default function AboutPage() {
  return <PolicyView doc={ABOUT} />;
}
