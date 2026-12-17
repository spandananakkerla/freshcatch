// Jinn's languages and fixed wording (D-115). Customers may write in English, Hindi (Devanagari) or Hinglish (Hindi in
// English letters). With an AI key the model answers in the customer's language; without one, the basic mode
// understands the common Hindi and Hinglish phrases and answers from these templates in the same language.

export type Lang = "en" | "hi" | "hinglish";

const DEVANAGARI = /[ऀ-ॿ]/;
const HINGLISH = /\b(kahan|kaha|kaise|kab|kitna|kitne|kitni|kya|hai|hain|nahi|nahin|mera|meri|mere|aap|aapka|aapke|mujhe|chahiye|bhai|bhaiya|didi|namaste|namaskar|dhanyavad|dhanyawad|shukriya|madad|machhli|machli|murgi|jhinga|kharab|badbu|sada|galat|daam|dam|kimat|kimmat|abhi|aaj|kal|milega|milegi|aayega|aayegi|pahunch\w*|bhejo|bata\w*|karo|kar\s?do|rakho|paisa|wapas|mein|rakha|rakhi|rakhe|tha|thi|raha|rahi|rahe|hoon|liye|wala|wali|ganda|gandi|kharab)\b/i;

export function detectLang(message: string): Lang {
  if (DEVANAGARI.test(message)) return "hi";
  return HINGLISH.test(message) ? "hinglish" : "en";
}

// Hindi and Hinglish words and the English keywords the intent rules already know.
const HINTS: [RegExp, string][] = [
  [/(कहाँ|कहां|\bkahan\b|\bkaha\b)/i, "where is"],
  [/(मेरा ऑर्डर|मेरे ऑर्डर|मेरा आर्डर|\bmera order\b|\bmere order\b)/i, "my order"],
  [/(ऑर्डर|आर्डर)/, "order"],
  [/(कब तक|कब आएगा|कब आयेगा|\bkab\b|\baayega\b|\baayegi\b|\bpahunch\w*)/i, "when will arrive"],
  [/(मछली|मच्छी|\bmachhli\b|\bmachli\b)/i, "fish"],
  [/(चिकन|मुर्गी|मुर्गा|\bmurgi\b|\bmurga\b)/i, "chicken"],
  [/(मटन|बकरा|\bbakra\b)/i, "mutton"],
  [/(झींगा|झिंगा|\bjhinga\b)/i, "prawns"],
  [/(उपलब्ध|मिलेगा|मिलेगी|\bmilega\b|\bmilegi\b|\bhai kya\b|\bavailable hai\b)/i, "available in stock"],
  [/(कीमत|दाम|कितना|कितने|कितनी|\bkimat\b|\bkimmat\b|\bdaam\b|\bkitna\b|\bkitne\b|\bkitni\b)/i, "price how much"],
  [/(डिलीवरी|डिलिवरी|पहुँच|\bdelivery\b)/i, "delivery"],
  [/(स्लॉट|\bslot\b)/i, "slot"],
  [/(रद्द|कैंसल|\bcancel\b|\bradd\b)/i, "cancel"],
  [/(पैसे वापस|रिफंड|\bpaise wapas\b|\bwapas\b)/i, "refund"],
  [/(खराब|बदबू|सड़ा|सड़ी|बासी|\bkharab\b|\bbadbu\b|\bsada\b|\bbasi\b|\bgalat\b)/i, "bad smell stale wrong"],
  [/(कम था|कम है|\bkam\b)/i, "short"],
  [/(मदद|सहायता|\bmadad\b|\bsahayata\b)/i, "help"],
  [/(इंसान से|व्यक्ति से|\binsaan se\b|\bkisi se baat\b)/i, "talk to someone"],
  [/(भुगतान|पेमेंट|\bpayment\b)/i, "payment"],
  [/(खाता|अकाउंट|\baccount\b)/i, "account"],
];

