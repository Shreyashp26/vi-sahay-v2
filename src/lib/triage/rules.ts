import {
  type DisasterType,
  type Need,
  type TriageCore,
  type TriageResult,
} from "./schema";
import { TIPS } from "./tips";

/**
 * Offline triage: keyword rules for English, Hindi and Marathi (Devanagari
 * and romanised). Works with no API key and no network, so the app always
 * has a fallback when the AI provider is missing or fails.
 */

const TYPE_WORDS: Record<Exclude<DisasterType, "other">, string[]> = {
  flood: [
    "flood", "flooded", "flooding", "water level", "water entered", "water is rising", "rising water", "waterlogged", "overflow", "dam", "drowning", "submerged", "washed away",
    "baadh", "badh", "paani bhar", "pani bhar", "pani ghus", "paani ghus", "paani shirle", "pani shirle", "heavy rain", "pur ", "purat", "bhar gaya",
    "बाढ़", "बाढ", "पानी भर", "पानी घुस", "डूब", "पूर", "पाणी भरल", "पाणी शिरल", "पाणी वाढ",
  ],
  earthquake: [
    "earthquake", "quake", "tremor", "building collapsed", "collapsed building", "aftershock", "shaking", "rubble", "buildings fell",
    "bhukamp", "bhookamp", "zalzala", "bhukanp", "dharti hil", "bhuikamp",
    "भूकंप", "भूकम्प", "जलजला", "धरती हिल", "भूकंपाचे", "मलबा", "मलब्या", "ढिगारा",
  ],
  fire: [
    "fire", "burning", "smoke", "blaze", "flames", "wildfire", "explosion", "gas leak", "short circuit",
    "aag", "aaag", "dhuan", "dhuaan", "aag lag", "aag lagli", "aag lagi", "jal raha", "jal rahi", "dhur",
    "आग", "धुआं", "धुआँ", "जल रहा", "जल रही", "आगीत", "आग लागली", "धूर", "स्फोट", "विस्फोट",
  ],
  cyclone: [
    "cyclone", "storm", "hurricane", "typhoon", "strong winds", "gale", "tornado", "lightning", "roof blown", "trees fell",
    "toofan", "tufan", "chakrivaat", "chakravaat", "andhi", "aandhi", "vadal",
    "तूफान", "तूफ़ान", "चक्रीवादळ", "चक्रवात", "आंधी", "वादळ", "वीज कोसळ", "बिजली गिर",
  ],
  landslide: [
    "landslide", "mudslide", "land slide", "rockfall", "rocks fell", "hill collapsed", "slope", "road blocked by mud", "debris from hill",
    "bhuskhalan", "bhooskhalan", "dari kosal", "pahad gir", "pahad se patthar", "mitti dhas", "mati dhas",
    "भूस्खलन", "दरड", "पहाड़ गिर", "पहाड गिर", "मिट्टी धंस", "माती ढासळ", "भूसख्खलन",
  ],
  medical: [
    "injured", "injury", "bleeding", "unconscious", "not breathing", "heart attack", "fracture", "broken leg", "broken arm", "wounded", "pregnant", "labour", "fainted", "snake bite", "burn injury",
    "ghayal", "zakhmi", "khoon", "behosh", "saans nahi", "dil ka daura", "haddi toot", "jakhmi", "rakta", "bhaan nahi", "garbhvati", "tras hot", "doctor pahije", "doctor chahiye",
    "घायल", "खून", "बेहोश", "सांस नहीं", "दिल का दौरा", "हड्डी टूट", "जखमी", "रक्त", "बेशुद्ध", "श्वास", "गर्भवती",
  ],
};

