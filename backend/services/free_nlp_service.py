# Free sentiment analysis using HuggingFace Inference API
# No quota, no billing - completely free public endpoint
import httpx
import asyncio
import re

HF_API_URL = "https://api-inference.huggingface.co/models/cardiffnlp/twitter-roberta-base-sentiment-latest"
HF_HEADERS = {}  # No API key needed for public models

# ── Emoji Sentiment Map ──────────────────────────────────────────────────────
EMOJI_SENTIMENT = {
    # Very Positive
    "😍": ("very_positive", 0.9, "loves it"),
    "🤩": ("very_positive", 0.9, "extremely excited"),
    "😁": ("positive", 0.7, "very happy"),
    "😊": ("positive", 0.7, "happy/satisfied"),
    "🥰": ("very_positive", 0.9, "loves it"),
    "👍": ("positive", 0.7, "approves"),
    "👏": ("positive", 0.7, "appreciates"),
    "💯": ("very_positive", 0.9, "perfect/100%"),
    "🔥": ("positive", 0.75, "on fire/great"),
    "⭐": ("positive", 0.6, "gives stars"),
    "🌟": ("very_positive", 0.85, "outstanding"),
    "💪": ("positive", 0.6, "strong/powerful"),
    "🙌": ("positive", 0.8, "celebrates/loves"),
    "❤️": ("very_positive", 0.9, "loves it"),
    "💖": ("very_positive", 0.9, "loves it"),
    "✅": ("positive", 0.7, "confirms/approves"),
    "🎉": ("positive", 0.8, "celebrates"),
    "😋": ("positive", 0.7, "delicious taste"),
    "👌": ("positive", 0.75, "perfect/OK great"),
    # Negative
    "😞": ("negative", -0.7, "disappointed"),
    "😢": ("negative", -0.7, "sad/upset"),
    "😭": ("very_negative", -0.85, "very upset/crying"),
    "😡": ("very_negative", -0.9, "very angry"),
    "🤬": ("very_negative", -0.95, "furious"),
    "👎": ("negative", -0.8, "disapproves"),
    "💔": ("negative", -0.75, "heartbroken"),
    "🤮": ("very_negative", -0.9, "disgusted"),
    "🤢": ("negative", -0.7, "disgusted/unwell"),
    "😤": ("negative", -0.7, "frustrated"),
    "😠": ("negative", -0.75, "angry"),
    "❌": ("negative", -0.7, "rejects/denies"),
    "🚫": ("negative", -0.6, "blocked/not allowed"),
    "💀": ("very_negative", -0.85, "terrible/dead"),
    "🗑️": ("very_negative", -0.8, "trash/garbage"),
    "😒": ("negative", -0.5, "unimpressed"),
    "🙄": ("negative", -0.5, "eye-roll/sarcasm"),
    # Neutral / Questions
    "🤔": ("neutral", 0.0, "thinking/confused"),
    "😐": ("neutral", 0.0, "neutral/indifferent"),
    "🤷": ("neutral", 0.0, "unsure"),
    "😑": ("neutral", -0.1, "expressionless"),
    "⚠️": ("neutral", -0.2, "warning"),
    "❓": ("neutral", 0.0, "questioning"),
}