/** The message with English keywords added for the Hindi and Hinglish words in it, so one set of rules can understand it. */
export function withEnglishHints(message: string): string {
  const extra = HINTS.filter(([re]) => re.test(message)).map(([, en]) => en);
  return extra.length ? `${message} ${extra.join(" ")}` : message;
}

export const GREETING_WORDS = /^\s*(hi|hello|hey|namaste|namaskar|pranam|good (morning|afternoon|evening)|hola|नमस्ते|नमस्कार|हैलो|हेलो|प्रणाम|kaise ho|कैसे हो)[\s!.?,।]*$/i;
export const THANKS_WORDS = /^\s*(thanks|thank you|thx|ok thanks|great thanks|cheers|dhanyavad|dhanyawad|shukriya|bahut shukriya|धन्यवाद|शुक्रिया)[\s!.?,।]*$/i;

type T = {
  greeting: (name: string | null) => string;
  thanks: string;
  refusal: string;
  login: string;
  escalate: (ticket: number | null) => string;
  complaintSorry: string;
  complaint: (orderId: number | undefined, ticket: number, unwell: boolean) => string;
  orderNone: (orderId: number | undefined) => string;
  order: (title: string, status: string, slot: string, id: string) => string;
  stockTail: string;
  catIntro: (body: string) => string;
  catOpen: string;
  liveSlots: (store: string) => string;
  recipeIntro: string;
  recipeOpen: string;
  noRecipe: string;
  noProduct: string;
  stockNoLocation: string;
  alsoLike: string;
  chatOpener: string;
};