/** Each tuple is [phrase list, weight added to urgency score]. */
const CRITICAL_WORDS = [
  "trapped", "stuck inside", "under the rubble", "under rubble", "not breathing", "unconscious", "drowning", "cannot breathe", "can't breathe", "heavy bleeding", "bleeding heavily", "heart attack", "children are trapped", "no one can get out", "swept away", "on the roof", "on roof", "collapsed on",
  "fas gaye", "fase hue", "fasa hua", "fasi hui", "dab gaye", "daba hua", "behosh", "saans nahi", "dub raha", "dub rahe", "doob raha", "adakle", "adkale", "adakla", "adakli", "dabla", "dablo", "chhat par", "chhatavar", "gharat paani",
  "फंस", "फँस", "अटक", "अडकल", "मलबे के नीचे", "मलब्याखाली", "बेहोश", "बेशुद्ध", "सांस नहीं", "डूब रहा", "डूब रहे", "बुडत", "छत पर", "छतावर",
];
const HIGH_WORDS = [
  "injured", "bleeding", "fire", "collapsed", "rising", "help", "urgent", "emergency", "please", "elderly", "children", "kids", "baby", "pregnant", "waist", "neck deep", "no food", "no water", "no electricity",
  "madad", "bachao", "jaldi", "ghayal", "bachche", "bache", "buzurg", "mulle", "mulan", "vruddh", "garbhvati", "tatkal", "lavkar",
  "मदद", "बचाओ", "जल्दी", "घायल", "बच्चे", "बुजुर्ग", "मुले", "वृद्ध", "तातडीने", "लवकर", "मदत", "वाचवा",
];
const LOW_WORDS = [
  "no one is hurt", "nobody is hurt", "no injuries", "everyone is safe", "safe but", "only need", "just need", "minor", "small", "warning", "heavy rain", "road blocked", "power cut", "no damage",
  "koi ghayal nahi", "sab surakshit", "sab theek", "halka", "chhota", "koni jakhmi nahi", "sarv surakshit", "halka",
  "कोई घायल नहीं", "सब सुरक्षित", "सब ठीक", "हल्का", "कोणी जखमी नाही", "सर्व सुरक्षित",
];

const NEED_WORDS: Record<Need, string[]> = {
  rescue: [
    "trapped", "stuck", "rescue", "boat", "rope", "evacuate", "evacuation", "under rubble", "under the rubble", "on the roof", "swept away", "cannot get out", "no way out",
    "fas gaye", "fase hue", "fasa hua", "bachao", "nikalo", "naav", "boat chahiye", "adakle", "vachva", "vachwa",
    "फंस", "फँस", "बचाओ", "निकालो", "नाव", "अडकल", "वाचवा", "बुडत",
  ],
  medical: [
    "injured", "bleeding", "unconscious", "not breathing", "heart attack", "fracture", "broken", "ambulance", "doctor", "medicine", "insulin", "pregnant", "wounded", "burns", "oxygen",
    "ghayal", "zakhmi", "khoon", "behosh", "dawai", "davai", "doctor chahiye", "jakhmi", "aushadh", "rugnavahika",
    "घायल", "खून", "बेहोश", "दवा", "दवाई", "जखमी", "औषध", "रुग्णवाहिका", "बेशुद्ध", "गर्भवती",
  ],
  food_water: [
    "food", "water", "hungry", "starving", "drinking water", "milk", "baby food", "no food", "no water", "ration",
    "khana", "paani nahi", "pani nahi", "bhookh", "bhuk", "dudh", "ann", "jevan", "jevan nahi", "pinyache pani",
    "खाना", "भूख", "पीने का पानी", "पानी नहीं", "दूध", "अन्न", "जेवण", "पिण्याचे पाणी", "भुकेले",
  ],
  shelter: [
    "shelter", "homeless", "home destroyed", "house collapsed", "house damaged", "nowhere to go", "tent", "blanket", "roof collapsed", "need a place to stay", "relief camp",
    "ghar gir", "ghar toot", "ghar nahi", "aashray", "ghar padla", "nivara", "ghar bah",
    "घर गिर", "घर टूट", "घर नहीं", "आश्रय", "घर पडल", "निवारा", "तंबू", "कंबल",
  ],
};

const DEVANAGARI = /[\u0900-\u097F]/g;
const MARATHI_MARKERS = [
  "आहे", "आहेत", "झाल", "आम्ही", "मदत", "पाणी", "वाचवा", "अडकल", "येथे", "आमच", "नाही", "लागली", "आगीत",
  "aahe", "ahet", "amhi", "madat", "paani", "zhal", "zhala", "zhali", "adakle", "kuthe", "nahi", "lagli", "karun", "mala", "aamhi", "aamcha", "amchya",
];
const HINDI_ROMAN = [
  "hai", "hain", "hum", "mein", "mai ", "madad", "bachao", "ghar", "paani", "pani", "gaye", "gaya", "gayi", "kripya", "bahut", "jaldi", "nahi", "raha", "rahi", "rahe", "yahan", "aur ", "se ", "ko ", "ki ", "ka ", "ke ",
];

function norm(text: string): string {
  return ` ${text.toLowerCase().replace(/\s+/g, " ")} `;
}

function hits(text: string, words: string[]): number {
  let n = 0;
  for (const w of words) if (text.includes(w.toLowerCase())) n += 1;
  return n;
}

