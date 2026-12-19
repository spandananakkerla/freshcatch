// Permissions of the admin portal (D-190). A permission is a key like "orders.cancel". A role is a set of keys. The six built-in
// roles live here, in code, and cannot be edited (copy one to change it); roles made in the portal are stored in the database.
// Pure code: used by the server for every check and by the screens to show or hide things. The server decides, the page only shows.

/** key -> [group, label, help]. The order here is the order shown on the Roles screen. */
export const PERMISSIONS: Record<string, readonly [string, string, string]> = {
  "overview.revenue": ["Dashboard", "See sales figures", "Sales today and the 7-day table on the dashboard."],
  "orders.view": ["Orders", "See orders", "The list, the details and the invoice."],
  "orders.update": ["Orders", "Move orders through the stages", "Confirmed to Delivered. Delivering uses the reserved stock."],
  "orders.cancel": ["Orders", "Cancel orders", "Returns the stock and the slot place and refunds the payment."],
  "finance.view": ["Finance", "See payments, refunds and the GST report", "Every payment and refund, cash on delivery to collect, and GST by code. Includes the CSV downloads."],
  "suppliers.manage": ["Suppliers", "Add and edit suppliers", "Name, contact, GSTIN, payment terms, and switching a supplier off."],
  "receiving.record": ["Suppliers", "Record goods received with a quality check", "Weight, temperature, accept or reject. The accepted part becomes a stock lot."],
  "purchasing.manage": ["Suppliers", "Create and close purchase orders", "Orders to suppliers, with the agreed price per kg."],
  "payables.manage": ["Finance", "Record supplier invoices and payments", "What is owed to suppliers, when it is due, and marking it paid. A record only: no money moves."],
  "costs.view": ["Finance", "See purchase costs and margins", "What stock cost to buy, the cost of waste, and the margin on sales."],
  "stock.view": ["Stock", "See daily stock", "What is in the store and what is reserved."],
  "stock.adjust": ["Stock", "Add, correct and write off stock", "Changes what customers see on the Catch Board."],
  "products.view": ["Catalogue", "See products and prices", ""],
  "products.edit": ["Catalogue", "Add and edit products, prices and photos", "Price changes show in the shop at once."],
  "categories.edit": ["Catalogue", "Edit the categories", "Photos, order and descriptions on the home page."],
  "customers.view": ["Customers", "See customers", "Names, emails and phone numbers."],
  "customers.contacts": ["Customers", "See full phone, email and address", "Without this they are partly hidden, and customers cannot be searched by email or phone."],
  "scope.all_stores": ["Customers", "See the customers and tickets of every store", "Without this, only those of the person's own stores."],
  "tickets.view": ["Support", "See support tickets", ""],
  "tickets.reply": ["Support", "Reply to tickets and change their status", "Replies show to the customer."],
  "reviews.view": ["Reviews", "See customer reviews", "Every review, including the hidden ones."],
  "reviews.moderate": ["Reviews", "Hide and show reviews", "A hidden review leaves the shop, the rating and the summary. A reason is always required."],
  "chats.view": ["Support", "Read Jinn traces", "They contain customers' chat messages."],
  "outbox.view": ["Emails", "Open the Outbox", "The emails the shop would send. One-time links stay hidden unless the next permission is held."],
  "outbox.secrets": ["Emails", "See password-reset links in the Outbox", "Lets the holder take over any customer account."],
  "activity.view": ["Audit", "See the Activity log", "Who changed what, with the values before and after."],
  "settings.edit": ["Settings", "See and change slots and settings", "Slot limits, fees, GST, and Jinn and AI limits."],
  "team.manage": ["Team", "Manage the team, roles and permissions", "Can give anyone any power."],
};
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS);

/** Powerful keys: the Roles screen warns when one is ticked, and only an owner may put "team.manage" in a role. */
export const SENSITIVE = ["team.manage", "settings.edit", "products.edit", "chats.view", "outbox.secrets", "costs.view"];

const but = (...drop: string[]) => ALL_PERMISSIONS.filter((p) => !drop.includes(p));

export interface SystemRole { key: string; name: string; description: string; permissions: readonly string[] }

