from fastapi import APIRouter
from typing import Optional
from services.db_service import get_all_reviews, get_feature_aggregates
from services.gemini_service import batch_trend_analysis
from datetime import datetime, timedelta

router = APIRouter()

@router.get("/timeseries")
async def get_timeseries(product_category: Optional[str] = None, days: int = 30):
    """Get sentiment trend over time."""
    reviews = get_all_reviews(product_category, limit=500)
    daily = {}
    for review in reviews:
        try:
            date = review.get("created_at", "")[:10]
            if date not in daily:
                daily[date] = {"positive": 0, "negative": 0, "neutral": 0, "total": 0, "score_sum": 0}
            daily[date]["total"] += 1
            sentiment = review.get("overall_sentiment", "neutral")
            daily[date][sentiment] = daily[date].get(sentiment, 0) + 1
            daily[date]["score_sum"] += review.get("overall_score", 0)
        except Exception:
            continue

    result = []
    for date, data in sorted(daily.items())[-days:]:
        avg_score = round(data["score_sum"] / data["total"], 3) if data["total"] else 0
        result.append({
            "date": date,
            "total": data["total"],
            "positive": data["positive"],
            "negative": data["negative"],
            "neutral": data["neutral"],
            "avg_score": avg_score
        })
    return {"timeseries": result}

@router.get("/features-over-time")
async def get_feature_trends(product_category: Optional[str] = None):
    """Get feature sentiment trends."""
    features = get_feature_aggregates(product_category)
    trend_data = []
    for feature, data in features.items():
        trend_data.append({
            "feature": feature,
            "avg_score": data["avg_score"],
            "count": data["count"],
            "positive_pct": round(data["sentiments"].get("positive", 0) / max(data["count"], 1) * 100, 1),
            "negative_pct": round(data["sentiments"].get("negative", 0) / max(data["count"], 1) * 100, 1),
        })
    trend_data.sort(key=lambda x: x["avg_score"], reverse=True)
    return {"feature_trends": trend_data}

@router.get("/ai-analysis")
async def get_ai_trend_analysis(product_category: Optional[str] = None):
    """Run Gemini AI batch trend analysis comparing recent vs older reviews."""
    reviews = get_all_reviews(product_category, limit=60)
    if len(reviews) < 4:
        return {"error": "Not enough reviews for trend analysis (minimum 4 required)"}
    mid = len(reviews) // 2
    recent = [{"sentiment": r.get("overall_sentiment"), "score": r.get("overall_score"),
                "features": list(r.get("features", {}).keys())} for r in reviews[:mid]]
    older = [{"sentiment": r.get("overall_sentiment"), "score": r.get("overall_score"),
               "features": list(r.get("features", {}).keys())} for r in reviews[mid:]]
    analysis = batch_trend_analysis(recent, older)
    return {"ai_trend_analysis": analysis}

@router.get("/anomalies")
async def get_anomalies(product_category: Optional[str] = None):
    """Detect sentiment anomalies."""
    reviews = get_all_reviews(product_category, limit=200)
    scores = [r.get("overall_score", 0) for r in reviews if r.get("overall_score") is not None]
    if not scores:
        return {"anomalies": []}
    avg = sum(scores) / len(scores)
    threshold = 0.5
    anomalies = []
    for review in reviews:
        score = review.get("overall_score", 0)
        if score is not None and abs(score - avg) > threshold:
            anomalies.append({
                "id": review.get("id"),
                "text": review.get("text", "")[:150],
                "score": score,
                "deviation": round(abs(score - avg), 3),
                "sentiment": review.get("overall_sentiment"),
                "created_at": review.get("created_at")
            })
    return {"anomalies": sorted(anomalies, key=lambda x: x["deviation"], reverse=True)[:20]}
