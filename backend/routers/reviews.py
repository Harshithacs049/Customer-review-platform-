from fastapi import APIRouter, UploadFile, File, HTTPException, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
import pandas as pd
import uuid, io, os
from services.db_service import (save_review, get_all_reviews, get_feature_aggregates,
                                  get_cluster_summary, get_improvement_aggregates)
from services.dedup_service import is_duplicate, deduplicate_batch

def get_analyzer():
    key = os.getenv("GEMINI_API_KEY", "")
    if key and key not in ("your_gemini_api_key_here", "YOUR_GEMINI_API_KEY", ""):
        try:
            from services.gemini_service import analyze_review
            return analyze_review, "gemini"
        except Exception:
            pass
    from services.free_nlp_service import analyze_review_free
    return analyze_review_free, "free_nlp"

router = APIRouter()

class SingleReview(BaseModel):
    text: str
    product_category: Optional[str] = "General"
    source: Optional[str] = "manual"

@router.post("/analyze")
async def analyze_single_review(review: SingleReview):
    analyzer, source = get_analyzer()
    existing = get_all_reviews(review.product_category, limit=200)
    is_dup, similar_to = is_duplicate(review.text, existing)
    if is_dup:
        return {"duplicate": True, "similar_to": similar_to,
                "message": "Near-duplicate review detected and skipped."}
    analysis = analyzer(review.text)
    review_data = {"text": review.text, "product_category": review.product_category,
                   "source": review.source, **analysis}
    review_id = save_review(review_data)
    return {"id": review_id, **review_data}

@router.post("/upload")
async def upload_reviews(file: UploadFile = File(...), product_category: str = "General"):
    content = await file.read()
    batch_id = str(uuid.uuid4())[:8]
    reviews_list = []
    try:
        if file.filename.endswith(".csv"):
            df = pd.read_csv(io.StringIO(content.decode("utf-8")))
            text_col = next((c for c in df.columns
                             if any(k in c.lower() for k in ["review", "text", "comment"])), df.columns[0])
            cat_col = next((c for c in df.columns if "category" in c.lower()), None)
            for _, row in df.iterrows():
                reviews_list.append({
                    "text": str(row[text_col]),
                    "category": str(row[cat_col]) if cat_col else product_category
                })
        elif file.filename.endswith(".json"):
            import json
            data = json.loads(content)
            if isinstance(data, list):
                for r in data:
                    reviews_list.append({
                        "text": r.get("text") or r.get("review") or str(r),
                        "category": r.get("product_category", product_category)
                    })
        else:
            raise HTTPException(status_code=400, detail="Only CSV and JSON supported.")
    except Exception as e:
        raise HTTPException(status_code=422, detail=f"File parse error: {str(e)}")

    texts = [r["text"] for r in reviews_list]
    unique_texts, dup_indices = deduplicate_batch(texts)
    dup_count = len(dup_indices)
    reviews_list = [r for i, r in enumerate(reviews_list) if i not in dup_indices]

    analyzer, src = get_analyzer()
    results, spam_count = [], 0

    for item in reviews_list[:100]:
        analysis = analyzer(str(item["text"]))
        review_data = {"text": str(item["text"]),
                       "product_category": item.get("category", product_category),
                       "batch_id": batch_id, "source": "csv_upload", **analysis}
        save_review(review_data)
        if analysis.get("is_spam"):
            spam_count += 1
        results.append({"text": str(item["text"])[:120], **analysis})

    return {"batch_id": batch_id, "processed": len(results),
            "flagged_spam": spam_count, "duplicates_removed": dup_count,
            "analysis_source": src, "results": results}

@router.post("/load-dataset")
async def load_full_dataset(background_tasks: BackgroundTasks):
    import csv
    dataset_path = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "..", "data", "reviews_500.csv"))
    if not os.path.exists(dataset_path):
        raise HTTPException(status_code=404, detail="Dataset file not found.")
    analyzer, src = get_analyzer()

    def load_bg():
        with open(dataset_path, encoding="utf-8") as f:
            rows = list(csv.DictReader(f))
        for row in rows:
            text = row.get("review", "")
            if not text.strip():
                continue
            try:
                analysis = analyzer(text)
                save_review({"text": text,
                             "product_category": row.get("product_category", "General"),
                             "source": row.get("source", "dataset"),
                             "batch_id": "dataset_v1", **analysis})
            except Exception:
                continue

    background_tasks.add_task(load_bg)
    return {"message": "Loading 501 reviews in background. Dashboard updates in ~60 seconds.",
            "analysis_source": src, "total": 501}

@router.get("/all")
async def get_reviews(product_category: Optional[str] = None, limit: int = 100):
    reviews = get_all_reviews(product_category, limit)
    return {"count": len(reviews), "reviews": reviews}

@router.get("/features")
async def get_feature_sentiment(product_category: Optional[str] = None):
    return {"features": get_feature_aggregates(product_category)}

@router.get("/stats")
async def get_stats(product_category: Optional[str] = None):
    reviews = get_all_reviews(product_category)
    if not reviews:
        return {"total": 0, "spam": 0, "positive": 0, "negative": 0, "neutral": 0, "avg_score": 0,
                "clusters": {}, "improvements": []}
    total = len(reviews)
    spam     = sum(1 for r in reviews if r.get("is_spam"))
    positive = sum(1 for r in reviews if r.get("overall_sentiment") == "positive")
    negative = sum(1 for r in reviews if r.get("overall_sentiment") == "negative")
    neutral  = sum(1 for r in reviews if r.get("overall_sentiment") == "neutral")
    scores   = [r.get("overall_score", 0) for r in reviews if r.get("overall_score") is not None]
    avg_score = round(sum(scores) / len(scores), 3) if scores else 0
    clusters = get_cluster_summary(product_category)
    improvements = get_improvement_aggregates(product_category)
    return {"total": total, "spam": spam, "positive": positive, "negative": negative,
            "neutral": neutral, "avg_score": avg_score, "clusters": clusters,
            "improvements": improvements}

@router.get("/clusters")
async def get_clusters(product_category: Optional[str] = None):
    return {"clusters": get_cluster_summary(product_category)}

@router.get("/improvements")
async def get_improvements(product_category: Optional[str] = None):
    return {"improvements": get_improvement_aggregates(product_category)}
