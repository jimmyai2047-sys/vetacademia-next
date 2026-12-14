// Chrome strings for the site-wide EN/हिंदी switcher (ICAR's Language control).
//
// Scope: utility bar + footer — the institutional chrome built in the ICAR
// phase. Exam-prep content, DB rows and the Navbar's dropdown copy stay
// English by design (same stance as the Animal Owner section's i18n note in
// farmer-languages.ts). Everything is a flat key: English is the source of
// truth in the components, Hindi overrides live here, and any key missing
// from `hi` falls back to English automatically.

import type { SiteLang } from "./site-languages";

export type SiteDict = {
  // — utility bar —
  siteUtilities: string;
  skipToContent: string;
  accessibility: string;
  textSmaller: string;
  textReset: string;
  textBigger: string;
  languageLabel: string;
  followOn: string;

  // — footer —
  footerTagline: string;
  footerDesc: string;
  footerHours: string;
  footerConnect: string;
  colProgrammes: string;
  colStudy: string;
  colCommunity: string;
  colUseful: string;
  copyright: (year: number) => string;
  allSystems: string;
  photoCredit: string;
};

const en: SiteDict = {
  siteUtilities: "Site utilities",
  skipToContent: "Skip to Main Content",
  accessibility: "Accessibility",
  textSmaller: "Decrease text size",
  textReset: "Reset text size",
  textBigger: "Increase text size",
  languageLabel: "Language",
  followOn: "Follow us on",

  footerTagline: "Veterinary Education & Exam Preparation",
  footerDesc:
    "Diploma (AHDP + 9 tracks), B.V.Sc & A.H., M.V.Sc and Ph.D. study material, mock tests and live classes — built for veterinary students across India.",
  footerHours: "India • Mon–Sat, 10 AM–6 PM IST",
  footerConnect: "Connect with us",
  colProgrammes: "Programmes",
  colStudy: "Study & Examinations",
  colCommunity: "Community & Support",
  colUseful: "Useful Links",
  // Year is passed at render so the copyright rolls over automatically
  // (2026 → 2027) — never hardcode it. "founded 2018" is history, stays fixed.
  copyright: (y: number) => `© ${y} VetAcademia — founded 2018, serving students since 2020.`,
  allSystems: "All systems operational • Made in India",
  photoCredit:
    "Photos: Unsplash & Wikimedia Commons contributors • Institutional logos belong to their respective organisations",
};

const hi: Partial<SiteDict> = {
  siteUtilities: "साइट उपयोगिताएं",
  skipToContent: "मुख्य सामग्री पर जाएं",
  accessibility: "सुलभता",
  textSmaller: "अक्षर छोटे करें",
  textReset: "अक्षर सामान्य करें",
  textBigger: "अक्षर बड़े करें",
  languageLabel: "भाषा",
  followOn: "हमें फॉलो करें",

  footerTagline: "पशु चिकित्सा शिक्षा एवं परीक्षा तैयारी",
  footerDesc:
    "डिप्लोमा (AHDP + 9 ट्रैक), B.V.Sc & A.H., M.V.Sc और Ph.D की अध्ययन सामग्री, मॉक टेस्ट और लाइव कक्षाएं — भारत भर के पशु चिकित्सा विद्यार्थियों के लिए।",
  footerHours: "भारत • सोम–शनि, सुबह 10 – शाम 6 बजे (IST)",
  footerConnect: "हमसे जुड़ें",
  colProgrammes: "पाठ्यक्रम",
  colStudy: "अध्ययन एवं परीक्षाएं",
  colCommunity: "समुदाय एवं सहायता",
  colUseful: "उपयोगी लिंक",
  copyright: (y: number) => `© ${y} VetAcademia — 2018 में स्थापित, 2020 से विद्यार्थियों की सेवा में।`,
  allSystems: "सभी सिस्टम सामान्य • भारत में निर्मित",
  photoCredit:
    "फोटो: Unsplash और Wikimedia Commons योगदानकर्ता • संस्थागत लोगो उनके संबंधित संस्थाओं के हैं",
};

/**
 * Footer link labels by href — Hindi only. English keeps the source names in
 * footer.tsx so hrefs and labels stay single-sourced; a missing href simply
 * falls back to the English label.
 */
export const FOOTER_LINK_HI: Record<string, string> = {
  "/diplomas": "डिप्लोमा बास्केट (10 राज्य)",
  "/books": "पुस्तकें",
  "/live-classes": "लाइव कक्षाएं",
  "/events": "इवेंट कैलेंडर",
  "/examinations": "परीक्षाएं",
  "/catalog": "कैटलॉग",
  "/prepare": "तैयारी हब",
  "/mock-tests": "मॉक टेस्ट",
  "/study-materials": "अध्ययन सामग्री",
  "/papers": "पिछले वर्ष के प्रश्नपत्र",
  "/flashcards": "फ्लैशकार्ड",
  "/drug-guide": "दवा गाइड",
  "/community": "समुदाय",
  "/blog": "ब्लॉग",
  "/gallery": "मीडिया गैलरी",
  "/testimonials": "सफलता की कहानियां",
  "/experts": "विशेषज्ञ परामर्श",
  "/vets": "पशु चिकित्सा संदर्भ गाइड",
  "/saved": "सहेजी गई चीजें",
  "/demo": "मुफ्त डेमो और प्रीव्यू",
  "/about": "हमारे बारे में",
  "/admission": "प्रवेश फॉर्म",
  "/pricing": "मूल्य निर्धारण",
  "/advisory": "सलाह",
  "/farmers": "किसान कोना",
  "/help": "सहायता केंद्र",
  "/faqs": "अक्सर पूछे जाने वाले प्रश्न",
  "/contact": "संपर्क करें",
  "/privacy": "गोपनीयता नीति",
  "/terms": "सेवा की शर्तें",
  "/refund-policy": "रिफंड नीति",
};

export function getSiteDict(lang: SiteLang): SiteDict {
  return lang === "hi" ? { ...en, ...hi } : en;
}
