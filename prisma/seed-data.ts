// Fictional seed data for FreshCatch (D-017, D-028, D-035, D-036, D-042).
// Prices, yields and stock numbers are illustrative assumptions, not market data.

export type Cut = "WHOLE" | "CURRY_CUT" | "BONELESS" | "WHOLE_SKIN_ON" | "WHOLE_SKIN_OFF";
export type Category = "CHICKEN" | "MUTTON" | "FISH" | "PRAWNS";
export type Tag = "BIRYANI" | "CURRY" | "GRILL_BBQ" | "HIGH_PROTEIN_KETO";

export interface SeedCut {
  cut: Cut;
  rupeesPerKg: number;
  yieldPercent: number;
  servesMin: number;
  servesMax: number;
  pieces?: number;
}

export interface SeedProduct {
  slug: string;
  name: string;
  category: Category;
  description: string;
  imageAlt: string;
  tags: Tag[];
  cuts: SeedCut[];
  dailyStockKg: number; // gross kg per store per day
}

export const products: SeedProduct[] = [
  {
    slug: "broiler-chicken",
    name: "Broiler Chicken",
    category: "CHICKEN",
    description: "Tender everyday chicken, cut to order. Choose skin-on or skin-off, curry cut or boneless.",
    imageAlt: "Fresh broiler chicken pieces on a chopping board",
    tags: ["CURRY", "BIRYANI", "GRILL_BBQ"],
    dailyStockKg: 14,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 220, yieldPercent: 75, servesMin: 2, servesMax: 3, pieces: 4 },
      { cut: "WHOLE_SKIN_OFF", rupeesPerKg: 240, yieldPercent: 68, servesMin: 2, servesMax: 3, pieces: 4 },
      { cut: "CURRY_CUT", rupeesPerKg: 250, yieldPercent: 70, servesMin: 2, servesMax: 3, pieces: 12 },
      { cut: "BONELESS", rupeesPerKg: 390, yieldPercent: 58, servesMin: 3, servesMax: 4, pieces: 14 },
    ],
  },
  {
    slug: "country-chicken",
    name: "Country Chicken",
    category: "CHICKEN",
    description: "Leaner, firmer meat with a stronger flavour. Best for slow-cooked curries.",
    imageAlt: "Country chicken curry cut pieces",
    tags: ["CURRY", "BIRYANI"],
    dailyStockKg: 5,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 420, yieldPercent: 72, servesMin: 2, servesMax: 3, pieces: 4 },
      { cut: "CURRY_CUT", rupeesPerKg: 450, yieldPercent: 68, servesMin: 2, servesMax: 3, pieces: 12 },
    ],
  },
  {
    slug: "chicken-breast",
    name: "Chicken Breast",
    category: "CHICKEN",
    description: "Lean, boneless breast. A good pick for grilling and high-protein meals.",
    imageAlt: "Boneless chicken breast fillets",
    tags: ["GRILL_BBQ", "HIGH_PROTEIN_KETO"],
    dailyStockKg: 5,
    cuts: [{ cut: "BONELESS", rupeesPerKg: 360, yieldPercent: 88, servesMin: 2, servesMax: 3, pieces: 2 }],
  },
  {
    slug: "chicken-drumsticks",
    name: "Chicken Drumsticks",
    category: "CHICKEN",
    description: "Juicy drumsticks, skin-on or skin-off. Great for grills and curries.",
    imageAlt: "Chicken drumsticks ready to cook",
    tags: ["GRILL_BBQ", "CURRY"],
    dailyStockKg: 4,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 280, yieldPercent: 82, servesMin: 2, servesMax: 3, pieces: 4 },
      { cut: "WHOLE_SKIN_OFF", rupeesPerKg: 300, yieldPercent: 76, servesMin: 2, servesMax: 3, pieces: 4 },
    ],
  },
  {
    slug: "goat-mutton",
    name: "Goat Mutton",
    category: "MUTTON",
    description: "Fresh goat mutton with bone for rich curries and biryani, or boneless for kebabs.",
    imageAlt: "Goat mutton curry cut pieces",
    tags: ["CURRY", "BIRYANI"],
    dailyStockKg: 8,
    cuts: [
      { cut: "CURRY_CUT", rupeesPerKg: 780, yieldPercent: 88, servesMin: 2, servesMax: 3, pieces: 14 },
      { cut: "BONELESS", rupeesPerKg: 980, yieldPercent: 62, servesMin: 3, servesMax: 4, pieces: 16 },
    ],
  },
  {
    slug: "mutton-leg",
    name: "Mutton Leg",
    category: "MUTTON",
    description: "Meaty leg cuts. Ideal for roasts, slow cooking and biryani.",
    imageAlt: "Mutton leg pieces",
    tags: ["BIRYANI", "GRILL_BBQ", "HIGH_PROTEIN_KETO"],
    dailyStockKg: 6,
    cuts: [
      { cut: "CURRY_CUT", rupeesPerKg: 820, yieldPercent: 86, servesMin: 2, servesMax: 3, pieces: 12 },
      { cut: "BONELESS", rupeesPerKg: 1040, yieldPercent: 66, servesMin: 3, servesMax: 4, pieces: 14 },
    ],
  },
  {
    slug: "rohu-fish",
    name: "Rohu",
    category: "FISH",
    description: "Freshwater favourite with firm flesh. Cleaned and cut to order.",
    imageAlt: "Whole rohu fish on ice",
    tags: ["CURRY"],
    dailyStockKg: 6,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 240, yieldPercent: 62, servesMin: 2, servesMax: 3, pieces: 1 },
      { cut: "CURRY_CUT", rupeesPerKg: 270, yieldPercent: 56, servesMin: 2, servesMax: 3, pieces: 8 },
    ],
  },
  {
    slug: "seer-fish",
    name: "Seer Fish (Vanjaram)",
    category: "FISH",
    description: "Premium steaks, popular for frying and grilling. Few bones, firm texture.",
    imageAlt: "Seer fish steaks",
    tags: ["GRILL_BBQ", "HIGH_PROTEIN_KETO", "CURRY"],
    dailyStockKg: 4,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 1100, yieldPercent: 64, servesMin: 2, servesMax: 3, pieces: 1 },
      { cut: "CURRY_CUT", rupeesPerKg: 1250, yieldPercent: 58, servesMin: 2, servesMax: 3, pieces: 6 },
    ],
  },
  {
    slug: "catla-fish",
    name: "Catla",
    category: "FISH",
    description: "Meaty freshwater fish, a staple for curries.",
    imageAlt: "Catla fish pieces",
    tags: ["CURRY"],
    dailyStockKg: 4,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 260, yieldPercent: 60, servesMin: 2, servesMax: 3, pieces: 1 },
      { cut: "CURRY_CUT", rupeesPerKg: 290, yieldPercent: 55, servesMin: 2, servesMax: 3, pieces: 8 },
    ],
  },
  {
    slug: "pomfret-fish",
    name: "Pomfret",
    category: "FISH",
    description: "Delicate, flat sea fish. Lovely fried or grilled whole.",
    imageAlt: "Whole pomfret fish",
    tags: ["GRILL_BBQ"],
    dailyStockKg: 3,
    cuts: [{ cut: "WHOLE", rupeesPerKg: 750, yieldPercent: 66, servesMin: 2, servesMax: 2, pieces: 1 }],
  },
  {
    slug: "basa-fish",
    name: "Basa Fillet",
    category: "FISH",
    description: "Mild, boneless fillets that cook quickly. Good for low-fat, high-protein meals.",
    imageAlt: "Boneless basa fish fillets",
    tags: ["HIGH_PROTEIN_KETO", "GRILL_BBQ"],
    dailyStockKg: 3,
    cuts: [{ cut: "BONELESS", rupeesPerKg: 420, yieldPercent: 85, servesMin: 2, servesMax: 3, pieces: 3 }],
  },
  {
    slug: "tiger-prawns",
    name: "Tiger Prawns",
    category: "PRAWNS",
    description: "Large prawns, shell-on or peeled and deveined. Cooked fast, loved in curries and grills.",
    imageAlt: "Raw tiger prawns on ice",
    tags: ["GRILL_BBQ", "CURRY", "HIGH_PROTEIN_KETO"],
    dailyStockKg: 5,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 680, yieldPercent: 70, servesMin: 2, servesMax: 3, pieces: 12 },
      { cut: "BONELESS", rupeesPerKg: 980, yieldPercent: 50, servesMin: 2, servesMax: 3, pieces: 14 },
    ],
  },
  {
    slug: "small-prawns",
    name: "Small Prawns",
    category: "PRAWNS",
    description: "Small, sweet prawns for fries, pulao and curries.",
    imageAlt: "Small raw prawns",
    tags: ["CURRY", "BIRYANI"],
    dailyStockKg: 3,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 480, yieldPercent: 70, servesMin: 2, servesMax: 3, pieces: 30 },
      { cut: "BONELESS", rupeesPerKg: 760, yieldPercent: 50, servesMin: 2, servesMax: 3, pieces: 32 },
    ],
  },
];

