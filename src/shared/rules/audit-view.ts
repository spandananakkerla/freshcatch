// Turns the raw audit rows (what an admin changed: an action, and the values before and after) into plain sentences for the
// admin Activity log (D-187). Pure code, no database. Nothing here changes what is recorded.
import { formatRupees, formatWeight } from "../format";

export interface AuditChange { field: string; from: string | null; to: string | null }

export const AUDIT_LABELS: Record<string, string> = {
  STOCK_RECEIVE: "Stock received",
  STOCK_WASTE: "Spoiled stock removed",
  STOCK_CORRECT: "Stock count corrected",
  PRODUCT_CREATE: "Product added",
  PRODUCT_UPDATE: "Product changed",
  CATEGORY_UPDATE: "Category changed",
  SETTINGS_UPDATE: "Store or chat settings changed",
  ORDER_STATUS: "Order status changed",
  ORDER_CANCEL_CUSTOMER: "Order cancelled by the customer",
  TICKET_STATUS: "Support ticket status changed",
  TICKET_REPLY: "Support ticket reply",
  ADMIN_LEVEL: "Admin role or stores changed",
  ORDER_PACKED: "Order weighed and packed",
  CATEGORY_CREATE: "Category added",
  CATEGORY_DELETE: "Category deleted",
  GOODS_RECEIVED: "Goods received",
  PO_CREATE: "Purchase order created",
  PO_CLOSE: "Purchase order closed",
  PO_CANCEL: "Purchase order cancelled",
  INVOICE_ADD: "Supplier invoice recorded",
  INVOICE_PAID: "Supplier invoice marked paid",
  SUPPLIER_SAVE: "Supplier saved",
  REVIEW_HIDE: "Review hidden",
  REVIEW_SHOW: "Review shown again",
  ROLE_CREATE: "Role created",
  ROLE_UPDATE: "Role changed",
  ROLE_DELETE: "Role deleted",
};

export const auditLabel = (action: string): string => AUDIT_LABELS[action] ?? action.toLowerCase().replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const IGNORED = new Set(["id", "updatedAt", "createdAt", "imageId", "productId", "storeId"]);

/** "pricePerKgPaise" -> "Price per kg", "onHandG" -> "On hand", "replyLength" -> "Reply length". */
export function fieldLabel(key: string): string {
  const base = key.replace(/(Paise|G|Usd)$/, "").replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/** A value in words: rupees for paise, kg for grams, Yes or No for true or false, nothing for empty. */
export function formatAuditValue(key: string, v: unknown): string | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "number") {
    if (/Paise$/.test(key)) return formatRupees(v);
    if (/(G|grams)$/.test(key)) return formatWeight(v);
    if (/Usd$/.test(key)) return `$${v}`;
    return String(v);
  }
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

type Flat = Map<string, unknown>;

/** Nested values become one line each: "cuts > BONELESS > yieldPercent". A list of objects is keyed by its `cut` or `name`. */
function flatten(value: unknown, path: string[], out: Flat): void {
  if (value === null || typeof value !== "object") { out.set(path.join(" > "), value); return; }
  if (Array.isArray(value)) {
    if (value.every((x) => x === null || typeof x !== "object")) { out.set(path.join(" > "), value.join(", ")); return; }
    value.forEach((item, i) => {
      const o = item as Record<string, unknown>;
      flatten(item, [...path, String(o?.cut ?? o?.name ?? o?.key ?? i + 1)], out);
    });
    return;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (IGNORED.has(k)) continue;
    flatten(v, [...path, k], out);
  }
}

const leaf = (path: string) => path.split(" > ").pop() ?? path;
const nice = (path: string) => path.split(" > ").map((p, i, a) => (i === a.length - 1 ? fieldLabel(p) : p)).join(" › ");

/**
 * What changed between two recorded values. Only fields present in the "after" record are shown (the "before" record often
 * holds extra database fields). A field that did not change is left out, unless there is no "before" (a new record), in which
 * case every value is listed as set.
 */
export function auditChanges(before: unknown, after: unknown): AuditChange[] {
  const b: Flat = new Map(), a: Flat = new Map();
  if (before !== null && before !== undefined) flatten(before, [], b);
  if (after !== null && after !== undefined) flatten(after, [], a);
  const changes: AuditChange[] = [];
  for (const [path, to] of a) {
    if (path === "") continue;
    const key = leaf(path);
    const f = formatAuditValue(key, b.has(path) ? b.get(path) : undefined);
    const t = formatAuditValue(key, to);
    if (before !== null && before !== undefined && b.has(path) && f === t) continue; // unchanged
    changes.push({ field: nice(path), from: f, to: t });
  }
  return changes;
}

/** A link to the thing that was changed, when there is a page for it. */
export function auditLink(entity: string, entityId: string | null): string | null {
  if (!entityId) return null;
  if (entity === "Order") return `/admin/orders/${entityId}`;
  if (entity === "SupportTicket") return `/admin/support/${entityId}`;
  if (entity === "Product") return `/admin/products/${entityId}`;
  return null;
}

export function entityLabel(entity: string, entityId: string | null): string {
  const id = entityId ? ` ${entityId}` : "";
  switch (entity) {
    case "Order": return `Order #${entityId ?? ""}`.trim();
    case "SupportTicket": return `Ticket TKT-${entityId ?? ""}`.trim();
    case "Product": return `Product${id}`;
    case "Batch": return `Stock batch${id}`;
    case "CategorySetting": return `Category${entityId ? ` ${entityId.toLowerCase()}` : ""}`;
    case "DarkStore": return `Store${id}`;
    default: return `${entity}${id}`;
  }
}
