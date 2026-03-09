import asyncio
import json
import time
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET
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


# --- Google News RSS (no API key needed) ---
def fetch_news():
    queries = [
        "Iran US war conflict 2026",
        "Iran oil prices financial markets",
    ]
    all_articles = []
    for q in queries:
        try:
            encoded = urllib.parse.quote(q)
            url = f"https://news.google.com/rss/search?q={encoded}&hl=en-US&gl=US&ceid=US:en"
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=15) as resp:
                xml_data = resp.read().decode("utf-8")
            root = ET.fromstring(xml_data)
            for item in root.findall(".//item"):
                title = item.findtext("title", "")
                link = item.findtext("link", "")
                pub_date = item.findtext("pubDate", "")
                source = item.findtext("source", "")
                # Clean up date
                date_short = pub_date[:16] if pub_date else ""
                all_articles.append({
                    "title": title,
                    "source": source,
                    "date": date_short,
                    "link": link,
                    "snippet": "",
                })
        except Exception as e:
            print(f"News fetch error for '{q}': {e}")

    # Deduplicate by title
    seen = set()
    unique = []
    for a in all_articles:
        t = a.get("title", "")
        if t and t not in seen:
            seen.add(t)
            unique.append(a)
    return unique[:20]


# --- Yahoo Finance via query1 API (no key needed) ---
def fetch_yahoo_quote(symbol):
    """Fetch a single quote from Yahoo Finance."""
    try:
        url = f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}?range=1mo&interval=1d"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        result = data["chart"]["result"][0]
        timestamps = result["timestamp"]
        closes = result["indicators"]["quote"][0]["close"]
        meta = result["meta"]
        price_data = []
        for ts, close in zip(timestamps, closes):
            if close is not None:
                from datetime import datetime, timezone
                dt = datetime.fromtimestamp(ts, tz=timezone.utc)
                price_data.append({
                    "date": dt.strftime("%Y-%m-%d"),
                    "close": round(close, 2)
                })
        return {
            "price_data": price_data,
            "current_price": meta.get("regularMarketPrice", 0),
            "previous_close": meta.get("chartPreviousClose", 0),
            "currency": meta.get("currency", "USD"),
        }
    except Exception as e:
        print(f"Yahoo Finance error for {symbol}: {e}")
        return {"price_data": [], "current_price": 0, "previous_close": 0, "currency": "USD"}


def fetch_markets():
    tickers = {
        "brent_oil":  {"symbol": "BZ=F", "label": "Brent Crude Oil"},
        "wti_oil":    {"symbol": "CL=F", "label": "WTI Crude Oil"},
        "sp500":      {"symbol": "^GSPC", "label": "S&P 500"},
        "gold":       {"symbol": "GC=F", "label": "Gold"},
        "nat_gas":    {"symbol": "NG=F", "label": "Natural Gas"},
        "dxy":        {"symbol": "DX-Y.NYB", "label": "US Dollar Index"},
    }
    market_data = {}
    for key, info in tickers.items():
        quote = fetch_yahoo_quote(info["symbol"])
        market_data[key] = {
            "label": info["label"],
            "symbol": info["symbol"],
            "price_data": quote["price_data"],
            "current_price": quote["current_price"],
            "previous_close": quote["previous_close"],
        }
    return market_data


# --- Background refresh task ---
async def background_refresh():
    while True:
        now = time.time()
        if now - cache["news"]["fetched_at"] >= REFRESH_INTERVAL:
            try:
                loop = asyncio.get_event_loop()
                news = await loop.run_in_executor(None, fetch_news)
                cache["news"]["data"] = news
                cache["news"]["fetched_at"] = time.time()
                print(f"[{time.strftime('%H:%M:%S')}] News refreshed: {len(news)} articles")
            except Exception as e:
                print(f"News fetch error: {e}")

        if now - cache["markets"]["fetched_at"] >= REFRESH_INTERVAL:
            try:
                loop = asyncio.get_event_loop()
                markets = await loop.run_in_executor(None, fetch_markets)
                cache["markets"]["data"] = markets
                cache["markets"]["fetched_at"] = time.time()
                print(f"[{time.strftime('%H:%M:%S')}] Markets refreshed")
            except Exception as e:
                print(f"Markets fetch error: {e}")

        await asyncio.sleep(60)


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
