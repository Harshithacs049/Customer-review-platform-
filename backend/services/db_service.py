import sqlite3
import json
from datetime import datetime
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "data" / "reviewiq.db"
DB_PATH.parent.mkdir(exist_ok=True)

def get_connection():
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.executescript("""
        CREATE TABLE IF NOT EXISTS reviews (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            text TEXT NOT NULL,
            product_category TEXT DEFAULT 'General',
            batch_id TEXT,
            source TEXT DEFAULT 'manual',
            overall_sentiment TEXT,
            overall_score REAL,
            language_detected TEXT,
            is_spam INTEGER DEFAULT 0,
            has_sarcasm INTEGER DEFAULT 0,
            is_ambiguous INTEGER DEFAULT 0,
            features_json TEXT,
            emoji_analysis_json TEXT,
            improvements_json TEXT,
            cluster TEXT DEFAULT 'neutral_mixed',
            summary TEXT,
            created_at TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS batches (
            id TEXT PRIMARY KEY,
            product_category TEXT,
            review_count INTEGER,
            avg_score REAL,
            created_at TEXT DEFAULT (datetime('now'))
        );
    """)
    # Migration: add new columns if they don't exist
    for col, defn in [
        ("emoji_analysis_json", "TEXT"),
        ("improvements_json", "TEXT"),
        ("cluster", "TEXT DEFAULT 'neutral_mixed'"),
    ]:
        try:
            cursor.execute(f"ALTER TABLE reviews ADD COLUMN {col} {defn}")
        except Exception:
            pass
    conn.commit()
    conn.close()

def save_review(review_data: dict) -> int:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO reviews 
        (text, product_category, batch_id, source, overall_sentiment, overall_score,
         language_detected, is_spam, has_sarcasm, is_ambiguous, features_json,
         emoji_analysis_json, improvements_json, cluster, summary)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        review_data.get("text", ""),
        review_data.get("product_category", "General"),
        review_data.get("batch_id"),
        review_data.get("source", "manual"),
        review_data.get("overall_sentiment"),
        review_data.get("overall_score"),
        review_data.get("language_detected"),
        int(review_data.get("is_spam", False)),
        int(review_data.get("has_sarcasm", False)),
        int(review_data.get("is_ambiguous", False)),
        json.dumps(review_data.get("features", {})),
        json.dumps(review_data.get("emoji_analysis", {})),
        json.dumps(review_data.get("improvements", [])),
        review_data.get("cluster", "neutral_mixed"),
        review_data.get("summary", "")
    ))
    review_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return review_id

def get_all_reviews(product_category: str = None, limit: int = 100):
    conn = get_connection()
    cursor = conn.cursor()
    if product_category:
        cursor.execute("SELECT * FROM reviews WHERE product_category=? ORDER BY created_at DESC LIMIT ?",
                       (product_category, limit))
    else:
        cursor.execute("SELECT * FROM reviews ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = cursor.fetchall()
    conn.close()
    result = []
    for row in rows:
        d = dict(row)
        d["features"] = json.loads(d.get("features_json") or "{}")
        d["emoji_analysis"] = json.loads(d.get("emoji_analysis_json") or "{}")
        d["improvements"] = json.loads(d.get("improvements_json") or "[]")
        result.append(d)
    return result

def get_feature_aggregates(product_category: str = None):
    reviews = get_all_reviews(product_category)
    feature_totals = {}
    for review in reviews:
        if review.get("is_spam"):
            continue
        for feat, data in review.get("features", {}).items():
            if feat not in feature_totals:
                feature_totals[feat] = {"scores": [], "sentiments": {"positive": 0, "negative": 0, "neutral": 0}}
            feature_totals[feat]["scores"].append(data.get("score", 0))
            sentiment = data.get("sentiment", "neutral")
            feature_totals[feat]["sentiments"][sentiment] = feature_totals[feat]["sentiments"].get(sentiment, 0) + 1
    result = {}
    for feat, totals in feature_totals.items():
        scores = totals["scores"]
        result[feat] = {
            "avg_score": round(sum(scores) / len(scores), 3) if scores else 0,
            "count": len(scores),
            "sentiments": totals["sentiments"]
        }
    return result

def get_cluster_summary(product_category: str = None):
    reviews = get_all_reviews(product_category, limit=500)
    clusters = {}
    for r in reviews:
        c = r.get("cluster") or "neutral_mixed"
        if c not in clusters:
            clusters[c] = {"count": 0, "reviews": [], "avg_score": 0, "scores": []}
        clusters[c]["count"] += 1
        clusters[c]["reviews"].append(r.get("text", "")[:100])
        if r.get("overall_score") is not None:
            clusters[c]["scores"].append(r["overall_score"])
    for c in clusters:
        scores = clusters[c]["scores"]
        clusters[c]["avg_score"] = round(sum(scores) / len(scores), 3) if scores else 0
        clusters[c].pop("scores", None)
        clusters[c]["sample_reviews"] = clusters[c]["reviews"][:3]
        clusters[c].pop("reviews", None)
    return clusters

def get_improvement_aggregates(product_category: str = None):
    reviews = get_all_reviews(product_category, limit=500)
    area_counts = {}
    for r in reviews:
        if r.get("is_spam"):
            continue
        for imp in (r.get("improvements") or []):
            area = imp.get("area", "general")
            priority = imp.get("priority", "medium")
            suggestion = imp.get("suggestion", "")
            if area not in area_counts:
                area_counts[area] = {"count": 0, "priority": priority, "suggestions": set()}
            area_counts[area]["count"] += 1
            area_counts[area]["suggestions"].add(suggestion)
    result = []
    for area, data in sorted(area_counts.items(), key=lambda x: -x[1]["count"]):
        result.append({
            "area": area,
            "mention_count": data["count"],
            "priority": data["priority"],
            "top_suggestion": list(data["suggestions"])[0] if data["suggestions"] else ""
        })
    return result

init_db()
