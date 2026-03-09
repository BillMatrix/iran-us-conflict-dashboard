// === NAVBAR SCROLL & TOGGLE ===
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
});

navToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
});

document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => navLinks.classList.remove('open'));
});

// === ACTIVE NAV LINK ON SCROLL ===
const sections = document.querySelectorAll('section[id], header[id]');
window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const top = section.offsetTop - 150;
        if (window.scrollY >= top) current = section.getAttribute('id');
    });
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + current);
    });
});

// === ANIMATED COUNTERS ===
function animateCounters() {
    document.querySelectorAll('.stat-number[data-target]').forEach(el => {
        const target = parseFloat(el.dataset.target);
        const duration = 2000;
        const start = performance.now();
        const isFloat = target % 1 !== 0;

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = target * eased;
            el.textContent = isFloat ? value.toFixed(2) : Math.floor(value).toLocaleString();
            if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    });
}

const heroObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateCounters();
            heroObserver.disconnect();
        }
    });
}, { threshold: 0.3 });
heroObserver.observe(document.querySelector('.hero'));

// === TIMELINE ANIMATION ===
const timelineObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('visible');
    });
}, { threshold: 0.15 });

document.querySelectorAll('.timeline-item').forEach(item => {
    timelineObserver.observe(item);
});

// === CHART DEFAULTS ===
const chartDefaults = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 800 },
    plugins: {
        legend: { display: false },
        tooltip: {
            backgroundColor: 'rgba(10,10,18,0.95)',
            titleColor: '#fff',
            bodyColor: 'rgba(255,255,255,0.7)',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 8,
        }
    },
    scales: {
        x: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: 'rgba(255,255,255,0.3)', font: { size: 10 }, maxTicksLimit: 8 }
        },
        y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: 'rgba(255,255,255,0.3)', font: { size: 10 } }
        }
    },
    elements: {
        point: { radius: 2, hoverRadius: 5 },
        line: { tension: 0.4, borderWidth: 2 }
    }
};

// === STATIC FALLBACK CHARTS (shown before live data loads) ===
const chartInstances = {};

function createFallbackCharts() {
    const fallbackData = {
        oil: { labels: ['Feb 20','Feb 22','Feb 24','Feb 26','Feb 28','Mar 1','Mar 3','Mar 5','Mar 7','Mar 9'], data: [71.20,71.50,72.10,72.85,73.40,77.74,76.80,78.20,77.90,78.50], color: '#e63946', bg: 'rgba(230,57,70,0.1)', min: 68, max: 82 },
        stock: { labels: ['Feb 20','Feb 22','Feb 24','Feb 26','Feb 28','Mar 1','Mar 3','Mar 5','Mar 7','Mar 9'], data: [5820,5835,5810,5790,5760,5580,5620,5590,5640,5610], color: '#4caf50', bg: 'rgba(76,175,80,0.1)', min: 5400, max: 5900 },
        gold: { labels: ['Feb 20','Feb 22','Feb 24','Feb 26','Feb 28','Mar 1','Mar 3','Mar 5','Mar 7','Mar 9'], data: [2920,2935,2950,2960,2980,3048,3065,3040,3070,3085], color: '#fdd835', bg: 'rgba(253,216,53,0.1)', min: 2880, max: 3120 },
        gas: { labels: ['Feb 20','Feb 22','Feb 24','Feb 26','Feb 28','Mar 1','Mar 3','Mar 5','Mar 7','Mar 9'], data: [3.20,3.25,3.30,3.35,3.50,3.95,4.10,3.90,4.05,3.98], color: '#f77f00', bg: 'rgba(247,127,0,0.1)', min: 2.8, max: 4.5 }
    };

    const chartMap = { oil: 'oilChart', stock: 'stockChart', gold: 'goldChart', gas: 'gasChart' };
    const labelMap = { oil: 'Brent Crude ($/bbl)', stock: 'S&P 500', gold: 'Gold ($/oz)', gas: 'Natural Gas ($/MMBtu)' };

    for (const [key, info] of Object.entries(fallbackData)) {
        const ctx = document.getElementById(chartMap[key]);
        if (!ctx) continue;
        chartInstances[key] = new Chart(ctx.getContext('2d'), {
            type: 'line',
            data: {
                labels: info.labels,
                datasets: [{ label: labelMap[key], data: info.data, borderColor: info.color, backgroundColor: info.bg, fill: true }]
            },
            options: { ...chartDefaults, scales: { ...chartDefaults.scales, y: { ...chartDefaults.scales.y, min: info.min, max: info.max } } }
        });
    }
}