FEATURE_KEYWORDS = {
    "battery": ["battery", "charge", "charging", "power", "drain", "backup", "बैटरी", "ಬ್ಯಾಟರಿ"],
    "packaging": ["packaging", "package", "box", "packed", "wrap", "पैकेजिंग", "डिब्बा", "ಪ್ಯಾಕೇಜಿಂಗ್", "ಪೆಟ್ಟಿಗೆ"],
    "delivery": ["delivery", "shipping", "arrive", "courier", "dispatch", "डिलीवरी", "देरी", "deri", "ಡೆಲಿವರಿ", "ತಡ", "ಶಿಪ್ಪಿಂಗ್"],
    "quality": ["quality", "build", "material", "durable", "sturdy", "क्वालिटी", "टिकाऊ", "ಗುಣಮಟ್ಟ", "ಉತ್ತಮ ಗುಣ", "ಬಾಳಿಕೆ"],
    "price": ["price", "cost", "value", "expensive", "cheap", "worth", "कीमत", "महंगा", "ಬೆಲೆ", "ದುಬಾರಿ", "ಅಗ್ಗ"],
    "taste": ["taste", "flavor", "delicious", "yummy", "sweet", "स्वाद", "खाना", "ರುಚಿ", "ಸ್ವಾದ", "ಹಿತಕರ"],
    "design": ["design", "look", "style", "color", "appearance", "डिजाइन", "रंग", "ವಿನ್ಯಾಸ", "ಬಣ್ಣ", "ನೋಟ"],
    "support": ["support", "service", "customer", "response", "help", "सेवा", "सहायता", "ಸೇವೆ", "ಸಹಾಯ", "ಬೆಂಬಲ"],
    "performance": ["performance", "speed", "fast", "slow", "lag", "परफॉर्मेंस", "ಕಾರ್ಯಕ್ಷಮತೆ", "ವೇಗ", "ನಿಧಾನ"],
    "camera": ["camera", "photo", "picture", "lens", "zoom", "कैमरा", "ಕ್ಯಾಮೆರಾ", "ಫೋಟೋ"],
}

SPAM_PATTERNS = [
    r"(.)\\1{4,}",
    r"(\\b\\w+\\b)(\\s+\\1){3,}",
    r"buy now|click here|limited offer|act fast",
    r"best best best|amazing amazing",
]

SARCASM_PATTERNS = [
    r"oh great|just (great|wonderful|perfect|fantastic)",
    r"(totally|absolutely) (useless|worthless|terrible)",
    r"what a (joke|waste|disaster)",
    r"love (how|the way) it (breaks|fails|stops)",
]

# ── Improvement suggestion logic ─────────────────────────────────────────────
IMPROVEMENT_SUGGESTIONS = {
    "battery": {
        "negative": [
            "Battery life needs improvement — consider increasing mAh capacity or optimizing power-hungry processes.",
            "Customers report fast drain. Investigate background app optimization and idle power consumption.",
        ],
        "neutral": ["Customers are indifferent about battery; highlight battery specs more prominently."],
    },
    "packaging": {
        "negative": [
            "Packaging quality is a pain point. Switch to double-walled boxes or add protective foam inserts.",
            "Products are arriving damaged. Work with logistics team to improve outer carton strength.",
        ],
    },
    "delivery": {
        "negative": [
            "Delivery speed is a major complaint. Negotiate better SLAs with courier partners or add more warehouse hubs.",
            "Late deliveries are hurting satisfaction. Set more realistic delivery estimates and notify customers proactively.",
        ],
    },
    "quality": {
        "negative": [
            "Product quality is under scrutiny. Implement stricter QC checkpoints before dispatch.",
            "Material/build complaints are frequent. Consider sourcing higher-grade components or improving assembly.",
        ],
    },
    "price": {
        "negative": [
            "Customers feel the product is overpriced for its quality. Consider a value edition or bundle offer.",
        ],
        "positive": [
            "Price is a strength. Use 'best value' messaging in marketing campaigns.",
        ],
    },
    "taste": {
        "negative": [
            "Taste/flavor is disappointing to customers. Invest in reformulation or flavour testing with a customer panel.",
        ],
    },
    "design": {
        "negative": [
            "Design is not meeting expectations. Run a customer design survey to identify preferred aesthetics.",
            "Color/appearance issues flagged. Update product visuals and add real-photo product images to listings.",
        ],
    },
    "support": {
        "negative": [
            "Customer support is rated poorly. Reduce first-response time and train agents on empathy frameworks.",
            "Service experience is hurting loyalty. Add a live chat option or a self-service FAQ portal.",
        ],
    },
    "performance": {
        "negative": [
            "Performance/speed complaints are recurring. Profile and optimize the product's core processing pipeline.",
            "Customers report lag/slowness. Investigate if this is hardware or software bottleneck and patch accordingly.",
        ],
    },
    "camera": {
        "negative": [
            "Camera quality is a letdown. Improve image processing algorithms or upgrade sensor specifications.",
        ],
    },
}

