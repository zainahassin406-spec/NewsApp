// weather

async function updateWeather(lat, lon) {
    const APIkey = '89403e767595e5163f80bb379368daf2';
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${APIkey}&units=metric&lang=ar`;

    try {
        const response = await fetch(url);
        const data = await response.json();

        if (data.cod !== 200) {
            document.getElementById('weather-desc').innerText = 'المدينة مش موجودة';
            return;
        }

        document.getElementById('weather-temp').innerText = `${data.main.temp}°C`;
        document.getElementById('weather-desc').innerText = data.weather[0].description;
        document.getElementById('w-humidity').innerText = `${data.main.humidity}%`;
        document.getElementById('w-wind').innerText = `${data.wind.speed} km/h`;
        document.getElementById('w-feels').innerText = `${data.main.feels_like}°C`;

        const iconCode = data.weather[0].icon;
        const iconUrl = `https://openweathermap.org/img/wn/${iconCode}@2x.png`;
        const weatherCircle = document.getElementById('weather-icon');
        weatherCircle.innerHTML = `<img src="${iconUrl}" alt="weather-icon">`;

        weatherCircle.classList.remove('weather-sunny', 'weather-clouds', 'weather-rain');
        const mainWeather = data.weather[0].main.toLowerCase();
        if (mainWeather.includes('cloud')) weatherCircle.classList.add('weather-clouds');
        else if (mainWeather.includes('rain') || mainWeather.includes('drizzle')) weatherCircle.classList.add('weather-rain');
        else if (mainWeather.includes('clear')) weatherCircle.classList.add('weather-sunny');

    } catch (error) {
        console.error(error);
        document.getElementById('weather-desc').innerText = 'حصل خطأ';
    }
}

// Single initWeather — no duplicate
function initWeather() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => updateWeather(position.coords.latitude, position.coords.longitude),
            (error) => {
                console.warn('Location denied, falling back to Cairo.', error);
                updateWeather(30.0444, 31.2357);
            }
        );
    } else {
        console.warn('Geolocation not supported, falling back to Cairo.');
        updateWeather(30.0444, 31.2357);
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initWeather);
} else {
    initWeather();
}

// ── coins ────────────────────────────────────────────────────────────────────

const CURRENCIES = [
  { symbol: '<i class="fa-solid fa-coins"></i>', name: "US Dollar",   code: "USD" },
  { symbol: '<i class="fa-solid fa-coins"></i>', name: "Saudi Riyal", code: "SAR" },
];

let rates        = {};
let currentIndex = 0;
let activeTab    = 'USD';

async function getRates() {
  try {
    const resUSD  = await fetch('https://v6.exchangerate-api.com/v6/97e8ddd685eb37ffb2e8342d/latest/USD');
    const dataUSD = await resUSD.json();
    const resSAR  = await fetch('https://v6.exchangerate-api.com/v6/97e8ddd685eb37ffb2e8342d/latest/SAR');
    const dataSAR = await resSAR.json();
    rates = { USD: dataUSD.conversion_rates.EGP, SAR: dataSAR.conversion_rates.EGP };
  } catch(e) { console.error('Rates fetch failed:', e); }
}

function showNext() {
  if (!rates || Object.keys(rates).length === 0) return;
  const card = document.getElementById('curr-card');
  const symbolEl = document.getElementById('curr-symbol');
  const rateEl   = document.getElementById('curr-rate');
  const nameEl   = document.getElementById('curr-name');
  if (!card) return;

  card.style.opacity   = '0';
  card.style.transform = 'translateY(8px)';

  setTimeout(() => {
    const { symbol, name, code } = CURRENCIES[currentIndex];
    symbolEl.innerHTML = symbol;
    rateEl.textContent = rates[code] ? rates[code].toFixed(2) + ' EGP' : '--';
    nameEl.textContent = name;
    card.style.opacity   = '1';
    card.style.transform = 'translateY(0)';
    currentIndex = (currentIndex + 1) % CURRENCIES.length;
  }, 300);
}

// Converter — called from inline onclick="setTab('USD')" in HTML
function setTab(code) {
  activeTab = code;
  document.querySelectorAll('.conv-tab').forEach(b => {
    b.classList.toggle('active', b.textContent.trim() === code);
  });
  const inp = document.getElementById('conv-input');
  const res = document.getElementById('conv-result');
  if (inp) inp.value = '';
  if (res) res.textContent = '—';
}

function convertNow() {
  if (!rates[activeTab]) return;
  const amount = parseFloat(document.getElementById('conv-input').value);
  const result = document.getElementById('conv-result');
  if (!amount || amount <= 0) { result.textContent = 'Enter correct amount'; return; }
  const egp = (amount * rates[activeTab]).toFixed(2);
  result.textContent = `${amount} ${activeTab} = ${Number(egp).toLocaleString()} EGP`;
}

document.addEventListener('DOMContentLoaded', () => {
  const convInput = document.getElementById('conv-input');
  if (convInput) convInput.addEventListener('keydown', e => { if (e.key === 'Enter') convertNow(); });
});

async function initCoins() {
  await getRates();
  showNext();
  setInterval(showNext, 4000);
  setInterval(getRates, 10 * 60 * 1000);
}
initCoins();

// ── live matches ─────────────────────────────────────────────────────────────

async function fetchLiveMatches() {
  const container = document.getElementById('live-matches');
  if (!container) return;
  try {
    const res = await fetch('https://apiv2.allsportsapi.com/football/?met=Livescore&APIkey=76f36fd220abc50978daf007f67915c53723bca0ae3313b5c1772ede3894bd42');
    const data = await res.json();
    const matches = data.result;

    if (!matches || matches.length === 0) {
      container.innerHTML = '<div style="text-align:center;color:var(--muted);font-size:.8rem;padding:10px">No live matches right now</div>';
      return;
    }

    container.innerHTML = `
      <div class="widget-title"><i class="fa-solid fa-circle" style="color:#ff4444;font-size:0.55rem;vertical-align:middle;margin-right:4px"></i> Live Matches</div>
      ${matches.map(m => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,0.07);">
          <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;">
            <img src="${m.home_team_logo || ''}" onerror="this.style.display='none'" style="width:22px;height:22px;object-fit:contain;flex-shrink:0;">
            <span style="font-size:.78rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${m.event_home_team}</span>
          </div>
          <div style="text-align:center;padding:0 8px;flex-shrink:0;">
            <div style="font-size:.85rem;font-weight:700;color:#00d68f;white-space:nowrap;">${m.event_final_result || '0 - 0'}</div>
            <div style="font-size:.65rem;color:var(--muted);">${m.event_status}'</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0;justify-content:flex-end;">
            <span style="font-size:.78rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:right;">${m.event_away_team}</span>
            <img src="${m.away_team_logo || ''}" onerror="this.style.display='none'" style="width:22px;height:22px;object-fit:contain;flex-shrink:0;">
          </div>
        </div>
      `).join('')}`;
  } catch (err) {
    if (container) container.innerHTML = '<div style="text-align:center;color:var(--muted);font-size:.8rem;padding:10px">Failed to load</div>';
  }
}

fetchLiveMatches();
setInterval(fetchLiveMatches, 30000);