export const SYSTEM_ROLES: readonly SystemRole[] = [
  { key: "owner", name: "Owner", description: "Everything, including the team, roles and settings.", permissions: ALL_PERMISSIONS },
  { key: "manager", name: "Manager", description: "Runs the stores day to day. Cannot manage the team or change settings.", permissions: but("team.manage", "settings.edit", "outbox.secrets") },
  { key: "operator", name: "Store operator", description: "Works in their own stores: orders, stock, and the customers and tickets of those stores.", permissions: ["orders.view", "orders.update", "orders.cancel", "stock.view", "stock.adjust", "receiving.record", "customers.view", "customers.contacts", "tickets.view", "tickets.reply"] },
  { key: "catalogue", name: "Catalogue", description: "Looks after products, prices, categories and stock. No customers or orders.", permissions: ["products.view", "products.edit", "categories.edit", "stock.view", "stock.adjust", "receiving.record", "suppliers.manage", "purchasing.manage", "costs.view", "reviews.view"] },
  { key: "support", name: "Support", description: "Helps customers in every store: tickets, customers, orders and Jinn traces. Cannot change prices or stock.", permissions: ["orders.view", "customers.view", "customers.contacts", "scope.all_stores", "tickets.view", "tickets.reply", "reviews.view", "reviews.moderate", "chats.view"] },
  { key: "viewer", name: "Viewer", description: "Read only: sales, orders, stock, products, customers and tickets.", permissions: ["overview.revenue", "orders.view", "stock.view", "products.view", "customers.view", "tickets.view", "reviews.view"] },
];

export const systemRole = (key: string | null | undefined): SystemRole | undefined => SYSTEM_ROLES.find((r) => r.key === key);

/** The role an admin had before roles existed: a head admin is the Owner, a store admin is the Store operator (D-188). */
export const roleKeyForOldLevel = (level: string | null | undefined): string => (level === "STORE" ? "operator" : "owner");

/**
 * The permissions an admin holds: those of their custom role, else of their built-in role, else of their old level.
 * The Owner always holds every key, so nobody can lock the portal by editing a role.
 */
export function resolvePermissions(a: { roleKey: string | null; customPermissions: readonly string[] | null; oldLevel: string | null }): string[] {
  if (a.customPermissions) return a.customPermissions.filter((p) => p in PERMISSIONS);
  const role = systemRole(a.roleKey) ?? systemRole(roleKeyForOldLevel(a.oldLevel))!;
  return role.key === "owner" ? [...ALL_PERMISSIONS] : [...role.permissions];
}

export const can = (permissions: readonly string[], key: string): boolean => permissions.includes(key);

/** The permission a portal page needs. null: every admin may open it. Also decides which menu entries are shown. */
export const PAGE_PERMISSION: Record<string, string | null> = {
  "/admin": null,
  "/admin/orders": "orders.view",
  "/admin/finance": "finance.view",
  "/admin/packing": "orders.update",
  "/admin/support": "tickets.view",
  "/admin/reviews": "reviews.view",
  "/admin/customers": "customers.view",
  "/admin/stock": "stock.view",
  "/admin/receiving": "receiving.record",
  "/admin/purchasing": "purchasing.manage",
  "/admin/reorder": "purchasing.manage",
  "/admin/price-history": "costs.view",
  "/admin/pricing": "costs.view",
  "/admin/supplier-performance": "suppliers.manage",
  "/admin/payables": "payables.manage",
  "/admin/suppliers": "suppliers.manage",
  "/admin/trace": "stock.view",
  "/admin/wastage": "stock.view",
  "/admin/products": "products.view",
  "/admin/categories": "categories.edit",
  "/admin/settings": "settings.edit",
  "/admin/chats": "chats.view",
  "/admin/team": "team.manage",
  "/admin/activity": "activity.view",
  "/admin/outbox": "outbox.view",
};

/** A role is chosen as "owner", "manager" ... or "custom:7" (a role made in the portal). */
export type RoleRef = { kind: "system"; key: string } | { kind: "custom"; id: number };
export function parseRoleRef(raw: string): RoleRef | null {
  if (systemRole(raw)) return { kind: "system", key: raw };
  const m = /^custom:(\d{1,9})$/.exec(raw);
  return m ? { kind: "custom", id: Number(m[1]) } : null;
}

/** Why a role made in the portal cannot be saved, in plain words, or null. */
export function customRoleProblem(r: { name: string; permissions: readonly string[]; takenNames: readonly string[] }): string | null {
  const name = r.name.trim();
  if (name.length < 2 || name.length > 40) return "Give the role a name of 2 to 40 characters.";
  const lower = name.toLowerCase();
  if (SYSTEM_ROLES.some((s) => s.name.toLowerCase() === lower) || r.takenNames.some((n) => n.toLowerCase() === lower)) return "A role with that name already exists.";
  if (r.permissions.length === 0) return "Tick at least one permission.";
  if (r.permissions.some((p) => !(p in PERMISSIONS))) return "One of the permissions does not exist.";
  return null;
}
