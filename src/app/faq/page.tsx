import type { Metadata } from "next";
import FaqView from "@/frontend/views/FaqView";
import { listFaqGroups } from "@/backend/services/faq";

export const metadata: Metadata = {
  title: "Questions and answers",
  description: "Answers about delivery, weights and cuts, freshness, payments, orders and your account.",
  alternates: { canonical: "/faq" },
};
export const dynamic = "force-dynamic";

export default async function FaqPage() {
  const groups = await listFaqGroups().catch(() => []);
  // Structured data so search engines can show the questions (SEO), kept with the route because it is page metadata.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((g) => g.items.map((i) => ({ "@type": "Question", name: i.question, acceptedAnswer: { "@type": "Answer", text: i.answer } }))),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\u003c") }} />
      <FaqView groups={groups} />
    </>
  );
}
