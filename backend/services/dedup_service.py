"""
Deduplication & near-duplicate clustering.
Uses character n-gram similarity — no external library needed.
"""
from services.db_service import get_all_reviews
import re

def normalize(text: str) -> str:
    return re.sub(r'\s+', ' ', text.lower().strip())

def ngram_set(text: str, n: int = 3) -> set:
    t = normalize(text)
    return set(t[i:i+n] for i in range(len(t) - n + 1))

def similarity(a: str, b: str) -> float:
    sa, sb = ngram_set(a), ngram_set(b)
    if not sa or not sb:
        return 0.0
    return len(sa & sb) / len(sa | sb)

DEDUP_THRESHOLD = 0.75  # 75% similarity = near-duplicate

def is_duplicate(new_text: str, existing_reviews: list) -> tuple:
    """Returns (is_dup: bool, similar_to: str | None)"""
    for r in existing_reviews[-200:]:  # Check last 200 for performance
        existing_text = r.get("text", "")
        if not existing_text:
            continue
        sim = similarity(new_text, existing_text)
        if sim >= DEDUP_THRESHOLD:
            return True, existing_text[:80]
    return False, None

def deduplicate_batch(texts: list) -> tuple:
    """
    From a batch of texts, remove near-duplicates.
    Returns (unique_texts, duplicate_indices).
    """
    unique = []
    dup_indices = []
    seen = []

    for i, text in enumerate(texts):
        is_dup, _ = is_duplicate(text, [{"text": s} for s in seen])
        if is_dup:
            dup_indices.append(i)
        else:
            unique.append(text)
            seen.append(text)

    return unique, dup_indices

def get_duplicate_clusters(product_category: str = None) -> list:
    """Find clusters of similar reviews in DB for display."""
    reviews = get_all_reviews(product_category, limit=300)
    clusters = []
    used = set()

    for i, r in enumerate(reviews):
        if i in used:
            continue
        cluster = [r]
        for j, r2 in enumerate(reviews[i+1:], start=i+1):
            if j in used:
                continue
            sim = similarity(r.get("text",""), r2.get("text",""))
            if sim >= DEDUP_THRESHOLD:
                cluster.append(r2)
                used.add(j)
        if len(cluster) > 1:
            used.add(i)
            clusters.append({
                "count": len(cluster),
                "sample": cluster[0].get("text","")[:100],
                "ids": [c.get("id") for c in cluster],
                "similarity": "high"
            })

    return sorted(clusters, key=lambda x: -x["count"])[:10]
