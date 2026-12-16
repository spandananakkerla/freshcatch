import type { CategoryKey, CutKey } from "../labels";

// Recipe ideas for a product cut (D-063, D-105): the check every recipe set must pass (hand-written or AI-written), and
// the hand-written recipes used when there is no AI key. Always exactly two recipes of up to five steps.

export interface CutRecipes { recipes: Recipe[]; ai: boolean } // ai: written by the AI (saved), otherwise hand-written
export interface Recipe { title: string; minutes: number; ingredients: string[]; steps: string[] }

/** Why this pair of recipes cannot be shown, or null when it is fine. */
export function checkRecipes(rs: Recipe[]): string | null {
  if (rs.length !== 2) return `${rs.length} recipes instead of 2`;
  for (const r of rs) {
    if (r.title.trim().length < 3 || r.title.length > 70) return "a title has the wrong length";
    if (!Number.isInteger(r.minutes) || r.minutes < 5 || r.minutes > 240) return "minutes out of range";
    if (r.ingredients.length < 3 || r.ingredients.length > 10 || r.ingredients.some((x) => x.trim().length < 2 || x.length > 80)) return "ingredients are not 3 to 10 short items";
    if (r.steps.length < 1 || r.steps.length > 5 || r.steps.some((x) => x.trim().length < 10 || x.length > 240)) return "steps are not 1 to 5 short steps";
    const all = [r.title, ...r.ingredients, ...r.steps].join(" ");
    if (/[<>]/.test(all)) return "markup in a recipe";
    if (/\b(cures?|detox\w*|boosts? (your )?immunity|lose weight fast)\b/i.test(all)) return "a health claim";
  }
  return null;
}

const r = (title: string, minutes: number, ingredients: string[], steps: string[]): Recipe => ({ title, minutes, ingredients, steps });

type Make = (n: string) => Recipe[];

