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
      { cut: "BONELESS", rupeesPerKg: 620, yieldPercent: 52, servesMin: 3, servesMax: 4, pieces: 12 }, // costs more per kg: more raw weight and cutting per kilo received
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
  {
    slug: "hilsa-fish",
    name: "Hilsa (Ilish)",
    category: "FISH",
    description: "Rich, silvery fish loved in Bengali kitchens. Soft flesh with a distinct flavour; cooked with mustard or steamed.",
    imageAlt: "Whole hilsa fish",
    tags: ["CURRY"],
    dailyStockKg: 3,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 1400, yieldPercent: 55, servesMin: 2, servesMax: 3, pieces: 1 },
      { cut: "CURRY_CUT", rupeesPerKg: 1550, yieldPercent: 50, servesMin: 2, servesMax: 3, pieces: 8 },
    ],
  },
  {
    slug: "mackerel-fish",
    name: "Mackerel (Bangda)",
    category: "FISH",
    description: "Oily sea fish, full of flavour. Excellent fried, grilled or in a coastal curry.",
    imageAlt: "Whole mackerel",
    tags: ["GRILL_BBQ", "CURRY"],
    dailyStockKg: 5,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 280, yieldPercent: 60, servesMin: 2, servesMax: 3, pieces: 2 },
      { cut: "CURRY_CUT", rupeesPerKg: 320, yieldPercent: 55, servesMin: 2, servesMax: 3, pieces: 6 },
    ],
  },
  {
    slug: "sardine-fish",
    name: "Sardine (Mathi)",
    category: "FISH",
    description: "Small, tasty sea fish that cooks fast. A coastal favourite for frying and curries.",
    imageAlt: "Fresh sardines on ice",
    tags: ["CURRY", "GRILL_BBQ"],
    dailyStockKg: 5,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 220, yieldPercent: 62, servesMin: 2, servesMax: 3, pieces: 8 },
    ],
  },
  {
    slug: "rawas-fish",
    name: "Rawas (Indian Salmon)",
    category: "FISH",
    description: "Firm, pink-fleshed fish with few bones. Great for tawa fry, tandoor and curries.",
    imageAlt: "Rawas fish steaks",
    tags: ["GRILL_BBQ", "HIGH_PROTEIN_KETO"],
    dailyStockKg: 3,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 900, yieldPercent: 60, servesMin: 2, servesMax: 3, pieces: 1 },
      { cut: "CURRY_CUT", rupeesPerKg: 1000, yieldPercent: 55, servesMin: 2, servesMax: 3, pieces: 6 },
    ],
  },
  {
    slug: "bhetki-fish",
    name: "Bhetki (Barramundi)",
    category: "FISH",
    description: "Mild, meaty fish with large flakes. Popular for fillets, fries and steaming.",
    imageAlt: "Barramundi fillets",
    tags: ["GRILL_BBQ", "HIGH_PROTEIN_KETO"],
    dailyStockKg: 3,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 650, yieldPercent: 60, servesMin: 2, servesMax: 3, pieces: 1 },
      { cut: "BONELESS", rupeesPerKg: 880, yieldPercent: 48, servesMin: 2, servesMax: 3, pieces: 4 },
    ],
  },
  {
    slug: "chicken-wings",
    name: "Chicken Wings",
    category: "CHICKEN",
    description: "Juicy wings with skin on, ready for frying, grilling or a quick curry.",
    imageAlt: "Raw chicken wings",
    tags: ["GRILL_BBQ", "CURRY"],
    dailyStockKg: 4,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 260, yieldPercent: 85, servesMin: 2, servesMax: 3, pieces: 9 },
    ],
  },
  {
    slug: "chicken-thigh",
    name: "Chicken Thigh",
    category: "CHICKEN",
    description: "Tender, flavourful thigh meat. Choose bone-in for curries or boneless for grills and wraps.",
    imageAlt: "Chicken thigh pieces",
    tags: ["GRILL_BBQ", "CURRY", "BIRYANI"],
    dailyStockKg: 4,
    cuts: [
      { cut: "WHOLE", rupeesPerKg: 300, yieldPercent: 80, servesMin: 2, servesMax: 3, pieces: 4 },
      { cut: "BONELESS", rupeesPerKg: 420, yieldPercent: 60, servesMin: 2, servesMax: 3, pieces: 6 },
    ],
  },
  {
    slug: "chicken-keema",
    name: "Chicken Keema",
    category: "CHICKEN",
    description: "Freshly minced chicken for kebabs, cutlets, stuffed parathas and quick dry curries.",
    imageAlt: "Minced chicken",
    tags: ["CURRY"],
    dailyStockKg: 3,
    cuts: [
      { cut: "BONELESS", rupeesPerKg: 380, yieldPercent: 95, servesMin: 3, servesMax: 4, pieces: 0 },
    ],
  },
  {
    slug: "mutton-chops",
    name: "Mutton Chops",
    category: "MUTTON",
    description: "Succulent rib chops with bone. Marinate and roast, grill, or slow-cook in a rich gravy.",
    imageAlt: "Mutton rib chops",
    tags: ["GRILL_BBQ", "HIGH_PROTEIN_KETO"],
    dailyStockKg: 4,
    cuts: [
      { cut: "CURRY_CUT", rupeesPerKg: 880, yieldPercent: 80, servesMin: 2, servesMax: 3, pieces: 8 },
    ],
  },
  {
    slug: "mutton-keema",
    name: "Mutton Keema",
    category: "MUTTON",
    description: "Freshly minced goat mutton for keema curry, kebabs and samosas.",
    imageAlt: "Minced mutton",
    tags: ["CURRY"],
    dailyStockKg: 4,
    cuts: [
      { cut: "BONELESS", rupeesPerKg: 900, yieldPercent: 95, servesMin: 3, servesMax: 4, pieces: 0 },
    ],
  },
];

