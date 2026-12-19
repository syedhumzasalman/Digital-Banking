import { CATEGORIES, COMPLAINT_TYPES, PRIORITIES } from "../Utilities/constants.js";

// ---------- Rule based fallback (works with no API key) ----------

const CATEGORY_KEYWORDS = {
    "Card Fraud": ["card", "debit", "credit", "visa", "mastercard", "unionpay", "paypak", "pos", "swipe", "cloned", "skimm", "cvv", "pin"],
    ATM: ["atm", "cash machine", "cash not dispensed", "dispense", "withdraw", "machine"],
    "Online Banking": ["online", "internet banking", "mobile app", "app", "raast", "ibft", "transfer", "login", "password", "net banking", "wallet", "1link", "qr"],
    KYC: ["kyc", "cnic", "biometric", "verification", "documents", "account opening", "nadra", "update my details", "expired"],
};

const FRAUD_KEYWORDS = ["fraud", "scam", "unauthori", "stolen", "hack", "phishing", "fake call", "did not make", "didn't make", "not done by me", "otp shared", "impersonat", "cloned", "skimm", "suspicious"];
const HIGH_KEYWORDS = ["fraud", "unauthori", "stolen", "hack", "scam", "urgent", "all my money", "emptied", "lakh", "blocked", "phishing", "did not make", "didn't make"];
const LOW_KEYWORDS = ["suggestion", "slow", "minor", "query", "information", "how to", "feedback", "statement", "rude", "queue"];

// Matches at the start of a word, so "app" does not match "happened" but "unauthori" matches "unauthorized".
const countHits = (text, words) =>
    words.reduce((n, w) => (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text) ? n + 1 : n), 0);

export const ruleBasedSuggestion = (description) => {
    const text = description.toLowerCase();

    const fraudHits = countHits(text, FRAUD_KEYWORDS);
    const complaintType = fraudHits > 0 ? "Fraud" : "Complaint";

    let category = "Other";
    let best = 0;
    for (const [name, words] of Object.entries(CATEGORY_KEYWORDS)) {
        const hits = countHits(text, words);
        if (hits > best) {
            best = hits;
            category = name;
        }
    }
    // "Card Fraud" only makes sense for fraud; a normal card issue goes to Other.
    if (category === "Card Fraud" && complaintType !== "Fraud") category = "Other";

    let priority = "medium";
    // Money lost of Rs. 10,000 or more (written as "Rs. 20,000", "PKR 15000", "50,000 rupees", ...) is high priority.
    const amounts = [...description.matchAll(/(?:rs\.?|pkr)\s?(\d[\d,]*)|(\d[\d,]*)\s?(?:rs|pkr|rupees)\b/gi)]
        .map((m) => Number((m[1] || m[2]).replace(/,/g, "")));
    if (countHits(text, HIGH_KEYWORDS) > 0 || amounts.some((a) => a >= 10000)) {
        priority = "high";
    } else if (countHits(text, LOW_KEYWORDS) > 0) {
        priority = "low";
    }

    return {
        complaintType,
        category,
        priority,
        reason: "Suggested from keywords in your description.",
        source: "rules",
    };
};

// ---------- Gemini (optional) ----------

const PROMPT = (description) => `You help a Pakistani bank triage customer complaints.
Read the complaint and answer with JSON only, using exactly these keys:
{"complaintType": one of ${JSON.stringify(COMPLAINT_TYPES)},
 "category": one of ${JSON.stringify(CATEGORIES)},
 "priority": one of ${JSON.stringify(PRIORITIES)},
 "reason": one short sentence explaining the choice}
Use "Fraud" when the customer reports money or access taken without their consent.
Use "high" priority for fraud, money lost or a blocked account; "low" for questions or feedback.

Complaint:
"""${description}"""`;

const geminiSuggestion = async (description) => {
    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
            contents: [{ parts: [{ text: PROMPT(description) }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0 },
        }),
        signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) throw new Error(`Gemini request failed with ${res.status}`);

    const body = await res.json();
    const text = body?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(text);

    // Never trust model output blindly: only accept known values.
    if (!COMPLAINT_TYPES.includes(parsed.complaintType) || !CATEGORIES.includes(parsed.category) || !PRIORITIES.includes(parsed.priority)) {
        throw new Error("Gemini returned values outside the allowed lists");
    }

    return {
        complaintType: parsed.complaintType,
        category: parsed.category,
        priority: parsed.priority,
        reason: typeof parsed.reason === "string" ? parsed.reason.slice(0, 300) : "",
        source: "gemini",
    };
};

export const suggestCategorization = async (description) => {
    if (process.env.GEMINI_API_KEY) {
        try {
            return await geminiSuggestion(description);
        } catch (error) {
            console.error("AI suggestion failed, using rules instead:", error.message);
        }
    }
    return ruleBasedSuggestion(description);
};