export interface SeedStore {
  city: string;
  area: string;
  lat: number;
  lng: number;
}

// Fictional stores at approximate public locality coordinates (D-028).
export const stores: SeedStore[] = [
  { city: "Hyderabad", area: "Kondapur", lat: 17.46, lng: 78.364 },
  { city: "Bengaluru", area: "Indiranagar", lat: 12.9784, lng: 77.6408 },
  { city: "Pune", area: "Kothrud", lat: 18.5074, lng: 73.8077 },
  { city: "Delhi", area: "Saket", lat: 28.5245, lng: 77.2066 },
  { city: "Kolkata", area: "Salt Lake", lat: 22.58, lng: 88.419 },
];

export const slots = [
  { start: "08:00", end: "10:00" },
  { start: "10:00", end: "12:00" },
  { start: "12:00", end: "14:00" },
  { start: "14:00", end: "16:00" },
  { start: "16:00", end: "18:00" },
];

export interface SeedFaq {
  category: string;
  question: string;
  answer: string;
}

export const faqs: SeedFaq[] = [
  // Delivery
  {
    category: "Delivery",
    question: "How does same-day delivery work?",
    answer:
      "Choose a delivery slot at checkout. Each slot has an order cutoff, and the slot closes once the cutoff passes or it is full. Your order is cut and packed after you place it, then delivered in the slot you picked.",
  },
  {
    category: "Delivery",
    question: "Which delivery slots are available?",
    answer:
      "Slots are two hours long: 8-10 AM, 10 AM-12 PM, 12-2 PM, 2-4 PM and 4-6 PM. Available slots depend on the time of day and how many orders each slot has already taken.",
  },
  {
    category: "Delivery",
    question: "Do you deliver to my area?",
    answer:
      "We deliver from the nearest FreshCatch store to your location. Use the \"Use my location\" button or enter your city and pincode. If your area is outside every store's delivery radius, we will tell you it is not serviceable yet.",
  },
  {
    category: "Delivery",
    question: "Is there a delivery fee or minimum order?",
    answer:
      "Each store sets a delivery fee and a minimum order value. Both are shown in your cart and at checkout before you pay.",
  },
  {
    category: "Delivery",
    question: "What if the store is closed or all slots are over for today?",
    answer:
      "You will see a \"Closed for today\" message with the time the store opens next. Your cart is kept, and we re-check prices and stock when you come back to check out.",
  },
  // Weights and cuts
  {
    category: "Weights and cuts",
    question: "What is the difference between gross weight and net weight?",
    answer:
      "Gross weight is the weight of the meat or fish before cleaning and cutting. Net weight is what you receive after skinning, trimming, deboning and cleaning. You choose the net weight (250 g, 500 g or 1 kg). We take the extra gross weight from our stock for you.",
  },
  {
    category: "Weights and cuts",
    question: "Why does boneless cost more per kg?",
    answer:
      "Boneless takes more raw weight and more cutting work for each kilo you receive, so its price per kg is higher than whole or curry cut.",
  },
  {
    category: "Weights and cuts",
    question: "Which pack sizes can I order?",
    answer: "250 g, 500 g and 1 kg of net weight. You can add several packs of the same item.",
  },
  {
    category: "Weights and cuts",
    question: "My packed weight is a little different from what I ordered. Why?",
    answer:
      "Cutting by hand is never exact, so each item has an allowed range around the ordered weight. Your price is fixed at checkout. If an item is packed heavier, you are not charged for the extra. If it is packed lighter than the allowed range, a credit for the shortfall is recorded on your order. Packed weights are shown on your order page.",
  },
  {
    category: "Weights and cuts",
    question: "What does skin-on or skin-off mean?",
    answer:
      "Skin-on keeps the skin, which keeps the meat juicy. Skin-off removes it, so there is less fat. Skin-off has a lower yield, so its price per kg can be different.",
  },
  // Freshness and storage
  {
    category: "Freshness and storage",
    question: "Is the meat ever frozen?",
    answer:
      "FreshCatch is built around never-frozen, cut-to-order products kept chilled. This website is a demo project, so the sample claims shown here are fictional.",
  },
  {
    category: "Freshness and storage",
    question: "How should I store my order?",
    answer:
      "Put it in the fridge as soon as it arrives and cook it within one to two days. Freeze it if you will not use it by then. Always follow any guidance printed on your pack.",
  },
  // Payments
  {
    category: "Payments",
    question: "Which payment methods can I use?",
    answer:
      "Cards, digital wallets (such as GPay, PhonePe, Paytm and BHIM), net banking and cash on delivery. This is a demo, so every online payment is a test and no real money is taken.",
  },
  {
    category: "Payments",
    question: "Is my card really charged?",
    answer:
      "No. Payments here are simulated in test mode. Please never enter a real card number. We only keep the last four digits and a fake transaction ID.",
  },
  {
    category: "Payments",
    question: "What happens if my payment fails?",
    answer:
      "Your reserved items and delivery slot are released, and you can try again with the same or a different method.",
  },
  // Orders
  {
    category: "Orders",
    question: "Can I cancel my order?",
    answer:
      "You can cancel until packing starts. After that, please contact support through the chat or by raising a ticket, and our team will look at it.",
  },
  {
    category: "Orders",
    question: "What do the order stages mean?",
    answer:
      "Placed, Confirmed, Being freshly cut, Packed, Out for delivery and Delivered. Each stage is timed on your order page, together with your slot and the packed weights.",
  },
  {
    category: "Orders",
    question: "An item shows as sold out. Why?",
    answer:
      "Fresh stock is limited each day. When a product is sold out, it shows \"Sold out for today\" with the time of the next restock.",
  },
  // Account and support
  {
    category: "Account and support",
    question: "How do I create an account?",
    answer: "Choose Sign up, enter your name, email and a password. You need an account to use the cart, checkout, order history and the chat assistant.",
  },
  {
    category: "Account and support",
    question: "I forgot my password. What can I do?",
    answer:
      "Password reset by email is not available yet in this version. Please contact support and we will help.",
  },
  {
    category: "Account and support",
    question: "How do I contact support?",
    answer:
      "Log in and open the chat assistant. It can answer questions, check your orders and, if needed, raise a ticket so a support agent can follow up with you.",
  },
  {
    category: "Account and support",
    question: "What happens after I report a problem with my order?",
    answer:
      "A support ticket is created with your order details. Our team reviews it and gets back to you. The chat assistant cannot promise refunds or credits; decisions are made by our support team.",
  },
];