/**
 * Where a city sources its fish. Adding a city is one entry in `stores` below, with its own sourcing here
 * (D-087: city list is data, never code). Chicken and mutton are always local.
 */
export interface FishSourcing {
  seaFish: string; // seer fish and pomfret
  prawns: string; // tiger and small prawns
  riverFish: string; // rohu and catla
  basa: string;
}

export interface SeedStore {
  city: string;
  area: string;
  lat: number;
  lng: number;
  radiusKm: number; // how far from the store a delivery address may be, sized to the real metro (D-094)
  sourcing: FishSourcing;
}

// Fictional stores at approximate public locality coordinates (D-028). The 8 metros (D-087).
export const stores: SeedStore[] = [
  { city: "Hyderabad", area: "Kondapur", lat: 17.46, lng: 78.364, radiusKm: 50, sourcing: { seaFish: "Kakinada", prawns: "Nellore", riverFish: "Kolleru", basa: "Vijayawada" } },
  { city: "Bengaluru", area: "Indiranagar", lat: 12.9784, lng: 77.6408, radiusKm: 45, sourcing: { seaFish: "Mangaluru", prawns: "Udupi", riverFish: "Mandya", basa: "Vijayawada" } },
  { city: "Pune", area: "Kothrud", lat: 18.5074, lng: 73.8077, radiusKm: 40, sourcing: { seaFish: "Ratnagiri", prawns: "Ratnagiri", riverFish: "Ujani Dam", basa: "Vijayawada" } },
  { city: "Delhi", area: "Saket", lat: 28.5245, lng: 77.2066, radiusKm: 60, sourcing: { seaFish: "Veraval", prawns: "Veraval", riverFish: "Haryana ponds", basa: "Vijayawada" } },
  { city: "Kolkata", area: "Salt Lake", lat: 22.58, lng: 88.419, radiusKm: 50, sourcing: { seaFish: "Digha", prawns: "Sundarbans", riverFish: "Murshidabad", basa: "Vijayawada" } },
  { city: "Mumbai", area: "Powai", lat: 19.1176, lng: 72.906, radiusKm: 60, sourcing: { seaFish: "Sassoon Dock", prawns: "Palghar", riverFish: "Nashik", basa: "Vijayawada" } },
  { city: "Chennai", area: "Adyar", lat: 13.0012, lng: 80.2565, radiusKm: 45, sourcing: { seaFish: "Kasimedu", prawns: "Pulicat", riverFish: "Krishnagiri", basa: "Nellore" } },
  { city: "Ahmedabad", area: "Satellite", lat: 23.0225, lng: 72.5714, radiusKm: 40, sourcing: { seaFish: "Veraval", prawns: "Veraval", riverFish: "Kheda", basa: "Vijayawada" } },
];

