import Link from "next/link";
import { PAGE_MAX, PAGE_STEP } from "@/shared/rules/paging";

/** "Showing 10 of 43" with links to show more or everything. `href` builds the link for a given limit (keeping any filters). */
export default function ShowMore({ shown, total, href, noun, step = PAGE_STEP }: { shown: number; total: number; href: (limit: number) => string; noun: string; step?: number }) {
  if (total === 0) return null;
  const more = total > shown;
  return (
    <nav aria-label={`More ${noun}`} className="showmore" style={{ marginTop: 16, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
      <span className="muted">Showing {Math.min(shown, total)} of {total} {noun}</span>
      {more && <Link href={href(shown + step)} className="btn out sm2" scroll={false}>Show {Math.min(step, total - shown)} more</Link>}
      {more && total - shown > step && <Link href={href(Math.min(total, PAGE_MAX))} className="lk" scroll={false}>Show all</Link>}
    </nav>
  );
}
