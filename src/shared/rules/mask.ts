// Hides most of a customer's contact details from admin roles without the "customers.contacts" permission (D-193).
// The masking is done on the server before the data is sent, so the full value never reaches the page.

export const maskEmail = (e: string | null | undefined): string => {
  const [name = "", domain = ""] = String(e ?? "").split("@");
  return name ? `${name[0]}${"•".repeat(Math.max(2, Math.min(name.length - 1, 6)))}@${domain}` : "";
};

/** Keeps the last four digits. */
export const maskPhone = (p: string | null | undefined): string => {
  const d = String(p ?? "");
  return d.length > 4 ? `${"•".repeat(d.length - 4)}${d.slice(-4)}` : d ? "••••" : "";
};

/** The street address is hidden completely (city and pincode are shown where they appear separately). */
export const maskAddress = (a: string | null | undefined): string => (a ? "••••••••" : "");