export function detectLanguage(raw: string): "en" | "hi" | "mr" {
  const text = norm(raw);
  const dev = (raw.match(DEVANAGARI) ?? []).length;
  if (dev > 2) {
    const mr = hits(text, MARATHI_MARKERS.filter((w) => /[\u0900-\u097F]/.test(w)));
    // Hindi uses है/हैं/में; Marathi uses आहे/आहेत/मध्ये. Prefer clear markers.
    const hiClear = /(है|हैं|में|रहा|रही|रहे|गया|गए|गई)/.test(raw);
    if (mr > 0 && !(hiClear && mr < 2)) return "mr";
    return hiClear ? "hi" : mr > 0 ? "mr" : "hi";
  }
  const mr = hits(text, MARATHI_MARKERS.filter((w) => !/[\u0900-\u097F]/.test(w)));
  const hi = hits(text, HINDI_ROMAN);
  if (mr >= 2 && mr >= hi) return "mr";
  if (hi >= 2) return "hi";
  return "en";
}

const DIGITS: Record<string, string> = {
  "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9",
};
const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, fifty: 50,
  ek: 1, do: 2, teen: 3, char: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
};
const PEOPLE_UNITS =
  "people|persons|person|members|family members|children|kids|child|villagers|students|workers|elderly|men|women|injured|log|logon|lok|loka|bachche|bache|mulan|mule|vyakti|insaan|लोग|लोक|बच्चे|मुले|व्यक्ती|जण|सदस्य";

/** Pull a head-count out of the text, or null if none is stated. */
export function extractPeople(raw: string): number | null {
  const text = raw
    .toLowerCase()
    .replace(/[०-९]/g, (d) => DIGITS[d] ?? d);
  const re = new RegExp(`(\\d{1,5}|${Object.keys(WORD_NUMBERS).join("|")})\\s*(?:${PEOPLE_UNITS})`, "u");
  const m = text.match(re);
  if (m) {
    const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : WORD_NUMBERS[m[1]];
    if (n >= 1 && n <= 100000) return n;
  }
  const rev = text.match(/(?:family of|group of|total of|around|about)\s+(\d{1,4})\b/);
  if (rev) return parseInt(rev[1], 10);
  if (/\b(a|one) (child|baby|man|woman|person|girl|boy)\b/.test(text)) return 1;
  return null;
}

function clean(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

function makeSummary(type: DisasterType, urgency: number, people: number | null, raw: string): string {
  const label: Record<DisasterType, string> = {
    flood: "Flood", earthquake: "Earthquake", fire: "Fire", cyclone: "Storm or cyclone",
    landslide: "Landslide", medical: "Medical emergency", other: "Emergency",
  };
  const urg = ["", "low", "medium", "high", "critical"][urgency];
  const who = people ? `, about ${people} people` : "";
  const first = clean(raw).slice(0, 140);
  return `${label[type]} reported (${urg} urgency${who}). "${first}${raw.length > 140 ? "…" : ""}"`.slice(0, 280);
}

export function triageByRules(rawInput: string): TriageResult {
  const raw = rawInput.slice(0, 1000);
  const text = norm(raw);
  const language = detectLanguage(raw);

  // 1. disaster type: the type with most keyword hits wins; ties favour the
  //    more specific hazard over "medical".
  const order: Array<Exclude<DisasterType, "other">> = ["earthquake", "landslide", "cyclone", "fire", "flood", "medical"];
  let type: DisasterType = "other";
  let best = 0;
  for (const t of order) {
    const score = hits(text, TYPE_WORDS[t]);
    if (score > best) {
      best = score;
      type = t;
    }
  }

  // 2. needs
  const needs = (Object.keys(NEED_WORDS) as Need[]).filter((n) => hits(text, NEED_WORDS[n]) > 0);
  if (type === "medical" && !needs.includes("medical")) needs.push("medical");

  // 3. urgency
  const people = extractPeople(raw);
  let score = 1;
  const critical = hits(text, CRITICAL_WORDS);
  const high = hits(text, HIGH_WORDS);
  const low = hits(text, LOW_WORDS);
  if (critical > 0) score = 4;
  else if (high >= 2 || (high >= 1 && best > 0)) score = 3;
  else if (best > 0 || needs.length > 0) score = 2;
  if (low > 0 && critical === 0) score = Math.max(1, score - 1);
  if (low > 0 && critical === 0 && high < 2 && !needs.includes("rescue") && !needs.includes("medical")) score = Math.min(score, 2);
  if (people && people >= 5 && score < 4 && score >= 3 && needs.includes("rescue")) score = 4;

  const core: TriageCore = {
    disaster_type: type,
    urgency: score,
    people_affected: people,
    needs,
    language,
    summary: makeSummary(type, score, people, raw),
  };
  return { ...core, safety_tips: TIPS[type], source: "rules" };
}