/** The origin shown on the catch board for a product in a given city. */
export function originFor(slug: string, store: SeedStore): string | null {
  const s = store.sourcing;
  switch (slug) {
    case "seer-fish":
    case "pomfret-fish":
    case "mackerel-fish":
    case "sardine-fish":
    case "rawas-fish":
    case "bhetki-fish": return s.seaFish;
    case "hilsa-fish": return store.city === "Kolkata" ? "Hooghly river" : "Kolkata hub";
    case "tiger-prawns":
    case "small-prawns": return s.prawns;
    case "rohu-fish":
    case "catla-fish": return s.riverFish;
    case "basa-fish": return s.basa;
    default: return landing[slug]?.origin ?? null; // chicken and mutton: local
  }
}

export const slots = [
  { start: "08:00", end: "10:00" },
  { start: "10:00", end: "12:00" },
  { start: "12:00", end: "14:00" },
  { start: "14:00", end: "16:00" },
  { start: "16:00", end: "18:00" },
  { start: "18:00", end: "20:00" },
];

export interface SeedFaq {
  category: string;
  question: string;
  answer: string;
}

export const faqs: SeedFaq[] = [
  // Getting started
  { category: "Getting started", question: "What is FreshCatch?", answer: "FreshCatch delivers fresh fish, prawns, chicken and mutton from a store near you. You choose the product, the cut and the weight, pick a delivery slot, and we cut and pack it after you order." },
  { category: "Getting started", question: "Do I need an account to order?", answer: "You can browse everything without one. To add items to your cart, check out, see your orders, write a review or chat with our assistant, you need to sign up or log in. It only takes a name, an email and a password." },
  { category: "Getting started", question: "Why do you ask for my location first?", answer: "Stock, delivery slots and delivery fees are different for each store, so we need to know which store serves you before we can show what is available today. You can change your location at any time from the top of the page." },
  { category: "Getting started", question: "What is the Today's Catch board?", answer: "It is the list on the home and products pages that shows what has landed at your store today: where each product came from, when it landed, how much is left and its starting price per kg. Choose a product to pick a cut and weight." },

  // Location and delivery areas
  { category: "Location and delivery areas", question: "Which cities do you deliver to?", answer: "We have stores in Hyderabad, Bengaluru, Pune, Delhi, Kolkata, Mumbai, Chennai and Ahmedabad. Each store delivers across its own city and nearby areas." },
  { category: "Location and delivery areas", question: "How do I set my delivery location?", answer: "Open the location box at the top of the page and either type your city or pincode, or press Use my location. A store city or a common spelling such as Bangalore or Bombay is recognised straight away." },
  { category: "Location and delivery areas", question: "What does Use my location do with my location?", answer: "Your browser asks for permission first. If you agree, your coordinates are sent once to OpenStreetMap to find your city and pincode. If you use it while adding an address, the coordinates are saved with that address so we can check it is in our delivery area." },
  { category: "Location and delivery areas", question: "I am outside your delivery area. What can I do?", answer: "We will tell you which store is nearest and how far it is, and you can still browse that store's products. You can only check out with a delivery address inside a store's delivery area, so you can also order for someone in one of our cities." },
  { category: "Location and delivery areas", question: "Can I order for a friend or family member in another city?", answer: "Yes. Set the location to their city, add items, and enter their address at checkout. The address you deliver to decides which store serves the order, not the city where you live." },
  { category: "Location and delivery areas", question: "What happens to my cart if I change my location?", answer: "Your items stay in the cart. We recheck them against the new store's stock, and anything that store cannot supply is flagged in the cart so you can remove it." },

  // Delivery slots
  { category: "Delivery slots", question: "How does same-day delivery work?", answer: "Choose a delivery slot at checkout. Each slot has an order cutoff, and the slot closes once the cutoff passes or it is full. Your order is cut and packed after you place it, then delivered in the slot you picked." },
  { category: "Delivery slots", question: "Which delivery slots are available?", answer: "Each day has several two-hour slots, usually from 8 to 10 AM through 6 to 8 PM. Your store may add or pause slots, so checkout always shows the ones on offer. You can book today's slots that are still open, or any slot tomorrow, and checkout shows how many places are left in each." },
  { category: "Delivery slots", question: "Why is a slot greyed out?", answer: "It is either full, or its order cutoff has passed. Each slot takes a limited number of orders so every order can be cut and delivered fresh in time." },
  { category: "Delivery slots", question: "Can I order for tomorrow?", answer: "Yes. Tomorrow's orders are packed from tomorrow's fresh catch, so the catch board for today does not change when you place one. Your order also helps the store plan how much to bring in." },
  { category: "Delivery slots", question: "Can I change my delivery slot after ordering?", answer: "Not yet. If you need a different slot, cancel the order while it is still Placed or Confirmed and place it again with the slot you want." },
  { category: "Delivery slots", question: "Do I need to be at home when it arrives?", answer: "Please be available in your slot. Our delivery partner may call the phone number you give at checkout, so keep it nearby." },

  // Products, weights and cuts
  { category: "Products, weights and cuts", question: "How is the price worked out?", answer: "Every product has a price per kg. You choose a pack of 250 g, 500 g or 1 kg of what you receive, and you pay that price for that weight. The cut you choose can change the price per kg." },
  { category: "Products, weights and cuts", question: "What does gross and net weight mean?", answer: "Gross weight is what we start with before cleaning and cutting. Net weight is what you receive. You choose the net weight, and the price is for the net weight. The product page shows how much we take from stock to give you your net weight." },
  { category: "Products, weights and cuts", question: "Why does boneless cost more per kg?", answer: "Boneless takes more raw weight and more cutting work for each kilo you receive, so its price per kg is higher than whole or curry cut." },
  { category: "Products, weights and cuts", question: "What cuts can I choose?", answer: "It depends on the product. Most have Whole and Curry cut, and many also have Boneless. Fish can be cleaned and scaled, prawns can be peeled and deveined, and some chicken comes skin-on or skin-off. Each product page lists its cuts and prices, and may show a photo of each cut." },
  { category: "Products, weights and cuts", question: "What is Clean and scale?", answer: "For fish, you can tick Clean and scale on the product page or in the cart. For a small fee per pack, we clean and scale the fish for you. The fee is added to the price before you pay." },
  { category: "Products, weights and cuts", question: "How many people does a pack serve?", answer: "Each product page shows about how many servings 500 g gives for the chosen cut, and roughly how many pieces to expect." },
  { category: "Products, weights and cuts", question: "An item shows as sold out. Why?", answer: "Fresh stock is limited each day. When a product is sold out, it shows Sold out for today, and new stock arrives in the morning." },
  { category: "Products, weights and cuts", question: "Can I get a recipe idea for what I am buying?", answer: "Yes. Under each product, Recipe ideas show two recipes for the cut you have chosen, with ingredients and up to five steps. When they are written by AI, they say so." },

  // Freshness and storage
  { category: "Freshness and storage", question: "Is the meat ever frozen?", answer: "No. Everything we sell is fresh and never frozen. It is kept chilled and cut to order after you place your order." },
  { category: "Freshness and storage", question: "How should I store my order?", answer: "Put it in the fridge as soon as it arrives and cook it within one to two days. Freeze it if you will not use it by then. Always follow any guidance printed on your pack." },
  { category: "Freshness and storage", question: "Where does my fish come from?", answer: "The catch board and the product page show where today's stock came from and when it landed at your store. Each city sources from places near it, for example sea fish from its own coast." },
  { category: "Freshness and storage", question: "What if my order does not look or smell fresh?", answer: "We are sorry. Please do not eat it. Raise a support ticket from your order or tell the chat assistant, and our support team will review it and contact you. If you feel unwell, please see a doctor." },

  // Prices, fees and GST
  { category: "Prices, fees and GST", question: "Is the price I see the price I pay?", answer: "Your price is fixed when you order. If we pack a little over, you are not charged more. The total you see at checkout includes any cleaning fee and the delivery fee." },
  { category: "Prices, fees and GST", question: "What is the delivery fee and the minimum order?", answer: "Each store has a delivery fee and a minimum order value, shown in your cart and at checkout. If your cart is below the minimum, you are told how much more to add." },
  { category: "Prices, fees and GST", question: "Do the prices include GST?", answer: "Yes. All prices include GST, so the total never changes at payment. Fresh unpackaged meat and fish carry no GST, while delivery and cleaning fees carry GST. Checkout and your invoice show how much GST your total includes." },
  { category: "Prices, fees and GST", question: "Can I get an invoice?", answer: "Yes. Open any placed order and choose View invoice. It is a tax invoice with the store's GSTIN, the GST on each line and your total, and you can print it or save it as a PDF." },

  // Payments
  { category: "Payments", question: "Which payment methods can I use?", answer: "Cards, digital wallets (such as GPay, PhonePe, Paytm and BHIM), net banking and cash on delivery." },
  { category: "Payments", question: "Is my card number stored?", answer: "No. We never store your full card number. We keep only the last four digits, so you can recognise the payment on your order." },
  { category: "Payments", question: "What happens if my payment fails?", answer: "Your reserved items and delivery slot are released, and you can try again with the same or a different method." },
  { category: "Payments", question: "Why does the Pay button keep working after I click it?", answer: "It stays busy until your order page opens, so you never pay twice by accident. If something goes wrong you will see a clear message and can try again." },
  { category: "Payments", question: "How does cash on delivery work?", answer: "You place the order without paying online and pay the delivery partner when your order arrives. Please keep the exact amount ready." },

  // Orders and tracking
  { category: "Orders and tracking", question: "Where can I see my orders?", answer: "Open Orders from the top of the page. Each order shows its status, the delivery slot, the items, the delivery phone number and a timeline." },
  { category: "Orders and tracking", question: "What do the order stages mean?", answer: "Placed, Confirmed, Packing, Packed, Out for delivery and Delivered. Each stage is timed on your order page. Packing starts about an hour before your delivery slot, because everything is cut to order." },
  { category: "Orders and tracking", question: "Why does my order say Placed for a while?", answer: "The store confirms it shortly after you place it. Orders for later in the day or for tomorrow wait for their slot, because they are packed fresh just before delivery." },
  { category: "Orders and tracking", question: "Why do you need my phone number?", answer: "So our delivery partner can reach you if there is a problem finding your address. It is saved with your delivery address, and the first number you give also becomes your account number." },
  { category: "Orders and tracking", question: "Can I save my address for next time?", answer: "Yes. At checkout choose Home, Work or Other for the address you enter, and it is saved. Next time you can pick it, as long as it is in the same city as your store." },

  // Cancellation and refunds
  { category: "Cancellation and refunds", question: "Can I cancel my order?", answer: "Yes, until the store starts preparing it. Open the order from your orders page, press Cancel order and choose a reason. Once packing has started you can no longer cancel, because fresh fish and meat are cut to order and cannot be resold." },
  { category: "Cancellation and refunds", question: "Until when can I cancel?", answer: "While your order is Placed or Confirmed. Packing starts at most an hour before your delivery slot, so an order for tomorrow can be cancelled until then. After packing starts the cancel button is replaced by a note." },
  { category: "Cancellation and refunds", question: "What happens to my payment if I cancel?", answer: "Your order then shows the payment as refunded, and the items and delivery slot are released. For cash on delivery nothing was paid, so there is nothing to refund. Banks and wallets can take a few days to show a refund." },
  { category: "Cancellation and refunds", question: "An item was damaged, poor quality, short or missing. What can I do?", answer: "We are sorry about that. Raise a support ticket from your order, or tell the chat assistant, with what went wrong. Our support team reviews every report, checks the details on your order, and contacts you. Refunds and replacements are decided by the support team, not in the chat." },
  { category: "Cancellation and refunds", question: "What if my scheduled order cannot be fulfilled?", answer: "If stock is short on the delivery day, the store contacts you. You can cancel any time before packing starts and the payment is refunded." },
  { category: "Cancellation and refunds", question: "Can I cancel an order that is already out for delivery?", answer: "No. Once an order is packed it cannot be cancelled online. If there is a problem with it, raise a support ticket and the team will look into it." },

  // Reviews and recipes
  { category: "Reviews and recipes", question: "Who can write a review?", answer: "Only a customer whose order of that product has been delivered. That is why a review can show the Verified purchase tag." },
  { category: "Reviews and recipes", question: "Can I change or delete my review?", answer: "You write one review per product. After you submit it, you see it as Your review with an Edit review button. Editing replaces your earlier review." },
  { category: "Reviews and recipes", question: "What is the Customers say box?", answer: "When a product has three or more reviews, it shows a short summary of what customers say, with a few tags such as Freshness or Cut. It says whether it was written by AI or summarised by the site, and it updates when a new review is added." },
  { category: "Reviews and recipes", question: "Are the recipes written by AI?", answer: "Some are. When AI wrote a recipe, the page says so. Otherwise they are hand-written ideas for that cut. Always cook meat and fish thoroughly." },

  // Account and security
  { category: "Account and security", question: "How do I create an account?", answer: "Choose Sign up and enter your name, an email and a password. You can then add items to your cart and check out." },
  { category: "Account and security", question: "What makes a good password?", answer: "At least 10 characters. A few random words joined together work well. We do not allow very common passwords, repeated characters or simple runs like 1234567890, or a password that contains your name or email." },
  { category: "Account and security", question: "Is my information safe?", answer: "Your password is stored only in scrambled form, so we cannot read it, and we never store your full card number. See the Privacy page for what we collect and who else sees it." },
  { category: "Account and security", question: "How do I change or delete my account details?", answer: "Open a support ticket and tell us what to change or delete, and we will help." },

  // Support and the assistant
  { category: "Support and the assistant", question: "How do I contact support?", answer: "Use the chat button at the bottom of the page, or raise a support ticket. You can see your tickets under Support tickets in your account menu." },
  { category: "Support and the assistant", question: "What can Jinn, the assistant, help with?", answer: "Jinn can check today's stock and prices, explain delivery slots, payments and cancellation, show where your order is, suggest recipe ideas, and pass problems to our support team. It only answers from FreshCatch's own information and shows where each answer came from." },
  { category: "Support and the assistant", question: "Can Jinn give me a refund?", answer: "No. Jinn can open a support ticket for you, and our support team decides on refunds and replacements. Jinn never promises one." },
  { category: "Support and the assistant", question: "What happens after I raise a ticket?", answer: "Our support team reviews it and contacts you. Your ticket stays in Support tickets with its status so you can follow it." },

  // Privacy and accessibility
  { category: "Privacy and accessibility", question: "What do you do with my information?", answer: "We use it to run your orders and deliveries. We use two small cookies, one to keep you logged in and one to remember your location, and no advertising cookies. The Privacy page lists what we collect and who else sees it." },
  { category: "Privacy and accessibility", question: "Is the site accessible?", answer: "We build for keyboard use, readable contrast, clear labels and reduced motion. The Accessibility page says what we do and what we are still improving, and how to tell us about a problem." },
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
  gst_items_percent: 0, // fresh unpackaged meat and fish (D-110)
  gst_fees_percent: 18, // delivery and cleaning fees (D-110)
  slot_capacity_default: 10, // orders one delivery slot takes unless the store or the slot sets its own (D-108)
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
  "hilsa-fish": { origin: "Kolkata hub", landed: "05:45" },
  "mackerel-fish": { origin: "Coast", landed: "05:35" },
  "sardine-fish": { origin: "Coast", landed: "05:35" },
  "rawas-fish": { origin: "Coast", landed: "05:40" },
  "bhetki-fish": { origin: "Coast", landed: "05:50" },
  "chicken-wings": { origin: "Local farm", landed: "07:00" },
  "chicken-thigh": { origin: "Local farm", landed: "07:00" },
  "chicken-keema": { origin: "Local farm", landed: "07:00" },
  "mutton-chops": { origin: "Local supplier", landed: "06:30" },
  "mutton-keema": { origin: "Local supplier", landed: "06:30" },
  "goat-mutton": { origin: "Local supplier", landed: "06:30" },
  "mutton-leg": { origin: "Local supplier", landed: "06:30" },
};

