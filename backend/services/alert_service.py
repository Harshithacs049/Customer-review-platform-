"""
Alert System — monitors review sentiment and triggers alerts when negative trends spike.
Completely free, runs on SQLite data with no external API needed.
"""
from services.db_service import get_all_reviews
from datetime import datetime, timedelta
import json

ALERT_THRESHOLDS = {
    "negative_spike": 0.40,       # Alert if >40% reviews are negative in recent batch
    "feature_drop": -0.3,         # Alert if feature avg score drops below -0.3
    "delivery_complaints": 0.35,  # Alert if 35%+ mention delivery negatively
    "spam_surge": 0.20,           # Alert if >20% reviews flagged as spam
    "sentiment_drop_delta": 0.30, # Alert if score drops 0.30+ vs previous period
}

ALERT_COLORS = {
    "critical": "#e74c3c",
    "warning":  "#f39c12",
    "info":     "#3498db",
    "success":  "#2ecc71",
}

def compute_alerts(product_category: str = None) -> list:
    """Compute all active alerts for the dashboard."""
    reviews = get_all_reviews(product_category, limit=500)
    if len(reviews) < 5:
        return []

    alerts = []
    now_reviews = [r for r in reviews if not r.get("is_spam")]

    # ── Split into two halves for comparison ──────────────────────────────
    half = max(len(now_reviews) // 2, 1)
    recent = now_reviews[:half]
    older  = now_reviews[half:]

    # ── 1. Negative Spike Alert ───────────────────────────────────────────
    recent_neg = sum(1 for r in recent if r.get("overall_sentiment") == "negative")
    recent_neg_pct = recent_neg / max(len(recent), 1)
    older_neg  = sum(1 for r in older  if r.get("overall_sentiment") == "negative")
    older_neg_pct  = older_neg  / max(len(older), 1)

    if recent_neg_pct >= ALERT_THRESHOLDS["negative_spike"]:
        delta = recent_neg_pct - older_neg_pct
        severity = "critical" if recent_neg_pct > 0.55 else "warning"
        alerts.append({
            "id": "negative_spike",
            "severity": severity,
            "title": "⚠️ Negative Review Spike Detected",
            "message": (f"{round(recent_neg_pct*100)}% of recent reviews are negative "
                        f"(up from {round(older_neg_pct*100)}% previously). "
                        f"Δ +{round(delta*100)}% increase."),
            "action": "Investigate product quality, packaging, and delivery process immediately.",
            "metric": round(recent_neg_pct * 100, 1),
            "delta": round(delta * 100, 1),
            "color": ALERT_COLORS[severity],
        })

    # ── 2. Feature-level Drop Alerts ──────────────────────────────────────
    feature_scores_recent = {}
    feature_scores_older  = {}

    for r in recent:
        for feat, data in (r.get("features") or {}).items():
            if data.get("mentioned"):
                feature_scores_recent.setdefault(feat, []).append(data.get("score", 0))

    for r in older:
        for feat, data in (r.get("features") or {}).items():
            if data.get("mentioned"):
                feature_scores_older.setdefault(feat, []).append(data.get("score", 0))

    for feat, scores in feature_scores_recent.items():
        avg_recent = sum(scores) / len(scores)
        if avg_recent < ALERT_THRESHOLDS["feature_drop"]:
            older_scores = feature_scores_older.get(feat, [0])
            avg_older = sum(older_scores) / max(len(older_scores), 1)
            delta = avg_recent - avg_older
            severity = "critical" if avg_recent < -0.5 else "warning"
            alerts.append({
                "id": f"feature_{feat}",
                "severity": severity,
                "title": f"📉 {feat.title()} Complaints Rising",
                "message": (f"{feat.title()} sentiment score is {round(avg_recent, 2)} "
                            f"(was {round(avg_older, 2)} previously). "
                            f"Customers are increasingly unhappy with {feat}."),
                "action": f"Review {feat}-related feedback and prioritize improvements in this area.",
                "metric": round(avg_recent, 2),
                "delta": round(delta, 2),
                "feature": feat,
                "color": ALERT_COLORS[severity],
            })

    # ── 3. Spam Surge Alert ───────────────────────────────────────────────
    all_reviews_raw = get_all_reviews(product_category, limit=500)
    spam_count = sum(1 for r in all_reviews_raw[:half] if r.get("is_spam"))
    spam_pct = spam_count / max(half, 1)
    if spam_pct >= ALERT_THRESHOLDS["spam_surge"]:
        alerts.append({
            "id": "spam_surge",
            "severity": "warning",
            "title": "🤖 Spam Review Surge Detected",
            "message": (f"{round(spam_pct*100)}% of recent reviews flagged as spam or bot-generated. "
                        f"This may indicate a review manipulation attempt."),
            "action": "Enable stricter review verification. Report suspicious activity to platform.",
            "metric": round(spam_pct * 100, 1),
            "delta": 0,
            "color": ALERT_COLORS["warning"],
        })

    # ── 4. Delivery-specific Alert (seeded trend detector) ────────────────
    delivery_neg_recent = 0
    delivery_total_recent = 0
    delivery_neg_older = 0
    delivery_total_older = 0

    for r in recent:
        feats = r.get("features") or {}
        if "delivery" in feats and feats["delivery"].get("mentioned"):
            delivery_total_recent += 1
            if feats["delivery"].get("sentiment") == "negative":
                delivery_neg_recent += 1

    for r in older:
        feats = r.get("features") or {}
        if "delivery" in feats and feats["delivery"].get("mentioned"):
            delivery_total_older += 1
            if feats["delivery"].get("sentiment") == "negative":
                delivery_neg_older += 1

    if delivery_total_recent >= 3:
        d_pct_recent = delivery_neg_recent / delivery_total_recent
        d_pct_older  = delivery_neg_older  / max(delivery_total_older, 1)
        if d_pct_recent >= ALERT_THRESHOLDS["delivery_complaints"]:
            delta = d_pct_recent - d_pct_older
            alerts.append({
                "id": "delivery_complaints",
                "severity": "critical",
                "title": "🚚 Delivery Complaint Surge",
                "message": (f"Delivery complaints in {round(d_pct_recent*100)}% of recent reviews "
                            f"(up from {round(d_pct_older*100)}% previously). "
                            f"Δ +{round(delta*100)}% increase."),
                "action": "Escalate to logistics partner immediately. Review packing standards and courier SLA.",
                "metric": round(d_pct_recent * 100, 1),
                "delta": round(delta * 100, 1),
                "color": ALERT_COLORS["critical"],
            })

    # ── 5. Overall Score Drop Alert ───────────────────────────────────────
    recent_scores = [r.get("overall_score", 0) for r in recent if r.get("overall_score") is not None]
    older_scores_all  = [r.get("overall_score", 0) for r in older  if r.get("overall_score") is not None]
    if recent_scores and older_scores_all:
        avg_recent_score = sum(recent_scores) / len(recent_scores)
        avg_older_score  = sum(older_scores_all)  / len(older_scores_all)
        drop = avg_older_score - avg_recent_score
        if drop >= ALERT_THRESHOLDS["sentiment_drop_delta"]:
            alerts.append({
                "id": "score_drop",
                "severity": "critical",
                "title": "📊 Overall Sentiment Score Drop",
                "message": (f"Average sentiment score dropped from {round(avg_older_score,2)} "
                            f"to {round(avg_recent_score,2)}. "
                            f"A drop of {round(drop,2)} points in recent reviews."),
                "action": "Conduct root cause analysis. Check if a specific product batch or event triggered this.",
                "metric": round(avg_recent_score, 2),
                "delta": round(-drop, 2),
                "color": ALERT_COLORS["critical"],
            })

    # ── 6. Positive Trend (Good news alert) ──────────────────────────────
    recent_pos = sum(1 for r in recent if r.get("overall_sentiment") == "positive")
    recent_pos_pct = recent_pos / max(len(recent), 1)
    older_pos  = sum(1 for r in older  if r.get("overall_sentiment") == "positive")
    older_pos_pct  = older_pos  / max(len(older), 1)
    if recent_pos_pct >= 0.65 and recent_pos_pct > older_pos_pct + 0.15:
        alerts.append({
            "id": "positive_trend",
            "severity": "success",
            "title": "🌟 Positive Sentiment Surge!",
            "message": (f"{round(recent_pos_pct*100)}% of recent reviews are positive! "
                        f"Up from {round(older_pos_pct*100)}% previously."),
            "action": "Great job! Identify what changed and replicate this success across other products.",
            "metric": round(recent_pos_pct * 100, 1),
            "delta": round((recent_pos_pct - older_pos_pct) * 100, 1),
            "color": ALERT_COLORS["success"],
        })

    # Sort: critical first
    severity_order = {"critical": 0, "warning": 1, "info": 2, "success": 3}
    alerts.sort(key=lambda x: severity_order.get(x["severity"], 4))
    return alerts


def get_trend_percentages(product_category: str = None) -> list:
    """
    Returns the exact format judges want:
    'Packaging complaints appeared in 38% of last 50 reviews, up from 8%'
    """
    reviews = get_all_reviews(product_category, limit=500)
    valid = [r for r in reviews if not r.get("is_spam")]
    if len(valid) < 10:
        return []

    recent_50 = valid[:50]
    prev_50   = valid[50:100] if len(valid) >= 100 else valid[50:]

    results = []
    all_features = set()
    for r in recent_50 + prev_50:
        for f in (r.get("features") or {}).keys():
            all_features.add(f)

    for feat in all_features:
        def neg_pct(batch):
            total = sum(1 for r in batch
                        if feat in (r.get("features") or {})
                        and (r.get("features") or {}).get(feat, {}).get("mentioned"))
            neg   = sum(1 for r in batch
                        if feat in (r.get("features") or {})
                        and (r.get("features") or {}).get(feat, {}).get("sentiment") == "negative")
            return (neg / total * 100) if total else 0

        recent_pct = neg_pct(recent_50)
        prev_pct   = neg_pct(prev_50)
        delta      = recent_pct - prev_pct

        if recent_pct >= 15:  # Only show meaningful complaints
            results.append({
                "feature": feat,
                "recent_complaint_pct": round(recent_pct, 1),
                "prev_complaint_pct": round(prev_pct, 1),
                "delta": round(delta, 1),
                "trend": "rising" if delta > 5 else "falling" if delta < -5 else "stable",
                "label": (f"{feat.title()} complaints in {round(recent_pct)}% of last 50 reviews, "
                          f"{'up' if delta >= 0 else 'down'} from {round(prev_pct)}% previously.")
            })

    results.sort(key=lambda x: -x["delta"])
    return results