GENERAL_IMPROVEMENTS = {
    "high_negative": [
        "Overall negative sentiment is high. Conduct a product quality audit across the top complaint categories.",
        "Run a customer exit survey to pinpoint why buyers are dissatisfied.",
    ],
    "spam_surge": [
        "Spam review rate is high. Implement CAPTCHA or verified-purchase gates for review submission.",
        "Consider partnering with the platform to flag and remove bot-generated reviews.",
    ],
    "low_positive": [
        "Positive review rate is below 40%. Launch a post-purchase email asking satisfied customers to leave reviews.",
    ],
}

def generate_improvement_suggestions(features: dict, overall_sentiment: str, is_spam: bool) -> list:
    suggestions = []
    for feat, data in features.items():
        if data.get("mentioned") and feat in IMPROVEMENT_SUGGESTIONS:
            sentiment = data.get("sentiment", "neutral")
            feat_suggestions = IMPROVEMENT_SUGGESTIONS[feat].get(sentiment, [])
            for s in feat_suggestions[:1]:  # 1 suggestion per feature
                suggestions.append({"area": feat, "priority": "high" if sentiment == "negative" else "medium", "suggestion": s})
    return suggestions


def detect_spam(text: str) -> bool:
    text_lower = text.lower()
    for p in SPAM_PATTERNS:
        if re.search(p, text_lower):
            return True
    if len(text.split()) < 3:
        return True
    words = text.split()
    if len(set(words)) / max(len(words), 1) < 0.4:
        return True
    return False


def detect_sarcasm(text: str) -> bool:
    text_lower = text.lower()
    for p in SARCASM_PATTERNS:
        if re.search(p, text_lower):
            return True
    return False


def extract_emojis(text: str) -> dict:
    """Extract and interpret emojis found in the review text."""
    found = {}
    emoji_score_sum = 0.0
    emoji_count = 0
    for emoji, (sentiment, score, meaning) in EMOJI_SENTIMENT.items():
        if emoji in text:
            found[emoji] = {"sentiment": sentiment, "score": score, "meaning": meaning}
            emoji_score_sum += score
            emoji_count += 1
    return {
        "emojis": found,
        "emoji_count": emoji_count,
        "emoji_avg_score": round(emoji_score_sum / emoji_count, 2) if emoji_count else 0.0,
        "emoji_summary": "; ".join([f"{e}={v['meaning']}" for e, v in found.items()]) if found else ""
    }


def detect_language(text: str) -> str:
    # Kannada unicode range: U+0C80 to U+0CFF
    kannada_chars = sum(1 for c in text if '\u0C80' <= c <= '\u0CFF')
    if kannada_chars > 2:
        return "kn"
    hindi_chars = sum(1 for c in text if '\u0900' <= c <= '\u097F')
    if hindi_chars > 3:
        return "hi"
    # Kannada transliterated keywords
    kannada_latin = ["chennagi", "chennagiide", "kashtavagide", "thumba", "illva", "beda", "superagi",
                     "gottagalla", "torkondu", "baralla", "sullu", "bertha", "sari", "ilva", "swalpavagide"]
    hinglish = ["hai", "bahut", "acha", "tha", "nahi", "yaar", "deri", "aaya"]
    text_lower = text.lower().split()
    if any(w in text_lower for w in kannada_latin):
        return "kn-latin"
    if any(w in text_lower for w in hinglish):
        return "hinglish"
    return "en"


