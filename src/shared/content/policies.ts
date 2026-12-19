// The text of the Privacy and Accessibility pages (D-115). One source: the pages render it and Jinn searches it, so the
// two can never disagree. "{support}" becomes a link to the support tickets page on the pages.

export interface PolicySection { heading: string; paragraphs?: string[]; bullets?: string[] }
export interface PolicyDoc { id: "POL-1" | "POL-2" | "POL-3"; path: string; title: string; description: string; updated: string; intro: string; sections: PolicySection[] }

export const PRIVACY: PolicyDoc = {
  id: "POL-1",
  path: "/privacy",
  title: "Privacy",
  description: "What FreshCatch collects, why, and who else sees it.",
  updated: "Last updated 16 December 2026.",
  intro: "What we collect, why, and who else sees it.",
  sections: [
    { heading: "What we collect", bullets: [
      "Your account: name, email and a password. The password is stored only in scrambled (hashed) form, so we cannot read it.",
      "Delivery: the addresses you enter or save, and the phone number you give for delivery.",
      "Orders: what you ordered, the slot, and the payment method. For cards we keep only the last four digits. We never store your full card number or CVV.",
      "Reviews and support: ratings and reviews you write (shown with your first name and last initial) and the support tickets you open. Your messages to the chat assistant and its replies are kept for 90 days so our team can check that it answers well and follow up on problems, and are then deleted. Anything that looks like a card number is removed before a message is saved, so please never type card details into the chat. The tickets you open stay on your account.",
    ] },
    { heading: "Cookies", paragraphs: ["We use only the cookies the site needs to work. When you log in, three small cookies keep you logged in and protect the login from forgery. Another remembers the delivery location you chose, for up to a year. Staff accounts also remember which store they are working in. We do not use advertising, analytics or tracking cookies, so there is no cookie choice to make."] },
    { heading: "Your location", paragraphs: ["Use my location asks your browser for permission first. The coordinates are sent once to OpenStreetMap to find your city and pincode. If you use it while adding an address, the coordinates are saved with that address so we can check it is in our delivery area. Typing a city or pincode in the location box also sends that text to OpenStreetMap."] },
    { heading: "Who else sees your information", bullets: [
      "Hosting and database: our website runs on Vercel and our data is stored with Neon, both of which process it for us.",
      "OpenStreetMap: place searches, as described above.",
      "AI services: when AI features are switched on, the text of customer reviews (without names or emails) may be sent to an AI provider to write the Customers say summary and similar features. Summaries written this way are labelled.",
    ], paragraphs: ["We do not sell your information."] },
    { heading: "Your choices", paragraphs: ["You can edit your reviews yourself. To correct or delete your account or other information, open a {support} and we will help."] },
  ],
};

export const ACCESSIBILITY: PolicyDoc = {
  id: "POL-2",
  path: "/accessibility",
  title: "Accessibility",
  description: "How FreshCatch works for everyone, and what we are still improving.",
  updated: "Last updated 16 December 2026.",
  intro: "We want everyone to be able to order from FreshCatch.",
  sections: [
    { heading: "What we do", bullets: [
      "Keyboard: every page, form and button can be used without a mouse, and there is a Skip to main content link.",
      "Colour contrast: text and buttons in every colour theme are checked against a contrast ratio of at least 7 to 1 (WCAG AAA) before release.",
      "Forms: every field has a visible label, and problems are shown in words next to the field and read out by screen readers.",
      "Motion: if your device is set to reduce motion, animations are switched off or slowed.",
      "Zoom and small screens: pages are built to reflow when you enlarge text or use a phone.",
    ] },
    { heading: "What we are still improving", paragraphs: ["We have run automated checks and tested with a keyboard, but we have not yet tested with every screen reader. Product pictures have a text description, and some parts of the admin area are less polished than the shop."] },
    { heading: "Tell us about a problem", paragraphs: ["If something is hard to use, open a {support} and describe the page and what went wrong. We will look at it."] },
  ],
};

/** The whole text of a document as plain sentences, for search. */
// The About page (D-175). It is not searched by Jinn: it only says what FreshCatch is, how it works and that it is a demo.
export const ABOUT: PolicyDoc = {
  id: "POL-3",
  path: "/about",
  title: "About FreshCatch",
  description: "What FreshCatch is, how it keeps food fresh, where it delivers and how help works.",
  updated: "Last updated 18 December 2026.",
  intro: "Fresh fish, prawns, chicken and mutton, cut to order and delivered the same day.",
  sections: [
    { heading: "What FreshCatch is", paragraphs: ["FreshCatch lets you choose exactly what you want: the cut (whole, curry cut or boneless) and the weight (250 g, 500 g or 1 kg), priced per kilo. You pick a same-day delivery slot and pay online."] },
    { heading: "How we keep it fresh", bullets: [
      "Cut after you order: your pack is prepared after you place the order, not before.",
      "Kept chilled at 0 to 4 degrees Celsius until it leaves the store.",
      "Weighed and shown on your order, so you can see what you got.",
      "Today's Catch Board shows what landed this morning and how much is left, so what you see is what you can buy.",
    ] },
    { heading: "Where we deliver", paragraphs: ["Orders are packed at the FreshCatch stores in Hyderabad, Bengaluru and Pune. Choose your location at the top of any page and the stock, slots and prices you see are for your store. Each delivery slot takes a limited number of orders, so a full slot cannot be chosen."] },
    { heading: "How help works", paragraphs: ["Jinn, our assistant, answers from the store's own information (the catalogue, today's stock, delivery slots, the FAQ and your own orders) and shows where each answer came from. If Jinn cannot answer, or you describe a problem with an order, it opens a {support} for our team. You can follow the conversation on your support page."] },
    { heading: "This is a demo", paragraphs: ["FreshCatch is a demonstration project. The stores, products, orders, payments and delivery times you see are fictional samples, and no real food is sold or delivered. Read how your information is handled on the Privacy page, and how the site supports every visitor on the Accessibility page."] },
  ],
};

export const policyText = (d: PolicyDoc, s: PolicySection): string => [s.heading, ...(s.paragraphs ?? []), ...(s.bullets ?? [])].join(" ").replace(/\{support\}/g, "support ticket");