export const settings: Record<string, unknown> = {
  chat_enabled: true,
  chat_guest_access: false,
  chat_rate_per_min: 10,
  chat_rate_per_day: 100,
  chat_demo_rate_per_min: 20,
  chat_demo_rate_per_day: 300,
  wastage_target_pct: 10,
  low_stock_threshold_pct: 20,
  low_stock_topup_pct: 50,
  demo_slot_cutoff_minutes: 15,
  theme: "forest-ledger",
  cleaning_fee_paise: 3000,
};

// Where each product comes from and when it lands at the store each morning (fictional, Asia/Kolkata).
export const landing: Record<string, { origin: string; landed: string }> = {
  "seer-fish": { origin: "Kakinada", landed: "05:40" },
  "rohu-fish": { origin: "Kolleru", landed: "06:10" },
  "catla-fish": { origin: "Kolleru", landed: "06:15" },
  "pomfret-fish": { origin: "Vizag", landed: "05:30" },
  "basa-fish": { origin: "Vijayawada", landed: "06:00" },
  "tiger-prawns": { origin: "Nellore", landed: "05:55" },
  "small-prawns": { origin: "Nellore", landed: "05:55" },
  "broiler-chicken": { origin: "Local farm", landed: "07:00" },
  "country-chicken": { origin: "Local farm", landed: "07:00" },
  "chicken-breast": { origin: "Local farm", landed: "07:00" },
  "chicken-drumsticks": { origin: "Local farm", landed: "07:00" },
  "goat-mutton": { origin: "Local supplier", landed: "06:30" },
  "mutton-leg": { origin: "Local supplier", landed: "06:30" },
};
