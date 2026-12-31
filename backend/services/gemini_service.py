import google.generativeai as genai
import json
import os
from dotenv import load_dotenv

load_dotenv()
genai.configure(api_key=os.getenv("GEMINI_API_KEY", "YOUR_GEMINI_API_KEY"))

model = genai.GenerativeModel("gemini-2.0-flash")

FEATURES = ["battery", "packaging", "delivery", "quality", "price", "taste", "design", "support"]

def analyze_review(review_text: str, language: str = "auto") -> dict:
    prompt = f"""
You are a product review analyst. Analyze the following customer review and return a JSON object.

Review: "{review_text}"

Return ONLY valid JSON with this exact structure:
{{
  "overall_sentiment": "positive" | "negative" | "neutral",
  "overall_score": <float between -1.0 and 1.0>,
  "language_detected": "<language>",
  "is_spam": <true|false>,
  "has_sarcasm": <true|false>,
  "is_ambiguous": <true|false>,
  "features": {{
    "<feature_name>": {{
      "sentiment": "positive" | "negative" | "neutral",
      "score": <float between -1.0 and 1.0>,
      "confidence": <float between 0.0 and 1.0>,
      "mentioned": <true|false>,
      "excerpt": "<relevant phrase from review or empty string>"
    }}
  }},
  "summary": "<one sentence summary of the review>"
}}

Features to analyze: {FEATURES}
Only include features that are mentioned or implied in the review.
Supported languages: English and Hindi. If another language is detected, note it but still analyze.
"""
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        # Remove markdown code blocks if present
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        result = json.loads(text.strip())
        return result
    except Exception as e:
        return {
            "overall_sentiment": "neutral",
            "overall_score": 0.0,
            "language_detected": "unknown",
            "is_spam": False,
            "has_sarcasm": False,
            "is_ambiguous": True,
            "features": {},
            "summary": f"Analysis failed: {str(e)}",
            "error": str(e)
        }

def batch_trend_analysis(batch_current: list, batch_previous: list) -> dict:
    prompt = f"""
You are a trend analyst for customer reviews. Compare two batches of review sentiment data.

Current batch summary: {json.dumps(batch_current)}
Previous batch summary: {json.dumps(batch_previous)}

Return ONLY valid JSON:
{{
  "trend_summary": "<overall trend description>",
  "improving_features": ["<feature>"],
  "declining_features": ["<feature>"],
  "anomalies": ["<description of anomaly>"],
  "systemic_issues": ["<issue that appears in many reviews>"],
  "isolated_issues": ["<issue appearing in only 1-2 reviews>"],
  "alert_level": "low" | "medium" | "high"
}}
"""
    try:
        response = model.generate_content(prompt)
        text = response.text.strip()
        if text.startswith("```"):
            text = text.split("```")[1]
            if text.startswith("json"):
                text = text[4:]
        return json.loads(text.strip())
    except Exception as e:
        return {"error": str(e), "trend_summary": "Analysis unavailable"}