const TEXT: Record<Lang, T> = {
  en: {
    greeting: (n) => `Hello${n ? `, ${n}` : ""}! It's lovely to hear from you. I'm Jinn, FreshCatch's support assistant. I can check today's stock, explain delivery slots and payments, look up your orders, suggest recipes, and pass any problem to our support team. How can I help you today?`,
    thanks: "You're most welcome! It's a pleasure to help. Is there anything else I can do for you?",
    refusal: "I'm sorry, I'm not able to help with that one. I can only help with FreshCatch: products and stock, delivery, payments, recipes, your orders and any problems with the site. Is there something about your order or our products I can help with?",
    login: "I'd be glad to help. Please log in so I can look at your orders or pass this to our support team. You can still ask me about products, stock, delivery and payments.",
    escalate: (t) => t
      ? `I'm sorry I couldn't fully help with that. I've shared the details with our support team and a support agent will connect with you soon. Your ticket number is [TKT-${t}].`
      : "I'm sorry I couldn't fully help with that. Please log in so I can share the details with our support team and they can connect with you soon.",
    complaintSorry: "I'm sorry to hear that.",
    complaint: (o, t, u) => `I'm really sorry about that, and thank you for telling us. I've noted it${o ? ` for order #${o}` : ""} and passed it to our support team, who will review it and contact you. Your ticket number is [TKT-${t}].${u ? " If you are unwell, please speak to a doctor. I can't give medical advice." : ""} Is there anything else I can add to help them?`,
    orderNone: (o) => o ? `Order #${o} isn't on your account, so I can't share anything about it. I can only look up your own orders. Please check the number, or look at your orders page.` : "I couldn't find any orders on your account yet. Once you place one, I can track it for you.",
    order: (title, status, slot, id) => `${title} is ${status.toLowerCase()}, with delivery in the ${slot} slot. Every step is on the order page [${id}]. Is there anything else you need for this order?`,
    stockTail: "You can pick a cut and weight on each product page.",
    catIntro: (b) => `We have ${b}:`,
    catOpen: "To see them all together, with photos and cuts, open the card below.",
    liveSlots: (s) => `Right now${s ? ` at ${s}` : ""}:`,
    recipeIntro: "Here are some recipe ideas, made with products that are in stock today:",
    noRecipe: "That sounds delicious, but I can only share recipe ideas for what FreshCatch sells: fresh fish, prawns, chicken and mutton. Tell me which of those you have in mind, for example \"chicken recipes\" or \"fish recipes\", and I will suggest a few ideas for it.",
    recipeOpen: "Open a card below to go straight to the recipes, with the steps and ingredients, on that product's page.",
    noProduct: "I'm sorry, I couldn't find that among FreshCatch's products. We sell fresh fish, prawns, chicken and mutton. You can browse them all on the products page, or tell me which one you are looking for.",
    stockNoLocation: " Set your location first so I can show today's stock.",
    alsoLike: "You may also like:",
    chatOpener: "",
  },
  hinglish: {
    greeting: (n) => `Namaste${n ? `, ${n}` : ""}! Aapse baat karke accha laga. Main Jinn hoon, FreshCatch ka support assistant. Main aaj ka stock bata sakta hoon, delivery slot aur payment samjha sakta hoon, aapke orders dekh sakta hoon, recipe suggest kar sakta hoon, aur koi bhi problem support team tak pahuncha sakta hoon. Aaj main aapki kaise madad karoon?`,
    thanks: "Aapka bahut shukriya! Madad karke accha laga. Kya main aur kuch kar sakta hoon?",
    refusal: "Maaf kijiye, main isme madad nahi kar sakta. Main sirf FreshCatch ke baare mein madad kar sakta hoon: products aur stock, delivery, payment, recipes, aapke orders aur site ki problems. Kya aapke order ya products ke baare mein kuch poochna hai?",
    login: "Zaroor madad karunga. Kripya log in kar lijiye taaki main aapke orders dekh sakoon ya support team tak baat pahuncha sakoon. Products, stock, delivery aur payment ke baare mein aap abhi bhi puch sakte hain.",
    escalate: (t) => t
      ? `Maaf kijiye, main isme poori madad nahi kar paya. Maine details support team ko bhej di hain aur ek support agent jaldi aapse sampark karega. Aapka ticket number [TKT-${t}] hai.`
      : "Maaf kijiye, main isme poori madad nahi kar paya. Kripya log in kar lijiye taaki main details support team ko bhej sakoon aur woh jaldi aapse sampark kar sakein.",
    complaintSorry: "Yeh sunkar mujhe bahut afsos hai.",
    complaint: (o, t, u) => `Mujhe iske liye sach mein bahut afsos hai, aur humein batane ke liye shukriya. Maine ise${o ? ` order #${o} ke liye` : ""} note kar liya hai aur support team ko bhej diya hai, woh ise dekhkar aapse sampark karenge. Aapka ticket number [TKT-${t}] hai.${u ? " Agar aapki tabiyat theek nahi hai, to kripya doctor se milein. Main medical salah nahi de sakta." : ""} Kya main unki madad ke liye kuch aur jod sakta hoon?`,
    orderNone: (o) => o ? `Order #${o} aapke account par nahi hai, isliye main uske baare mein kuch nahi bata sakta. Main sirf aapke apne orders dekh sakta hoon. Kripya number check kijiye, ya orders page dekhiye.` : "Aapke account par abhi koi order nahi mila. Order karne ke baad main use track kar dunga.",
    order: (title, status, slot, id) => `${title} ka status: ${status}, delivery ${slot} slot mein. Har step order page par dekh sakte hain [${id}]. Is order ke liye aur kuch chahiye?`,
    stockTail: "Har product page par aap cut aur weight chun sakte hain.",
    catIntro: (b) => `Humare paas ${b} hain:`,
    catOpen: "Photos aur cuts ke saath sab ek saath dekhne ke liye neeche wala card kholiye.",
    liveSlots: (s) => `Abhi${s ? ` ${s} mein` : ""}:`,
    recipeIntro: "Aaj stock mein jo products hain unse bani kuch recipe ideas:",
    noRecipe: "Sunne mein mazedaar lag raha hai, lekin main sirf unhi cheezon ki recipe bata sakta hoon jo FreshCatch bechta hai: fresh machhli, jhinga, chicken aur mutton. Bataiye inmein se kiski recipe chahiye, jaise \"chicken recipe\" ya \"fish recipe\", aur main uske liye kuch ideas bataunga.",
    recipeOpen: "Neeche ke source par click karke us product ke page par recipes, ingredients aur steps dekhiye.",
    noProduct: "Maaf kijiye, mujhe yeh FreshCatch ke products mein nahi mila. Hum fresh machhli, jhinga, chicken aur mutton bechte hain. Products page par sab dekh sakte hain, ya bataiye aap kya dhoondh rahe hain.",
    stockNoLocation: " Pehle apni location set kijiye taaki main aaj ka stock dikha sakoon.",
    alsoLike: "Yeh bhi dekhiye:",
    chatOpener: "",
  },
  hi: {
    greeting: (n) => `नमस्ते${n ? `, ${n}` : ""}! आपसे बात करके अच्छा लगा। मैं जिन्न हूँ, FreshCatch का सहायक। मैं आज का स्टॉक बता सकता हूँ, डिलीवरी स्लॉट और भुगतान समझा सकता हूँ, आपके ऑर्डर देख सकता हूँ, रेसिपी सुझा सकता हूँ और कोई भी समस्या हमारी सपोर्ट टीम तक पहुँचा सकता हूँ। आज मैं आपकी कैसे मदद करूँ?`,
    thanks: "आपका बहुत धन्यवाद! आपकी मदद करके अच्छा लगा। क्या मैं और कुछ कर सकता हूँ?",
    refusal: "क्षमा करें, मैं इसमें मदद नहीं कर सकता। मैं केवल FreshCatch के बारे में मदद कर सकता हूँ: प्रोडक्ट और स्टॉक, डिलीवरी, भुगतान, रेसिपी, आपके ऑर्डर और साइट की समस्याएँ। क्या आपके ऑर्डर या प्रोडक्ट के बारे में कुछ पूछना है?",
    login: "मुझे मदद करके खुशी होगी। कृपया लॉग इन करें ताकि मैं आपके ऑर्डर देख सकूँ या बात सपोर्ट टीम तक पहुँचा सकूँ। प्रोडक्ट, स्टॉक, डिलीवरी और भुगतान के बारे में आप अभी भी पूछ सकते हैं।",
    escalate: (t) => t
      ? `क्षमा करें, मैं इसमें पूरी मदद नहीं कर सका। मैंने जानकारी सपोर्ट टीम को भेज दी है और एक सपोर्ट एजेंट जल्द आपसे संपर्क करेगा। आपका टिकट नंबर [TKT-${t}] है।`
      : "क्षमा करें, मैं इसमें पूरी मदद नहीं कर सका। कृपया लॉग इन करें ताकि मैं जानकारी सपोर्ट टीम को भेज सकूँ और वे जल्द आपसे संपर्क करें।",
    complaintSorry: "यह सुनकर मुझे बहुत खेद है।",
    complaint: (o, t, u) => `इसके लिए मुझे सचमुच बहुत खेद है, और हमें बताने के लिए धन्यवाद। मैंने इसे${o ? ` ऑर्डर #${o} के लिए` : ""} दर्ज कर लिया है और सपोर्ट टीम को भेज दिया है, वे इसे देखकर आपसे संपर्क करेंगे। आपका टिकट नंबर [TKT-${t}] है।${u ? " अगर आपकी तबीयत ठीक नहीं है, तो कृपया डॉक्टर से मिलें। मैं चिकित्सा सलाह नहीं दे सकता।" : ""} क्या मैं उनकी मदद के लिए कुछ और जोड़ सकता हूँ?`,
    orderNone: (o) => o ? `ऑर्डर #${o} आपके खाते में नहीं है, इसलिए मैं उसके बारे में कुछ नहीं बता सकता। मैं केवल आपके अपने ऑर्डर देख सकता हूँ। कृपया नंबर जाँचें, या ऑर्डर पेज देखें।` : "आपके खाते में अभी कोई ऑर्डर नहीं मिला। ऑर्डर करने के बाद मैं उसे ट्रैक कर दूँगा।",
    order: (title, status, slot, id) => `${title} की स्थिति: ${status}, डिलीवरी ${slot} स्लॉट में। हर चरण ऑर्डर पेज पर देखें [${id}]। क्या इस ऑर्डर के लिए और कुछ चाहिए?`,
    stockTail: "हर प्रोडक्ट पेज पर आप कट और वज़न चुन सकते हैं।",
    catIntro: (b) => `हमारे पास ${b} हैं:`,
    catOpen: "फ़ोटो और कट के साथ सब एक साथ देखने के लिए नीचे का कार्ड खोलें।",
    liveSlots: (s) => `अभी${s ? ` ${s} में` : ""}:`,
    recipeIntro: "आज स्टॉक में मौजूद प्रोडक्ट से बनी कुछ रेसिपी:",
    noRecipe: "सुनने में स्वादिष्ट लग रहा है, लेकिन मैं केवल उन्हीं चीज़ों की रेसिपी बता सकता हूँ जो FreshCatch बेचता है: ताज़ी मछली, झींगा, चिकन और मटन। बताइए इनमें से किसकी रेसिपी चाहिए, जैसे \"चिकन रेसिपी\" या \"फिश रेसिपी\", और मैं आज स्टॉक में जो है उससे बनी कुछ रेसिपी बताऊँगा।",
    recipeOpen: "नीचे के स्रोत पर क्लिक करके उस प्रोडक्ट के पेज पर रेसिपी, सामग्री और विधि देखें।",
    noProduct: "क्षमा करें, यह मुझे FreshCatch के प्रोडक्ट में नहीं मिला। हम ताज़ी मछली, झींगा, चिकन और मटन बेचते हैं। आप प्रोडक्ट पेज पर सब देख सकते हैं, या बताइए आप क्या ढूँढ रहे हैं।",
    stockNoLocation: " पहले अपनी लोकेशन सेट करें ताकि मैं आज का स्टॉक दिखा सकूँ।",
    alsoLike: "यह भी देखें:",
    chatOpener: "",
  },
};

