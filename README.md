# ReviewIQ v3 — TripleVibes | HackMalenadu26

> **AI-Powered Customer Review Intelligence Platform**
> Multi-language · Emoji Understanding · Spam Visibility · Cluster Analysis · Improvement Roadmap · Review Summaries · Effective Trends

---

## 🆕 What's New in v3

| Feature | Description |
|---|---|
| 🔧 **Owner Improvement Suggestions** | Per-review and aggregate suggestions telling exactly what to fix |
| 🤖 **Spam Reviews Visible** | Dedicated spam section in Reviews page with styled spam cards |
| 🎭 **Emoji Understanding** | AI interprets what each emoji means (😡 = furious, 👍 = approves) |
| 🌿 **Kannada Language Support** | Detect & analyze Kannada (script + transliterated), alongside Hindi & English |
| 📝 **Review Summaries** | Auto-generated plain-English summary for every review |
| 📈 **Effective Trends** | Ranked improvement roadmap showing top complaint areas & actions |
| 🗂️ **Cluster View** | Reviews grouped into 8 clusters: Highly Satisfied → Spam |
| 📡 **Feature Health Radar** | Radar chart showing all feature sentiments at a glance |

---

## 🚀 How to Run

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm 9+

---

### Step 1 — Clone / Extract

```bash
unzip ReviewIQ_v3_TripleVibes.zip
cd ReviewIQ
```

---

### Step 2 — Backend Setup

```bash
cd backend

# Create a virtual environment (recommended)
python -m venv venv

# Activate it
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

#### Optional — Gemini API Key

If you have a Gemini API key, create a `.env` file:

```bash
cp .env.example .env
# Edit .env and set:
# GEMINI_API_KEY=your_actual_key_here
```

If you skip this step, ReviewIQ automatically falls back to the free HuggingFace NLP mode (no key required).

#### Start the backend server

```bash
uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

Test it: open http://localhost:8000 — you should see a JSON response with `"message": "ReviewIQ API v2.0 running"`.

---

### Step 3 — Frontend Setup

Open a **new terminal window** and:

```bash
cd frontend

# Install Node packages
npm install

# Start the dev server
npm start
```

The app will automatically open at **http://localhost:3000**

---

### Step 4 — Load Sample Data (Optional)

Once the app is running, click **"Bulk Upload"** in the sidebar → click **"Load Built-in Dataset (500 reviews)"**. This loads the bundled 500-review dataset in the background. Wait ~60 seconds, then refresh the Dashboard.

---

## 📁 Project Structure

```
ReviewIQ/
├── backend/
│   ├── main.py                    # FastAPI entry point
│   ├── requirements.txt
│   ├── .env.example
│   ├── routers/
│   │   ├── reviews.py             # /api/reviews — analyze, upload, clusters, improvements
│   │   ├── trends.py              # /api/trends — timeseries, anomalies, AI analysis
│   │   ├── alerts.py              # /api/alerts — active alerts, spam surge detection
│   │   └── reports.py             # /api/reports — CSV/JSON export, summary
│   ├── services/
│   │   ├── free_nlp_service.py    # ⭐ Core NLP — sentiment, emoji, Kannada, clusters
│   │   ├── gemini_service.py      # Optional Gemini AI fallback
│   │   ├── db_service.py          # SQLite storage — reviews, clusters, improvements
│   │   └── dedup_service.py       # Near-duplicate detection
│   └── data/
│       └── reviews_500.csv        # Built-in dataset
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx      # Overview + clusters + owner actions
│   │   │   ├── AnalyzePage.jsx    # Single review analyzer
│   │   │   ├── ReviewsPage.jsx    # All reviews — list & cluster view
│   │   │   ├── TrendsPage.jsx     # Timeseries, radar, effective trends
│   │   │   ├── AlertsPage.jsx     # Real-time alerts
│   │   │   ├── UploadPage.jsx     # CSV/JSON bulk upload
│   │   │   ├── ReportsPage.jsx    # Export reports
│   │   │   └── ChatbotPage.jsx    # AI chatbot
│   │   ├── components/
│   │   │   └── Sidebar.jsx
│   │   └── utils/
│   │       └── api.js             # API calls
│   └── package.json
└── README.md
```

---

## 🌐 Multi-Language Support

| Language | Detection Method |
|---|---|
| English | Default / Latin script |
| Hindi | Devanagari Unicode (U+0900–U+097F) |
| Hinglish | Keyword matching (hai, bahut, acha…) |
| Kannada | Kannada Unicode (U+0C80–U+0CFF) |
| Kannada (Latin) | Transliterated keywords (chennagi, thumba, kashtavagide…) |

---

## 🎭 Emoji Interpretation

The system understands 40+ emojis and maps them to sentiment:

| Emoji | Meaning | Score |
|---|---|---|
| 😍 🤩 💯 ❤️ | Loves it / Excellent | +0.9 |
| 👍 😊 🔥 🌟 | Positive / Approves | +0.7 |
| 😡 🤬 👎 💀 | Very Angry / Disgusted | −0.9 |
| 😞 😢 ❌ 🗑️ | Disappointed / Rejects | −0.7 |
| 🤔 😐 🤷 | Neutral / Unsure | 0.0 |

---

## 🗂️ Review Clusters

Reviews are automatically assigned to one of 8 clusters:

| Cluster | Meaning |
|---|---|
| 🌟 Highly Satisfied | Positive + 2+ positive features |
| 😊 Satisfied | Generally positive |
| 😐 Neutral/Mixed | Neither clearly positive nor negative |
| 😞 Dissatisfied | Generally negative |
| 😡 Very Unhappy | Negative + 2+ negative features |
| 🙄 Sarcastic Negative | Sarcasm detected |
| 😍 Emoji-Heavy | 3+ strong emojis used |
| 🤖 Spam | Flagged as spam/bot |

---

## 🔧 Owner Improvement Areas

The system maps negative feature mentions to concrete improvement suggestions:

- **Battery** → Increase mAh / optimize power consumption
- **Packaging** → Switch to double-walled boxes / foam inserts  
- **Delivery** → Renegotiate courier SLAs / add warehouse hubs
- **Quality** → Stricter QC checkpoints / better materials
- **Support** → Reduce first-response time / add live chat
- **Performance** → Profile & optimize processing pipeline
- And more…

---

## 🔌 API Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/reviews/analyze` | Analyze a single review |
| POST | `/api/reviews/upload` | Bulk upload CSV/JSON |
| GET  | `/api/reviews/all` | List all reviews |
| GET  | `/api/reviews/stats` | Stats + clusters + improvements |
| GET  | `/api/reviews/clusters` | Cluster breakdown |
| GET  | `/api/reviews/improvements` | Aggregated improvement actions |
| GET  | `/api/trends/timeseries` | Sentiment over time |
| GET  | `/api/trends/features-over-time` | Feature trend scores |
| GET  | `/api/alerts/active` | Active alert list |
| GET  | `/api/reports/summary` | Summary report |

---

## 🛠️ Troubleshooting

**Backend won't start?**
```bash
pip install --upgrade pip
pip install -r requirements.txt
```

**CORS error in browser?**
Make sure the backend is running on port 8000 and frontend on port 3000.

**No reviews showing?**
Click "Load Built-in Dataset" in the Upload page and wait 60 seconds.

**Kannada not detected?**
Paste text with Kannada Unicode characters (ಕ) or use transliterated words like "chennagi", "thumba", "kashtavagide".

---

## 👥 Team TripleVibes — HackMalenadu 2026
