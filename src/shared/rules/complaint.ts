import { findOrderId, understand } from "./jinn";
import { withEnglishHints } from "./jinn-text";

// Complaint check (D-167). A complaint (a smell, spoilage, a missing item, a late delivery, or feeling unwell) becomes a
// support ticket only when it is tied to one of the customer's FreshCatch orders. Until then Jinn asks which order, when
// it was noticed and how it was stored. A general remark about illness is answered kindly and creates no ticket.

export type ProductKind = "CHICKEN" | "MUTTON" | "FISH" | "PRAWNS";

/** The product the customer talks about, if any (Hindi and Hinglish words are mapped first). */
export function complaintProduct(message: string): ProductKind | null {
  const m = withEnglishHints(message);
  if (/\bprawns?\b|\bshrimps?\b/i.test(m)) return "PRAWNS";
  if (/\bfish\b/i.test(m)) return "FISH";
  if (/\bmutton\b|\bgoat\b|\blamb\b/i.test(m)) return "MUTTON";
  if (/\bchicken\b/i.test(m)) return "CHICKEN";
  return null;
}

const LINKED = /\b(free\s?catch|my orders?|the orders?|ordered|order(ed)? (from|on)|delivered|delivery|bought|purchased|received|from (you|your store|freshcatch)|your (fish|chicken|mutton|prawns?|meat|pack\w*)|(?:after|from) (eating|having|cooking) (the|your|my) (fish|chicken|mutton|prawns?))\b|आपका (चिकन|मछली|मटन)/i;
const STORAGE = /\b(fridge|refrigerat\w*|freezer|frozen|room temp\w*|counter|stored|storage|kept|cold|ice|chilled)\b|फ्रिज/i;
const UNSURE = /\b(not sure|do ?n'?t know|no idea|just raise|raise (a |the |it as a )?ticket|pata nahi|pata nahin|nahi pata|nahin pata)\b|पता नहीं/i;
const AFFIRM = /^\s*(yes|yeah|yep|yup|correct|right|same|this one|that one|haan|han|haa|ha|ji|ji haan|हाँ|हां|जी)\b/i;
const NEGATE = /^\s*(no|nope|nahi|nahin|नहीं)\b/i;

/** The question Jinn asks, in each language: the three spellings are how a follow-up is recognised in the chat history. */
export const COMPLAINT_ASK = /which order is this about|yeh kaun se order ke baare mein hai|यह किस ऑर्डर के बारे में है/i;

/** The two questions Jinn asks when someone asks "where is my order?" without a number (D-171), in each language. */
export const ORDER_ASK = /is this the order you are asking about|which order number do you mean|kya aap isi order ke baare mein puch rahe hain|aap kaun sa order number puch rahe hain|\u0915\u094d\u092f\u093e \u0906\u092a \u0907\u0938\u0940 \u0911\u0930\u094d\u0921\u0930 \u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902 \u092a\u0942\u091b \u0930\u0939\u0947 \u0939\u0948\u0902|\u0906\u092a \u0915\u094c\u0928 \u0938\u093e \u0911\u0930\u094d\u0921\u0930 \u0928\u0902\u092c\u0930 \u092a\u0942\u091b \u0930\u0939\u0947 \u0939\u0948\u0902/i;

export type ComplaintCheck =
  | { action: "none" }
  | { action: "generic-illness" } // a remark about feeling unwell with no link to FreshCatch: kind reply, no ticket
  | { action: "ask"; illness: boolean; product: ProductKind | null } // which order, when, how it was stored
  | { action: "ticket"; illness: boolean; orderId: number }; // specific enough: the order is named

/** What to do with a message that is not a follow-up. */
export function checkComplaint(message: string): ComplaintCheck {
  const u = understand(message);
  if (u.intent !== "complaint") return { action: "none" };
  const illness = u.priority === "HIGH";
  const orderId = findOrderId(withEnglishHints(message)) ?? findOrderId(message);
  if (illness && !orderId && !LINKED.test(withEnglishHints(message)) && !LINKED.test(message)) return { action: "generic-illness" };
  // An illness complaint also needs to say how the food was stored; other complaints need only the order.
  if (orderId && (!illness || STORAGE.test(message))) return { action: "ticket", illness, orderId };
  return { action: "ask", illness, product: complaintProduct(message) };
}

export type FollowUp =
  | { kind: "not-a-follow-up" }
  | { kind: "order"; orderId: number }
  | { kind: "unsure" } // the customer cannot say which order, or asks to just raise it
  | { kind: "no" } // "no, not that one": ask for the number
  | { kind: "ambiguous" }; // yes, but several orders were listed

/** Is this message the answer to Jinn's "which order is this about?" Only short, on-topic replies count. */
export function readFollowUp(message: string, lastAssistantText: string | undefined, asked: RegExp = COMPLAINT_ASK): FollowUp {
  if (!lastAssistantText || !asked.test(lastAssistantText)) return { kind: "not-a-follow-up" };
  if (message.trim().split(/\s+/).length > 40) return { kind: "not-a-follow-up" };
  const typed = findOrderId(withEnglishHints(message)) ?? findOrderId(message) ?? /^\D{0,12}?(\d{1,7})\b(?!\s*(?:kg|g|hours?|hrs?|minutes?|mins?|days?|din|ghante))/i.exec(message)?.[1];
  if (typed) return { kind: "order", orderId: Number(typed) };
  if (UNSURE.test(message)) return { kind: "unsure" };
  if (AFFIRM.test(message)) {
    const ids = [...new Set([...lastAssistantText.matchAll(/#(\d{1,7})/g)].map((x) => Number(x[1])))];
    return ids.length === 1 ? { kind: "order", orderId: ids[0] } : { kind: "ambiguous" };
  }
  if (NEGATE.test(message)) return { kind: "no" };
  return { kind: "not-a-follow-up" };
}