const BASE: Record<string, Make> = {
  "FISH:WHOLE": (n) => [
    r(`Crispy pan-fried ${n}`, 25, [`Whole ${n}, cleaned and slashed`, "1 tsp turmeric", "1 tsp red chilli powder", "1 tsp ginger-garlic paste", "Juice of half a lemon", "2 tbsp rice flour", "Salt and oil for frying"], [
      "Rub the fish with salt, turmeric, chilli powder, ginger-garlic paste and lemon juice. Rest for 15 minutes.",
      "Dust lightly with rice flour on both sides.",
      "Heat 3 tablespoons of oil in a pan over medium heat.",
      "Fry for 4 to 5 minutes on each side until crisp and cooked through.",
      "Serve hot with onion rings and lemon wedges."]),
    r(`Simple ${n} curry`, 35, [`Whole ${n}, cut into 3 pieces`, "2 onions, sliced", "2 tomatoes, chopped", "1 tsp ginger-garlic paste", "1 tsp turmeric", "2 tsp coriander powder", "1 tsp red chilli powder", "Salt, oil, coriander leaves"], [
      "Heat oil and fry the onions until golden. Add the ginger-garlic paste and cook for a minute.",
      "Add the tomatoes and the dry spices with a little salt. Cook until the oil separates.",
      "Pour in 1.5 cups of water and bring to a gentle boil.",
      "Slide in the fish and simmer for 10 to 12 minutes without stirring too much.",
      "Finish with coriander leaves and serve with rice."]),
  ],
  "FISH:CURRY_CUT": (n) => [
    r(`Home-style ${n} curry`, 35, [`${n} curry-cut pieces`, "2 onions, sliced", "2 tomatoes, chopped", "1 tsp ginger-garlic paste", "1 tsp turmeric", "2 tsp coriander powder", "1 tsp chilli powder", "Salt, oil, curry leaves"], [
      "Marinate the pieces with turmeric and salt for 10 minutes.",
      "Fry onions and curry leaves in oil until golden, then add the ginger-garlic paste and tomatoes.",
      "Add coriander and chilli powder and cook until the oil separates.",
      "Add 1 cup of water, bring to a boil and add the fish.",
      "Simmer for 10 minutes. Rest for 5 minutes and serve with rice."]),
    r(`Masala-fried ${n} pieces`, 25, [`${n} curry-cut pieces`, "1 tsp chilli powder", "1 tsp turmeric", "1 tsp ginger-garlic paste", "1 tsp lemon juice", "2 tbsp rice flour", "Salt and oil"], [
      "Mix the spices, paste, lemon juice and salt into a thick coating.",
      "Coat the pieces and rest for 15 minutes.",
      "Roll lightly in rice flour.",
      "Shallow-fry on medium heat for 3 to 4 minutes per side until crisp.",
      "Serve with onion and lemon."]),
  ],
  "FISH:BONELESS": (n) => [
    r(`Lemon pepper pan-seared ${n}`, 20, [`${n} boneless fillets`, "1 tsp crushed black pepper", "Juice of half a lemon", "2 cloves garlic, minced", "1 tbsp butter or oil", "Salt, parsley or coriander"], [
      "Pat the fillets dry and season with salt, pepper and lemon juice.",
      "Heat the butter or oil in a pan over medium-high heat.",
      "Sear the fillets for 3 minutes on the first side without moving them.",
      "Flip, add the garlic and cook for 2 minutes more.",
      "Finish with herbs and serve with rice or salad."]),
    r(`${n} in a light coconut curry`, 25, [`${n} boneless fillets, cut in chunks`, "1 cup coconut milk", "1 onion, sliced", "1 tsp ginger-garlic paste", "1 tsp turmeric", "1 green chilli", "Salt, oil, curry leaves"], [
      "Fry the onion with curry leaves and green chilli until soft.",
      "Add the paste and turmeric and cook for a minute.",
      "Pour in the coconut milk with a splash of water and heat gently.",
      "Add the fish and simmer for 6 to 8 minutes, until just cooked.",
      "Adjust the salt and serve with rice."]),
  ],
  "PRAWNS:WHOLE": (n) => [
    r("Garlic chilli prawns", 15, [`${n}, rinsed`, "6 cloves garlic, chopped", "2 dry red chillies", "1 tsp lemon juice", "2 tbsp oil or butter", "Salt and coriander leaves"], [
      "Toss the prawns with salt and lemon juice.",
      "Heat the oil and fry the garlic and chillies until fragrant.",
      "Add the prawns and cook on high heat for 3 to 4 minutes until pink.",
      "Finish with coriander and serve at once."]),
    r("Prawn masala", 30, [`${n}`, "2 onions, sliced", "2 tomatoes, chopped", "1 tsp ginger-garlic paste", "1 tsp turmeric", "2 tsp coriander powder", "1 tsp chilli powder", "Salt, oil"], [
      "Fry the onions until golden, then add the paste and tomatoes.",
      "Add the spices and cook until the oil separates.",
      "Add the prawns and a splash of water.",
      "Cook for 6 to 8 minutes, until the prawns curl and turn pink.",
      "Serve with rice or chapati."]),
  ],
  "PRAWNS:BONELESS": (n) => [
    r("Pepper prawn fry", 20, [`${n}, peeled and deveined`, "1 tsp crushed black pepper", "1 onion, sliced", "5 cloves garlic, sliced", "1 tsp turmeric", "Curry leaves, salt, oil"], [
      "Marinate the prawns with turmeric and salt for 10 minutes.",
      "Fry the onion, garlic and curry leaves in oil until golden.",
      "Add the prawns and cook on high heat for 4 minutes.",
      "Stir in the pepper and cook for 1 more minute. Serve dry."]),
    r("Quick prawn pulao", 35, [`${n}, peeled and deveined`, "1 cup basmati rice, rinsed", "1 onion, sliced", "1 tsp ginger-garlic paste", "2 green chillies", "1 tsp garam masala", "Salt, oil, mint"], [
      "Fry the onion until golden, then add the paste, chillies and garam masala.",
      "Add the prawns and cook for 2 minutes.",
      "Add the rice, 2 cups of water and salt.",
      "Cover and cook on low heat for 12 to 15 minutes. Rest for 5 minutes, fluff and serve with mint."]),
  ],
  "CHICKEN:WHOLE": (n) => [
    r(`Lemon herb roast ${n}`, 80, [`Whole ${n}`, "2 tbsp oil or butter", "Juice of 1 lemon", "1 tsp black pepper", "1 tsp mixed herbs", "6 cloves garlic", "Salt"], [
      "Rub the chicken inside and out with salt, pepper, herbs, lemon juice and oil. Rest for 30 minutes.",
      "Place the garlic cloves around it in a roasting tray.",
      "Roast at 200 degrees C for 20 minutes, then at 180 degrees C for 40 minutes.",
      "Check that the juices run clear. Rest for 10 minutes before carving."]),
    r(`Slow-cooked ${n} stew`, 60, [`${n}, cut into pieces`, "2 potatoes, cubed", "1 onion, sliced", "1 tsp ginger-garlic paste", "4 cloves, 1 cinnamon stick", "1 tsp pepper", "Salt, oil"], [
      "Brown the chicken pieces in oil and set aside.",
      "Fry the onion with the whole spices, then add the paste.",
      "Return the chicken, add 2 cups of water, salt and pepper.",
      "Simmer for 25 minutes, add the potatoes and cook 15 minutes more."]),
  ],
  "CHICKEN:WHOLE_SKIN_OFF": (n) => BASE_CHICKEN_SKINOFF(n),
  "CHICKEN:CURRY_CUT": (n) => [
    r(`Home-style ${n} curry`, 45, [`${n} curry-cut pieces`, "2 onions, sliced", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "1 tsp turmeric", "2 tsp coriander powder", "1 tsp garam masala", "Salt, oil, coriander leaves"], [
      "Fry the onions until golden. Add the ginger-garlic paste and cook for a minute.",
      "Add the tomatoes and spices and cook until the oil separates.",
      "Add the chicken and brown it for 5 minutes.",
      "Add 1 cup of water, cover and cook for 20 minutes.",
      "Finish with garam masala and coriander. Serve with rice or roti."]),
    r(`One-pot ${n} biryani`, 70, [`${n} curry-cut pieces`, "2 cups basmati rice, soaked", "1 cup yoghurt", "2 onions, fried", "1 tbsp ginger-garlic paste", "1 tbsp biryani masala", "Mint, ghee, salt"], [
      "Marinate the chicken with yoghurt, paste, masala, salt and half the fried onions for 30 minutes.",
      "Boil the rice until 70 percent cooked and drain.",
      "Layer the rice over the chicken with the rest of the onions, mint and ghee.",
      "Seal the pot and cook on low heat for 25 minutes. Rest for 10 minutes, then mix gently."]),
  ],
  "CHICKEN:BONELESS": (n) => [
    r(`Chicken tikka from ${n}`, 35, [`${n}, boneless, cut in chunks`, "1/2 cup thick yoghurt", "1 tbsp ginger-garlic paste", "1 tsp kashmiri chilli powder", "1 tsp garam masala", "1 tbsp lemon juice", "Salt, oil"], [
      "Mix the yoghurt, paste, spices, lemon juice and salt. Coat the chicken and marinate for at least 30 minutes.",
      "Thread onto skewers, or use a hot pan.",
      "Cook on medium-high heat for 10 to 12 minutes, turning, until charred in places and cooked through.",
      "Serve with onions, lemon and mint chutney."]),
    r(`Garlic pepper ${n} stir-fry`, 20, [`${n}, boneless, in strips`, "5 cloves garlic, minced", "1 tsp crushed black pepper", "1 capsicum, sliced", "1 tbsp soy sauce", "1 tbsp oil", "Salt"], [
      "Season the chicken with salt and pepper.",
      "Heat the oil on high heat and cook the chicken for 5 minutes until golden.",
      "Add the garlic and capsicum and toss for 2 minutes.",
      "Add the soy sauce, toss and serve hot with rice."]),
  ],
  "MUTTON:CURRY_CUT": (n) => [
    r(`Pressure-cooker ${n} curry`, 60, [`${n} curry-cut pieces`, "3 onions, sliced", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "1 tsp turmeric", "2 tsp coriander powder", "2 tsp chilli powder", "Garam masala, salt, oil"], [
      "Brown the onions well in oil. Add the ginger-garlic paste and cook for 2 minutes.",
      "Add the mutton and fry for 8 minutes.",
      "Add the tomatoes, spices and salt and cook until the oil separates.",
      "Add 1 cup of water, close the cooker and cook for 5 to 6 whistles.",
      "Open when the pressure drops, simmer to thicken and finish with garam masala."]),
    r(`${n} biryani`, 90, [`${n} curry-cut pieces`, "2 cups basmati rice, soaked", "1 cup yoghurt", "3 onions, fried", "1 tbsp ginger-garlic paste", "2 tbsp biryani masala", "Mint, ghee, salt"], [
      "Marinate the mutton with yoghurt, paste, masala, salt and half the fried onions for 2 hours.",
      "Pressure-cook the mutton for 4 whistles until tender.",
      "Boil the rice until 70 percent cooked and drain.",
      "Layer rice over mutton with the remaining onions, mint and ghee.",
      "Seal and cook on low heat for 25 minutes. Rest for 10 minutes."]),
  ],
  "MUTTON:BONELESS": (n) => [
    r(`Mutton boti kebab from ${n}`, 40, [`${n}, boneless cubes`, "1/2 cup yoghurt", "1 tbsp raw papaya paste", "1 tbsp ginger-garlic paste", "1 tsp garam masala", "1 tsp chilli powder", "Salt, oil"], [
      "Mix the marinade ingredients and coat the mutton. Marinate for at least 2 hours.",
      "Thread onto skewers.",
      "Cook on a hot grill pan or in a 220 degrees C oven for 12 to 15 minutes, turning and basting with oil.",
      "Rest for 3 minutes and serve with onion and lemon."]),
    r(`Mutton pepper fry`, 50, [`${n}, boneless cubes`, "2 onions, sliced", "1 tbsp crushed black pepper", "1 tbsp ginger-garlic paste", "1 tsp turmeric", "Curry leaves, salt, oil"], [
      "Pressure-cook the mutton with salt, turmeric and the paste for 4 whistles.",
      "Fry the onions and curry leaves in oil until golden.",
      "Add the mutton with its stock and cook until the liquid dries.",
      "Add the pepper and fry for 5 minutes until dark and coated."]),
  ],
};

