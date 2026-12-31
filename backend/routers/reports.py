from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from services.db_service import get_all_reviews, get_feature_aggregates
import io
import csv
import json
from typing import Optional

router = APIRouter()

@router.get("/export/csv")
async def export_csv(product_category: Optional[str] = None):
    """Export reviews as CSV."""
    reviews = get_all_reviews(product_category)
    output = io.StringIO()
    fieldnames = ["id", "text", "product_category", "overall_sentiment", "overall_score",
                  "language_detected", "is_spam", "has_sarcasm", "summary", "created_at"]
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction='ignore')
    writer.writeheader()
    for review in reviews:
        writer.writerow({k: review.get(k, "") for k in fieldnames})
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=reviewiq_export.csv"}
    )

@router.get("/export/json")
async def export_json(product_category: Optional[str] = None):
    """Export reviews as JSON."""
    reviews = get_all_reviews(product_category)
    output = json.dumps(reviews, indent=2, default=str)
    return StreamingResponse(
        io.BytesIO(output.encode()),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=reviewiq_export.json"}
    )

@router.get("/summary")
async def get_summary_report(product_category: Optional[str] = None):
    """Get a full summary report."""
    reviews = get_all_reviews(product_category)
    features = get_feature_aggregates(product_category)
    total = len(reviews)
    if not reviews:
        return {"message": "No reviews found"}
    scores = [r.get("overall_score", 0) for r in reviews if r.get("overall_score") is not None]
    avg_score = round(sum(scores) / len(scores), 3) if scores else 0
    sentiment_counts = {"positive": 0, "negative": 0, "neutral": 0}
    for r in reviews:
        s = r.get("overall_sentiment", "neutral")
        sentiment_counts[s] = sentiment_counts.get(s, 0) + 1
    top_features = sorted(features.items(), key=lambda x: x[1]["avg_score"], reverse=True)
    return {
        "total_reviews": total,
        "avg_sentiment_score": avg_score,
        "sentiment_breakdown": sentiment_counts,
        "spam_count": sum(1 for r in reviews if r.get("is_spam")),
        "multilingual_count": sum(1 for r in reviews if r.get("language_detected") not in ["en", "english", None]),
        "top_features": [{"feature": f, **d} for f, d in top_features[:5]],
        "worst_features": [{"feature": f, **d} for f, d in top_features[-3:]],
        "product_category": product_category or "All"
    }