def extract_features_local(text: str) -> dict:
    text_lower = text.lower()
    features = {}

    positive_words = ["good", "great", "excellent", "amazing", "love", "perfect", "best",
                      "fantastic", "wonderful", "outstanding", "superb", "impressive",
                      "acha", "badhiya", "shandar", "achha", "अच्छा", "शानदार", "बढ़िया", "खूबसूरत", "बेहतरीन",
                      "chennagi", "thumba chenna", "superagi", "उत्तम", "ಚೆನ್ನಾಗಿದೆ", "ಅದ್ಭುತ"]
    negative_words = ["bad", "poor", "terrible", "worst", "hate", "broken", "damaged",
                      "delayed", "slow", "useless", "pathetic", "disappointed", "horrible",
                      "khraab", "bura", "bekar", "खराब", "बुरा", "बेकार", "निराश",
                      "kashtavagide", "beda", "ಕಷ್ಟ", "ಬೇಡ", "ಕೆಟ್ಟದು", "ನಿರಾಶ"]

    for feature, keywords in FEATURE_KEYWORDS.items():
        for kw in keywords:
            if kw in text_lower:
                idx = text_lower.find(kw)
                context = text_lower[max(0, idx - 40):idx + 60]

                pos_count = sum(1 for w in positive_words if w in context)
                neg_count = sum(1 for w in negative_words if w in context)

                negations = ["not", "no", "never", "don't", "doesn't", "didn't", "नहीं", "ಇಲ್ಲ"]
                has_negation = any(neg in context for neg in negations)

                if has_negation:
                    pos_count, neg_count = neg_count, pos_count + 1

                if pos_count > neg_count:
                    sentiment = "positive"
                    score = min(0.9, 0.4 + pos_count * 0.2)
                elif neg_count > pos_count:
                    sentiment = "negative"
                    score = max(-0.9, -0.4 - neg_count * 0.2)
                else:
                    sentiment = "neutral"
                    score = 0.0

                words = text.split()
                kw_words = kw.split()
                excerpt = ""
                for i, w in enumerate(words):
                    if w.lower() == kw_words[0]:
                        start = max(0, i - 3)
                        end = min(len(words), i + 5)
                        excerpt = " ".join(words[start:end])
                        break

                features[feature] = {
                    "sentiment": sentiment,
                    "score": round(score, 2),
                    "confidence": round(0.6 + abs(pos_count - neg_count) * 0.1, 2),
                    "mentioned": True,
                    "excerpt": excerpt[:80]
                }
                break

    return features


async def analyze_with_hf(text: str) -> dict:
    """Try HuggingFace free API, fallback to local analysis."""
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(HF_API_URL, json={"inputs": text[:512]}, headers=HF_HEADERS)
            if resp.status_code == 200:
                results = resp.json()
                if isinstance(results, list) and results:
                    scores = results[0] if isinstance(results[0], list) else results
                    best = max(scores, key=lambda x: x.get("score", 0))
                    label = best.get("label", "neutral").lower()
                    score_val = best.get("score", 0.5)

                    if "positive" in label:
                        overall_score = score_val * 0.9
                        overall_sentiment = "positive"
                    elif "negative" in label:
                        overall_score = -score_val * 0.9
                        overall_sentiment = "negative"
                    else:
                        overall_score = 0.0
                        overall_sentiment = "neutral"

                    return {"overall_sentiment": overall_sentiment,
                            "overall_score": round(overall_score, 3),
                            "source": "huggingface"}
    except Exception:
        pass
    return None


