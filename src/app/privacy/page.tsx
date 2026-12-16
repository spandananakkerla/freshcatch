import type { Metadata } from "next";
import PolicyView from "@/frontend/views/PolicyView";
import { PRIVACY } from "@/shared/content/policies";

export const metadata: Metadata = { title: PRIVACY.title, description: PRIVACY.description, alternates: { canonical: PRIVACY.path } };

export default function PrivacyPage() {
  return <PolicyView doc={PRIVACY} />;
}