createFallbackCharts();

// === DUPLICATE TICKER FOR INFINITE SCROLL ===
const ticker = document.querySelector('.ticker');
if (ticker) ticker.innerHTML += ticker.innerHTML;

// === FADE IN CARDS ON SCROLL ===
const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, { threshold: 0.1 });

document.querySelectorAll('.event-card, .market-card, .global-card, .analysis-card, .metric, .scenario').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'all 0.6s ease';
    fadeObserver.observe(el);
});

// ============================================================
// === LIVE DATA FETCHING ===
// ============================================================

const POLL_INTERVAL = 30000; // Check API every 30s (backend caches for 5 min)
let lastNewsFetchedAt = 0;
let lastMarketsFetchedAt = 0;

// --- NEWS ---
async function fetchNews() {
    try {
        const res = await fetch('/api/news');
        if (!res.ok) throw new Error('API error');
        const json = await res.json();

        if (json.fetched_at === lastNewsFetchedAt) {
            updateRefreshCountdown(json.next_refresh_in);
            return; // No new data
        }
        lastNewsFetchedAt = json.fetched_at;

        renderNews(json.articles);
        updateTicker(json.articles);
        updateRefreshStatus('Updated just now');
        updateRefreshCountdown(json.next_refresh_in);
    } catch (e) {
        console.warn('News fetch failed:', e);
        updateRefreshStatus('Waiting for data...');
    }
}

function renderNews(articles) {
    const grid = document.getElementById('newsGrid');
    if (!articles || articles.length === 0) {
        grid.innerHTML = '<div class="news-loading"><p>No recent articles found. Will retry shortly.</p></div>';
        return;
    }

    grid.innerHTML = articles.map(a => `
        <a class="news-card" href="${escapeHtml(a.link)}" target="_blank" rel="noopener">
            <div class="news-source">${escapeHtml(a.source)}</div>
            <div class="news-title">${escapeHtml(a.title)}</div>
            ${a.snippet ? `<div class="news-snippet">${escapeHtml(a.snippet)}</div>` : ''}
            <div class="news-date">${escapeHtml(a.date)}</div>
        </a>
    `).join('');

    // Animate in
    grid.querySelectorAll('.news-card').forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(10px)';
        card.style.transition = `all 0.4s ease ${i * 0.05}s`;
        requestAnimationFrame(() => {
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        });
    });
}

function updateTicker(articles) {
    const ticker = document.querySelector('.ticker');
    if (!ticker || !articles || articles.length === 0) return;

    const headlines = articles.slice(0, 8).map(a => `<span>${escapeHtml(a.title)}</span>`).join('');
    ticker.innerHTML = headlines + headlines; // Duplicate for infinite scroll
}

// --- MARKETS ---
async function fetchMarkets() {
    try {
        const res = await fetch('/api/markets');
        if (!res.ok) throw new Error('API error');
        const json = await res.json();

        if (json.fetched_at === lastMarketsFetchedAt) return;
        lastMarketsFetchedAt = json.fetched_at;

        renderLiveTickers(json.markets);
        updateChartsFromLiveData(json.markets);
    } catch (e) {
        console.warn('Markets fetch failed:', e);
    }
}

function renderLiveTickers(markets) {
    const container = document.getElementById('liveTickers');
    if (!markets || Object.keys(markets).length === 0) {
        container.innerHTML = '<div class="news-loading"><p>Loading market data...</p></div>';
        return;
    }

    const cards = [];
    for (const [key, info] of Object.entries(markets)) {
        const prices = info.price_data;
        if (!prices || prices.length === 0) continue;

        // Try to find the latest price
        const latest = getLatestPrice(prices);
        const first = getFirstPrice(prices);
        const change = first > 0 ? ((latest - first) / first * 100) : 0;
        const isPositive = change >= 0;

        cards.push(`
            <div class="live-ticker-card flash-update" id="ticker-${key}">
                <div class="live-ticker-label">${escapeHtml(info.label)}</div>
                <div class="live-ticker-price">${formatPrice(latest, key)}</div>
                <div class="live-ticker-change ${isPositive ? 'positive' : 'negative'}">
                    ${isPositive ? '+' : ''}${change.toFixed(2)}% over period
                </div>
                <div class="live-ticker-chart"><canvas id="miniChart-${key}"></canvas></div>
            </div>
        `);
    }

    container.innerHTML = cards.join('');

    // Draw mini sparkline charts
    for (const [key, info] of Object.entries(markets)) {
        const prices = info.price_data;
        if (!prices || prices.length === 0) continue;
        const canvas = document.getElementById(`miniChart-${key}`);
        if (!canvas) continue;

        const priceValues = extractPrices(prices);
        const colorMap = { brent_oil: '#e63946', wti_oil: '#e63946', sp500: '#4caf50', gold: '#fdd835', nat_gas: '#f77f00', dxy: '#1976d2' };
        const color = colorMap[key] || '#f77f00';

        new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: priceValues.map((_, i) => i),
                datasets: [{ data: priceValues, borderColor: color, backgroundColor: color.replace(')', ',0.1)').replace('rgb', 'rgba'), fill: true, borderWidth: 1.5 }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false } },
                elements: { point: { radius: 0 }, line: { tension: 0.4 } }
            }
        });
    }
}

