import asyncio
import json
import subprocess
import time
from pathlib import Path
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, JSONResponse

app = FastAPI()

# --- In-memory cache ---
cache = {
    "news": {"data": None, "fetched_at": 0},
    "markets": {"data": None, "fetched_at": 0},
}
REFRESH_INTERVAL = 300  # 5 minutes

# --- Helper to run pokee-skill ---
def run_skill(command: str, params: dict, timeout: int = 60) -> dict:
    try:
        result = subprocess.run(
            ["pokee-skill", command],
            input=json.dumps(params),
            capture_output=True, text=True, timeout=timeout
        )
        if result.returncode == 0:
            return json.loads(result.stdout)
        return {"error": result.stderr or "skill failed"}
    except Exception as e:
        return {"error": str(e)}


def fetch_news():
    """Fetch latest Iran-US conflict news from Google News."""
    queries = [
        "Iran US war conflict 2026",
        "Iran oil prices financial markets impact",
    ]
    all_articles = []
    for q in queries:
        result = run_skill("google_news.search_google_news", {
            "query": q,
            "language": "en",
            "country_code": "us",
            "time_period": "last_week",
            "limit": 10
        })
        articles = (result.get("data", {}).get("google_news_search_results")
                    or result.get("google_news_search_results", []))
        if isinstance(articles, list):
            all_articles.extend(articles)

    # Deduplicate by title
    seen = set()
    unique = []
    for a in all_articles:
        title = a.get("title", "")
        if title and title not in seen:
            seen.add(title)
            unique.append({
                "title": title,
                "source": a.get("source", ""),
                "date": a.get("date", ""),
                "link": a.get("link", ""),
                "snippet": a.get("snippet", ""),
            })
    return unique[:20]


def fetch_markets():
    """Fetch financial market data from Google Finance."""
    tickers = {
        "brent_oil":  {"query": "BZW00:COMEX", "window": "1M", "label": "Brent Crude Oil"},
        "wti_oil":    {"query": "CLW00:COMEX", "window": "1M", "label": "WTI Crude Oil"},
        "sp500":      {"query": ".INX:INDEXSP", "window": "1M", "label": "S&P 500"},
        "gold":       {"query": "GCW00:COMEX", "window": "1M", "label": "Gold"},
        "nat_gas":    {"query": "NGW00:COMEX", "window": "1M", "label": "Natural Gas"},
        "dxy":        {"query": "DXY:INDEXNYSEGIS", "window": "1M", "label": "US Dollar Index"},
    }
    market_data = {}
    for key, info in tickers.items():
        result = run_skill("google_finance.google_finance_get_stock_price", {
            "query": info["query"],
            "window": info["window"]
        })
        price_data = (result.get("data", {}).get("price_data")
                      or result.get("price_data", []))
        market_data[key] = {
            "label": info["label"],
            "query": info["query"],
            "price_data": price_data if isinstance(price_data, list) else [],
        }
    return market_data


# --- Background refresh task ---
async def background_refresh():
    """Periodically refresh news and market data."""
    while True:
        now = time.time()

        # Refresh news
        if now - cache["news"]["fetched_at"] >= REFRESH_INTERVAL:
            try:
                loop = asyncio.get_event_loop()
                news = await loop.run_in_executor(None, fetch_news)
                cache["news"]["data"] = news
                cache["news"]["fetched_at"] = time.time()
                print(f"[{time.strftime('%H:%M:%S')}] News refreshed: {len(news)} articles")
            except Exception as e:
                print(f"News fetch error: {e}")

        # Refresh markets
        if now - cache["markets"]["fetched_at"] >= REFRESH_INTERVAL:
            try:
                loop = asyncio.get_event_loop()
                markets = await loop.run_in_executor(None, fetch_markets)
                cache["markets"]["data"] = markets
                cache["markets"]["fetched_at"] = time.time()
                print(f"[{time.strftime('%H:%M:%S')}] Markets refreshed")
            except Exception as e:
                print(f"Markets fetch error: {e}")

        await asyncio.sleep(60)  # Check every minute


@app.on_event("startup")
async def startup():
    asyncio.create_task(background_refresh())


# --- API Endpoints ---
@app.get("/api/news")
async def get_news():
    data = cache["news"]["data"]
    return JSONResponse({
        "articles": data or [],
        "fetched_at": cache["news"]["fetched_at"],
        "next_refresh_in": max(0, int(REFRESH_INTERVAL - (time.time() - cache["news"]["fetched_at"]))),
    })


@app.get("/api/markets")
async def get_markets():
    data = cache["markets"]["data"]
    return JSONResponse({
        "markets": data or {},
        "fetched_at": cache["markets"]["fetched_at"],
        "next_refresh_in": max(0, int(REFRESH_INTERVAL - (time.time() - cache["markets"]["fetched_at"]))),
    })


@app.get("/api/status")
async def get_status():
    return JSONResponse({
        "news_fetched_at": cache["news"]["fetched_at"],
        "markets_fetched_at": cache["markets"]["fetched_at"],
        "refresh_interval": REFRESH_INTERVAL,
    })


# --- Serve static files ---
@app.get("/")
async def root():
    return FileResponse(Path(__file__).parent / "index.html")

app.mount("/", StaticFiles(directory=Path(__file__).parent), name="static")