def analyze_review_free(text: str) -> dict:
    """Complete free analysis - no API key required."""
    is_spam = detect_spam(text)
    has_sarcasm = detect_sarcasm(text)
    lang = detect_language(text)
    features = extract_features_local(text)
    emoji_data = extract_emojis(text)

    text_lower = text.lower()
    positive_words = ["good", "great", "excellent", "amazing", "love", "perfect", "best",
                      "fantastic", "outstanding", "superb", "happy", "satisfied", "recommend",
                      "acha", "badhiya", "shandar", "अच्छा", "शानदार", "बढ़िया",
                      "chennagi", "superagi", "thumba chenna", "ಚೆನ್ನಾಗಿದೆ"]
    negative_words = ["bad", "poor", "terrible", "worst", "hate", "broken", "damaged",
                      "delayed", "disappointed", "horrible", "pathetic", "useless", "refund",
                      "खराब", "बुरा", "बेकार", "निराश", "bekar", "bura",
                      "kashtavagide", "beda", "ಕಷ್ಟ", "ಬೇಡ", "ಕೆಟ್ಟದು"]

    pos = sum(1 for w in positive_words if w in text_lower)
    neg = sum(1 for w in negative_words if w in text_lower)

    if has_sarcasm:
        pos, neg = neg, pos + 1

    # Blend emoji signal into sentiment
    if emoji_data["emoji_count"] > 0:
        emoji_score = emoji_data["emoji_avg_score"]
        if emoji_score > 0.3:
            pos += 2
        elif emoji_score < -0.3:
            neg += 2

    if pos > neg:
        overall_sentiment = "positive"
        overall_score = min(0.95, 0.3 + pos * 0.15)
    elif neg > pos:
        overall_sentiment = "negative"
        overall_score = max(-0.95, -0.3 - neg * 0.15)
    else:
        overall_sentiment = "neutral"
        overall_score = 0.0

    # ── Summary generation ──────────────────────────────────────────────────
    feature_list = list(features.keys())
    neg_features = [f for f, d in features.items() if d.get("sentiment") == "negative"]
    pos_features = [f for f, d in features.items() if d.get("sentiment") == "positive"]

    lang_label = {"hi": "Hindi", "hinglish": "Hinglish", "kn": "Kannada", "kn-latin": "Kannada (Latin)", "en": "English"}.get(lang, lang)

    summary_parts = []
    if feature_list:
        summary_parts.append(f"Review mentions {', '.join(feature_list[:3])}.")
    if pos_features:
        summary_parts.append(f"Praised: {', '.join(pos_features[:2])}.")
    if neg_features:
        summary_parts.append(f"Issues: {', '.join(neg_features[:2])}.")
    if emoji_data["emoji_summary"]:
        summary_parts.append(f"Consumer emotion via emoji: {emoji_data['emoji_summary']}.")
    summary_parts.append(f"Overall {overall_sentiment} experience. ({lang_label})")
    summary = " ".join(summary_parts)

    # ── Improvement suggestions ─────────────────────────────────────────────
    improvements = generate_improvement_suggestions(features, overall_sentiment, is_spam)

    # ── Cluster assignment ──────────────────────────────────────────────────
    if is_spam:
        cluster = "spam"
    elif overall_sentiment == "positive" and len(pos_features) >= 2:
        cluster = "highly_satisfied"
    elif overall_sentiment == "positive":
        cluster = "satisfied"
    elif overall_sentiment == "negative" and len(neg_features) >= 2:
        cluster = "highly_dissatisfied"
    elif overall_sentiment == "negative":
        cluster = "dissatisfied"
    elif has_sarcasm:
        cluster = "sarcastic_negative"
    elif emoji_data["emoji_count"] >= 3:
        cluster = "emoji_heavy"
    else:
        cluster = "neutral_mixed"

    return {
        "overall_sentiment": overall_sentiment,
        "overall_score": round(overall_score, 3),
        "language_detected": lang,
        "is_spam": is_spam,
        "has_sarcasm": has_sarcasm,
        "is_ambiguous": pos == neg and not is_spam,
        "features": features,
        "emoji_analysis": emoji_data,
        "improvements": improvements,
        "cluster": cluster,
        "summary": summary,
        "analysis_source": "local_free"
    }
