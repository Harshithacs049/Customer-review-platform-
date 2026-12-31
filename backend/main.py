from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
load_dotenv()

from routers import reviews, trends, reports, alerts

app = FastAPI(title="ReviewIQ API", version="2.0.0",
              description="AI-Powered Customer Review Intelligence — Hack Malenadu 26")

app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(reviews.router, prefix="/api/reviews", tags=["Reviews"])
app.include_router(trends.router,  prefix="/api/trends",  tags=["Trends"])
app.include_router(reports.router, prefix="/api/reports", tags=["Reports"])
app.include_router(alerts.router,  prefix="/api/alerts",  tags=["Alerts"])

@app.get("/")
def root():
    import os
    has_gemini = bool(os.getenv("GEMINI_API_KEY",""))
    return {"message": "ReviewIQ API v2.0 running",
            "analysis_mode": "gemini" if has_gemini else "free_nlp_no_key_needed",
            "endpoints": ["/api/reviews", "/api/trends", "/api/reports", "/api/alerts"]}