// Sample customers and reviews, so ratings and the review summary have something to show (D-097). All fictional.
export const reviewers = ["Asha Reddy", "Vikram Singh", "Meera Nair", "Arjun Kapoor", "Fatima Sheikh", "Rohan Desai", "Lakshmi Iyer", "Imran Qureshi"];

type R = [reviewer: number, rating: number, text: string];
export const sampleReviews: Record<string, R[]> = {
  "catla-fish": [
    [0, 5, "Really fresh, the fish was firm and smelled of the river, not of fish. Cut into even pieces exactly as I asked."],
    [1, 4, "Good size and clean. Delivery was on time and it was still cold when it arrived."],
    [2, 5, "Cleaned and scaled perfectly, nothing left for me to do. Will order again."],
    [3, 3, "Fresh fish but a few pieces were uneven in size. Tasted great in curry though."],
    [4, 4, "Fresh and meaty. Packaging kept it cold. Price is fair for the quality."],
  ],
  "pomfret-fish": [
    [2, 5, "Whole pomfret, very fresh with bright eyes. Fried it simply and it was delicious."],
    [5, 4, "Good quality but a bit smaller than I expected for the weight."],
    [6, 5, "Fresh, no smell at all. Cleaned neatly and delivered on time."],
    [7, 4, "Lovely flat fish, great for frying. Slightly pricey but worth it."],
  ],
  "seer-fish": [
    [0, 5, "Beautiful steaks, thick and fresh. The best vanjaram fry I have had at home."],
    [3, 5, "Very fresh and cut into neat steaks. Almost no bones."],
    [5, 4, "Excellent quality. Delivery was a little late but the fish was cold and fresh."],
    [7, 3, "Fresh, but the steaks were cut thinner than I wanted."],
  ],
  "rohu-fish": [
    [1, 4, "Fresh rohu, firm flesh. Pieces were a good size for curry."],
    [4, 5, "Clean, cut evenly and very fresh. Delivered on time."],
    [6, 3, "Fish was fresh but there were a lot of small bones, as usual with rohu."],
  ],
  "broiler-chicken": [
    [0, 5, "Tender, fresh chicken with no smell. Curry cut was neat and even."],
    [1, 5, "Cut exactly as I asked and delivered fresh. Much better than the supermarket."],
    [2, 4, "Good quality and clean. Packaging was tidy and the delivery was quick."],
    [4, 4, "Fresh and juicy. A couple of pieces had a bit of extra fat."],
    [5, 5, "Boneless was perfectly trimmed, no gristle. Great for grilling."],
    [7, 3, "Chicken was fresh but the pieces were uneven in size."],
  ],
  "country-chicken": [
    [3, 5, "Proper country chicken flavour, firm meat. Slow-cooked it for biryani and it was superb."],
    [6, 4, "Fresh and clean. Takes longer to cook, as it should, but the taste is worth it."],
    [2, 4, "Good quality, delivered cold. A little expensive."],
  ],
  "chicken-breast": [
    [1, 5, "Lean, clean fillets with no waste. Perfect for my protein meals."],
    [5, 4, "Fresh and nicely trimmed. Delivery on time."],
    [7, 4, "Good quality chicken breast, even thickness."],
  ],
  "tiger-prawns": [
    [0, 5, "Big, fresh prawns, peeled and deveined cleanly. Cooked in minutes."],
    [2, 4, "Fresh and sweet. A few were smaller than the rest."],
    [4, 5, "Excellent quality, no smell at all. Kept cold on delivery."],
    [6, 4, "Very fresh. Price is high but they were worth it for a special dinner."],
  ],
  "goat-mutton": [
    [1, 5, "Fresh goat mutton with the right amount of fat. Made a rich curry."],
    [3, 5, "Tender pieces, cut evenly with bone. Best mutton I have ordered online."],
    [4, 4, "Good quality, delivered cold. Pieces were slightly big for my pressure cooker."],
    [5, 5, "Fresh and clean. Boneless pieces were perfect for kebabs."],
    [7, 3, "Meat was fresh but had more bone than I expected."],
  ],
  "mutton-leg": [
    [0, 5, "Meaty leg pieces, perfect for a slow roast. Very fresh."],
    [2, 4, "Fresh and well cut. Delivery was a bit late."],
    [6, 4, "Good quality. Great for biryani."],
  ],
  "hilsa-fish": [
    [3, 5, "Real hilsa, rich and full of flavour. Fresh and delivered well chilled."],
    [4, 4, "Fresh and silvery. Lots of bones as expected, but the taste is unmatched."],
    [6, 5, "Excellent quality for the price. Cut neatly into pieces."],
  ],
};