export const jinnText = (lang: Lang): T => TEXT[lang];

/**
 * The language to reply in (D-166): the language of the customer's latest message. A message with no clear language of
 * its own (one or two words such as "ok", "250", "thanks") keeps the language of their previous message.
 */
export function replyLang(message: string, earlierCustomerMessages: string[] = []): Lang {
  const own = detectLang(message);
  if (own !== "en") return own;
  const words = message.trim().split(/\s+/).filter(Boolean).length;
  if (words > 2) return "en";
  for (let i = earlierCustomerMessages.length - 1; i >= 0; i--) return detectLang(earlierCustomerMessages[i]);
  return "en";
}

/** Does a drafted reply use the language and script the customer wrote in? Short replies and ids are not judged. */
export function replyMatchesLang(reply: string, lang: Lang): boolean {
  const text = reply.replace(/\[[A-Z]+-\d+\]/g, " ");
  const devanagari = (text.match(/[ऀ-ॿ]/g) ?? []).length;
  if (lang === "hi") return text.length < 25 || devanagari >= 5;
  if (devanagari > 0) return false; // English and Hinglish are written in Latin letters
  if (lang === "en") return new Set((text.match(new RegExp(HINGLISH.source, "gi")) ?? []).map((w) => w.toLowerCase())).size < 2;
  return true;
}

/** What to tell the AI about the language, added to its instructions. */
export const LANGUAGE_RULE = "LANGUAGE\n- Customers write in English, Hindi (Devanagari) or Hinglish (Hindi in English letters). Reply in the same language and script the customer used in their latest message. Keep source ids like [FAQ-12] exactly as they are. Product names and prices stay as they are.";
