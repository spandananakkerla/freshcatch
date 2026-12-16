import type { Metadata } from "next";
import PolicyView from "@/frontend/views/PolicyView";
import { ACCESSIBILITY } from "@/shared/content/policies";

export const metadata: Metadata = { title: ACCESSIBILITY.title, description: ACCESSIBILITY.description, alternates: { canonical: ACCESSIBILITY.path } };

export default function AccessibilityPage() {
  return <PolicyView doc={ACCESSIBILITY} />;
}