function updateChartsFromLiveData(markets) {
    const mapping = {
        brent_oil: 'oil',
        sp500: 'stock',
        gold: 'gold',
        nat_gas: 'gas'
    };

    for (const [apiKey, chartKey] of Object.entries(mapping)) {
        const chart = chartInstances[chartKey];
        const marketInfo = markets[apiKey];
        if (!chart || !marketInfo || !marketInfo.price_data || marketInfo.price_data.length === 0) continue;

        const prices = marketInfo.price_data;
        const labels = extractLabels(prices);
        const values = extractPrices(prices);

        if (values.length > 0) {
            chart.data.labels = labels;
            chart.data.datasets[0].data = values;
            // Auto-scale Y axis
            const min = Math.min(...values);
            const max = Math.max(...values);
            const padding = (max - min) * 0.15 || 1;
            chart.options.scales.y.min = Math.floor(min - padding);
            chart.options.scales.y.max = Math.ceil(max + padding);
            chart.update('none');
        }
    }

    // Update hero stat for brent oil if available
    if (markets.brent_oil && markets.brent_oil.price_data && markets.brent_oil.price_data.length > 0) {
        const latestOil = getLatestPrice(markets.brent_oil.price_data);
        if (latestOil > 0) {
            const heroOil = document.querySelector('.hero-stat .stat-number[data-target]');
            if (heroOil && heroOil.dataset.target === '77.74') {
                heroOil.textContent = latestOil.toFixed(2);
                heroOil.dataset.target = latestOil.toFixed(2);
            }
        }
    }
}

// --- HELPERS ---
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function getLatestPrice(prices) {
    for (let i = prices.length - 1; i >= 0; i--) {
        const p = prices[i];
        const val = p.price || p.close || p.Close || p.value || p.Value;
        if (val != null && !isNaN(val)) return parseFloat(val);
    }
    return 0;
}

function getFirstPrice(prices) {
    for (let i = 0; i < prices.length; i++) {
        const p = prices[i];
        const val = p.price || p.close || p.Close || p.value || p.Value;
        if (val != null && !isNaN(val)) return parseFloat(val);
    }
    return 0;
}

function extractPrices(prices) {
    return prices
        .map(p => parseFloat(p.price || p.close || p.Close || p.value || p.Value))
        .filter(v => !isNaN(v));
}

function extractLabels(prices) {
    return prices.map(p => {
        const d = p.date || p.Date || p.timestamp || '';
        if (!d) return '';
        // Try to format nicely
        try {
            const dt = new Date(d);
            if (!isNaN(dt)) return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } catch (_) {}
        return String(d).slice(0, 10);
    });
}

function formatPrice(val, key) {
    if (key === 'sp500' || key === 'dxy') return val.toFixed(0).toLocaleString();
    return '$' + val.toFixed(2);
}

function updateRefreshStatus(msg) {
    const el = document.getElementById('refreshStatus');
    if (el) el.textContent = msg;
}

function updateRefreshCountdown(seconds) {
    const el = document.getElementById('refreshCountdown');
    if (el) el.textContent = seconds;
}

// --- COUNTDOWN TIMER ---
let countdownInterval = null;
function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(() => {
        const el = document.getElementById('refreshCountdown');
        if (!el) return;
        let val = parseInt(el.textContent);
        if (isNaN(val) || val <= 0) return;
        el.textContent = val - 1;
    }, 1000);
}

// --- MAIN POLL LOOP ---
async function pollData() {
    await Promise.all([fetchNews(), fetchMarkets()]);
}

// Initial fetch + start polling
pollData();
startCountdown();
setInterval(pollData, POLL_INTERVAL);