function BASE_CHICKEN_SKINOFF(n: string): Recipe[] {
  return [
    r(`Tandoori-style ${n}`, 60, [`${n}, skinless`, "1 cup thick yoghurt", "1 tbsp ginger-garlic paste", "2 tsp kashmiri chilli powder", "1 tsp garam masala", "Juice of 1 lemon", "Salt, oil"], [
      "Make deep cuts in the chicken so the marinade can reach inside.",
      "Mix the marinade and coat well. Marinate for 4 hours or overnight.",
      "Roast at 220 degrees C for 35 to 40 minutes, turning once and brushing with oil.",
      "Rest for 5 minutes and serve with lemon and onions."]),
    r(`Light ${n} soup`, 45, [`${n}, skinless`, "1 onion, halved", "2 carrots, sliced", "4 cloves garlic", "1 tsp black pepper", "Salt and coriander stems"], [
      "Put everything in a pot with 6 cups of water.",
      "Bring to a boil, skim, then simmer gently for 35 minutes.",
      "Lift out the chicken, shred the meat and return it to the pot.",
      "Season with salt and pepper and serve hot."]),
  ];
}

// Products with a signature dish: the recipes are for that product, whatever its cut.
const BY_SLUG: Record<string, Make> = {
  "hilsa-fish": () => [
    r("Shorshe ilish (hilsa in mustard)", 30, ["Hilsa pieces", "3 tbsp mustard seeds, soaked and ground with 2 green chillies", "1 tsp turmeric", "Mustard oil", "Salt", "Green chillies"], [
      "Marinate the pieces with turmeric and salt for 10 minutes.",
      "Mix the mustard paste with a little water, salt and mustard oil.",
      "Heat mustard oil, add the pieces gently and the mustard mixture with half a cup of water.",
      "Cover and cook on low heat for 10 minutes. Serve with steamed rice."]),
    r("Ilish bhapa (steamed hilsa)", 30, ["Hilsa pieces", "3 tbsp mustard paste", "2 tbsp grated coconut", "1 tsp turmeric", "Mustard oil", "Salt and green chillies"], [
      "Mix the mustard paste, coconut, turmeric, salt and oil.",
      "Coat the pieces and place them in a lidded steel tin with green chillies.",
      "Steam in a pot, or in a pressure cooker without the weight, for 15 to 20 minutes.",
      "Rest for 5 minutes and serve with hot rice."]),
  ],
  "pomfret-fish": (n) => [
    r("Masala fried pomfret", 25, [`Whole ${n}, cleaned and slashed`, "1 tsp chilli powder", "1 tsp turmeric", "1 tsp ginger-garlic paste", "Juice of half a lemon", "Rice flour, salt and oil"], [
      "Rub the pomfret with the spices, paste, lemon juice and salt. Rest for 15 minutes.",
      "Dust with rice flour.",
      "Shallow-fry on medium heat for 4 minutes on each side until golden.",
      "Serve with lemon and sliced onion."]),
    r("Pomfret in coconut curry", 35, [`Whole ${n}, cut in 2 or 3 pieces`, "1 cup coconut milk", "1 onion, sliced", "1 tsp ginger-garlic paste", "1 tsp turmeric", "2 green chillies", "Salt, oil, curry leaves"], [
      "Fry the onion with curry leaves and chillies, then add the paste and turmeric.",
      "Pour in the coconut milk and half a cup of water and heat gently.",
      "Add the fish and simmer for 8 to 10 minutes. Do not boil hard.",
      "Season with salt and serve with rice."]),
  ],
  "seer-fish": () => [
    r("Seer fish tawa fry", 25, ["Seer fish steaks", "2 tsp chilli powder", "1 tsp turmeric", "1 tsp ginger-garlic paste", "Juice of 1 lemon", "Salt and oil"], [
      "Marinate the steaks with the spices, paste, lemon juice and salt for 20 minutes.",
      "Heat a tawa or flat pan with 2 tablespoons of oil.",
      "Fry for 3 to 4 minutes on each side until the crust is deep red and crisp.",
      "Serve with lemon and onion rings."]),
    r("Seer fish curry", 35, ["Seer fish steaks", "1 cup coconut milk or tamarind water", "1 onion, sliced", "1 tomato, chopped", "1 tsp turmeric", "2 tsp chilli powder", "Salt, oil, curry leaves"], [
      "Fry the onion with curry leaves, then add the tomato and spices.",
      "Add the coconut milk or tamarind water with half a cup of water.",
      "Bring to a gentle simmer and add the steaks.",
      "Cook for 8 to 10 minutes and serve with rice."]),
  ],
  "chicken-keema": () => [
    r("Chicken keema matar", 30, ["Chicken keema", "1 cup green peas", "2 onions, chopped", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "2 tsp keema or garam masala", "Salt, oil, coriander"], [
      "Fry the onions until golden, then add the paste and tomatoes.",
      "Add the spices and cook until the oil separates.",
      "Add the keema, breaking up lumps, and cook for 8 minutes.",
      "Add the peas and a splash of water and cook for 8 minutes more. Finish with coriander."]),
    r("Chicken keema cutlets", 35, ["Chicken keema", "1 boiled potato, mashed", "1 onion, finely chopped", "1 tsp garam masala", "2 green chillies", "Breadcrumbs, salt, oil"], [
      "Cook the keema with onion, chillies, garam masala and salt until dry. Cool.",
      "Mix with the mashed potato and shape into patties.",
      "Coat with breadcrumbs.",
      "Shallow-fry for 3 minutes per side until golden."]),
  ],
  "mutton-keema": () => [
    r("Mutton keema with peas", 45, ["Mutton keema", "1 cup green peas", "2 onions, chopped", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "2 tsp keema masala", "Salt, oil"], [
      "Fry the onions until deep golden. Add the paste and tomatoes.",
      "Add the masala and the keema and fry for 10 minutes.",
      "Add half a cup of water, cover and cook for 20 minutes.",
      "Add the peas and cook until the keema is dry and the peas are tender."]),
    r("Mutton shami kebab", 50, ["Mutton keema", "1/2 cup chana dal, soaked", "1 onion", "1 tbsp ginger-garlic paste", "1 tsp garam masala", "Green chillies, salt, oil"], [
      "Pressure-cook the keema, dal, onion, paste, spices and salt with a little water until very soft and dry.",
      "Grind to a coarse paste and cool.",
      "Shape into small patties.",
      "Shallow-fry until browned on both sides."]),
  ],
  "mutton-chops": () => [
    r("Garlic herb grilled mutton chops", 60, ["Mutton chops", "6 cloves garlic, minced", "2 tbsp oil", "1 tsp black pepper", "1 tsp mixed herbs", "Juice of 1 lemon", "Salt"], [
      "Rub the chops with garlic, oil, pepper, herbs, lemon and salt. Rest for 1 hour.",
      "Heat a grill pan until very hot.",
      "Cook for 4 to 5 minutes per side for medium, longer if you like it well done.",
      "Rest for 5 minutes before serving."]),
    r("Mutton chops curry", 75, ["Mutton chops", "2 onions, sliced", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "2 tsp coriander powder", "1 tsp chilli powder", "Garam masala, salt, oil"], [
      "Brown the chops in oil and set aside.",
      "Fry the onions, then add the paste, tomatoes and spices.",
      "Return the chops with 1 cup of water.",
      "Pressure-cook for 4 whistles or simmer for 45 minutes until tender."]),
  ],
  "chicken-wings": () => [
    r("Crispy baked wings", 50, ["Chicken wings", "1 tbsp baking powder", "1 tsp paprika or chilli powder", "1 tsp garlic powder", "1 tbsp oil", "Salt"], [
      "Pat the wings very dry and toss with baking powder, spices, oil and salt.",
      "Arrange on a rack over a tray.",
      "Bake at 220 degrees C for 40 to 45 minutes, turning once, until crisp.",
      "Serve with a dip of your choice."]),
    r("Sticky honey chilli wings", 40, ["Chicken wings", "2 tbsp honey", "1 tbsp soy sauce", "1 tbsp chilli sauce", "3 cloves garlic, minced", "1 tbsp oil", "Salt"], [
      "Roast or air-fry the wings with salt and oil until cooked and golden.",
      "Warm the honey, soy sauce, chilli sauce and garlic in a pan for 2 minutes.",
      "Toss the wings in the glaze until coated.",
      "Serve hot with sesame seeds if you like."]),
  ],
  "chicken-drumsticks": () => [
    r("Tandoori drumsticks", 55, ["Chicken drumsticks", "1 cup thick yoghurt", "1 tbsp ginger-garlic paste", "2 tsp kashmiri chilli powder", "1 tsp garam masala", "Juice of 1 lemon", "Salt, oil"], [
      "Slash the drumsticks and coat with the marinade. Marinate for 3 hours or overnight.",
      "Roast at 220 degrees C for 30 to 35 minutes, turning once.",
      "Brush with oil and grill for 3 more minutes for char.",
      "Serve with lemon and mint chutney."]),
    r("Drumstick curry", 45, ["Chicken drumsticks", "2 onions, sliced", "2 tomatoes, chopped", "1 tbsp ginger-garlic paste", "2 tsp coriander powder", "1 tsp chilli powder", "Salt, oil, coriander"], [
      "Fry the onions until golden. Add the paste, tomatoes and spices.",
      "Cook until the oil separates, then add the drumsticks and brown for 5 minutes.",
      "Add 1 cup of water, cover and simmer for 25 minutes.",
      "Finish with coriander and serve with rice."]),
  ],
};

/** The hand-written pair of recipes for a product cut. Always valid; used when no AI recipe is available. */
export function handWrittenRecipes(slug: string, category: CategoryKey, cut: CutKey, name: string): Recipe[] {
  const n = name.replace(/\s*\(.*?\)\s*/g, "").trim();
  const special = BY_SLUG[slug];
  if (special) return special(n);
  const make = BASE[`${category}:${cut}`] ?? BASE[`${category}:CURRY_CUT`] ?? BASE[`${category}:WHOLE`] ?? BASE["CHICKEN:CURRY_CUT"];
  return make(n);
}
