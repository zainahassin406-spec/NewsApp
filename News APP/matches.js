const API_KEY = "76f36fd220abc50978daf007f67915c53723bca0ae3313b5c1772ede3894bd42";
let allMatches   = [];
let currentFilter = 'all';
let teamQuery    = '';

const now  = new Date();
const year = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
document.getElementById('date-from').value = `${year}-07-01`;
document.getElementById('date-to').value   = `${year + 1}-06-30`;

function onLeagueChange() {
  const sel  = document.getElementById('league-select');
  const name = sel.options[sel.selectedIndex].dataset.name;
  document.getElementById('league-title').textContent = name.toUpperCase();
  loadMatches();
}

// Called on every keystroke in team input — live filter without new API call
function onTeamInput() {
  teamQuery = document.getElementById('team-search').value.trim().toLowerCase();
  renderMatches(currentFilter);
}

async function loadMatches() {
  const leagueId = document.getElementById('league-select').value;
  const fromDate = document.getElementById('date-from').value;
  const toDate   = document.getElementById('date-to').value;
  teamQuery      = document.getElementById('team-search').value.trim().toLowerCase();

  if (!fromDate || !toDate) { alert('Please select both dates'); return; }

  document.getElementById('content').innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Loading Matches...</p>
    </div>`;

  try {
    const url  = `https://apiv2.allsportsapi.com/football/?met=Fixtures&leagueId=${leagueId}&from=${fromDate}&to=${toDate}&APIkey=${API_KEY}`;
    const res  = await fetch(url);
    const data = await res.json();

    if (!data.result || data.result.length === 0) { showEmpty(); return; }

    allMatches = data.result;
    updateCounts();
    renderMatches(currentFilter);

    const logo = allMatches[0]?.league_logo;
    if (logo) {
      document.getElementById('league-logo-wrap').innerHTML =
        `<img class="league-logo" src="${logo}" alt="league" onerror="this.parentElement.textContent='⚽'">`;
    }

  } catch(e) {
    document.getElementById('content').innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-triangle-exclamation"></i>
        <p>Failed to load matches</p>
      </div>`;
  }
}

function getStatus(m) {
  const s = m.event_status;
  if (s === 'Finished')   return 'finished';
  if (s === 'inprogress') return 'live';
  return 'upcoming';
}

function updateCounts() {
  document.getElementById('count-live').textContent     = allMatches.filter(m => getStatus(m) === 'live').length;
  document.getElementById('count-finished').textContent = allMatches.filter(m => getStatus(m) === 'finished').length;
  document.getElementById('count-upcoming').textContent = allMatches.filter(m => getStatus(m) === 'upcoming').length;
  document.getElementById('count-total').textContent    = allMatches.length;
}

function filterMatches(filter, btn) {
  currentFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderMatches(filter);
}

// Apply both status filter AND team search together
function getFilteredMatches(filter) {
  let list = filter === 'all' ? allMatches : allMatches.filter(m => getStatus(m) === filter);
  if (teamQuery) {
    list = list.filter(m =>
      (m.event_home_team || '').toLowerCase().includes(teamQuery) ||
      (m.event_away_team || '').toLowerCase().includes(teamQuery)
    );
  }
  return list;
}

function renderMatches(filter) {
  const filtered = getFilteredMatches(filter);

  if (filtered.length === 0) { showEmpty(filter, teamQuery); return; }

  const rounds = {};
  filtered.forEach(m => {
    const r = m.event_round || 'Other';
    if (!rounds[r]) rounds[r] = [];
    rounds[r].push(m);
  });

  let html = '';
  Object.keys(rounds)
    .sort((a, b) => (parseInt(a) || 999) - (parseInt(b) || 999))
    .forEach((round, ri) => {
      html += `<div class="round-group">
        <div class="round-label">
          <i class="fa-solid fa-circle-dot"></i>
          Round ${round}
        </div>`;
      rounds[round].forEach((m, mi) => {
        html += buildMatchCard(m, getStatus(m), ri * 20 + mi);
      });
      html += `</div>`;
    });

  document.getElementById('content').innerHTML = html;
}

function buildMatchCard(m, status, delay) {
  const homeLogo = m.home_team_logo
    ? `<img class="team-logo" src="${m.home_team_logo}" alt="" onerror="this.outerHTML='<div class=team-logo-placeholder></div>'">`
    : `<div class="team-logo-placeholder"></div>`;

  const awayLogo = m.away_team_logo
    ? `<img class="team-logo" src="${m.away_team_logo}" alt="" onerror="this.outerHTML='<div class=team-logo-placeholder></div>'">`
    : `<div class="team-logo-placeholder"></div>`;

  let centerHtml = '';

  if (status === 'finished') {
    centerHtml = `
      <div class="score-display">${m.event_final_result ?? '- -'}</div>
      <div class="ft-label">FT</div>`;

  } else if (status === 'live') {
    centerHtml = `
      <div class="score-display live-score">${m.event_final_result ?? '0 - 0'}</div>
      <div class="live-badge">LIVE ${m.event_status_time ?? ''}'</div>`;

  } else {
    const timeStr = m.event_time ?? '--:--';
    const dateStr = m.event_date
      ? new Date(m.event_date).toLocaleDateString('en-GB', { day:'2-digit', month:'short' })
      : '---';
    centerHtml = `
      <div class="match-vs">VS</div>
      <div class="match-time">${timeStr}</div>
      <div class="match-date-label">${dateStr}</div>`;
  }

  // Highlight matching team name if team filter active
  function highlight(name) {
    if (!teamQuery) return name;
    const re = new RegExp(`(${teamQuery.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi');
    return name.replace(re, '<mark>$1</mark>');
  }

  return `
    <div class="match-card ${status === 'live' ? 'live-card' : ''}"
         style="animation-delay:${delay * 25}ms">
      <div class="team-home">
        ${homeLogo}
        <div class="team-name">${highlight(m.event_home_team)}</div>
      </div>
      <div class="match-center">${centerHtml}</div>
      <div class="team-away">
        ${awayLogo}
        <div class="team-name">${highlight(m.event_away_team)}</div>
      </div>
    </div>`;
}

function showEmpty(filter = '', team = '') {
  let msg  = 'No matches found';
  let icon = 'fa-regular fa-calendar-xmark';

  if (team) {
    msg  = `No matches found for "${team}"`;
    icon = 'fa-solid fa-magnifying-glass';
  } else if (filter === 'live') {
    msg  = 'No live matches right now';
    icon = 'fa-solid fa-circle-dot';
  } else if (filter === 'upcoming') {
    msg  = 'No upcoming matches';
    icon = 'fa-regular fa-clock';
  } else if (filter === 'finished') {
    msg  = 'No finished matches';
    icon = 'fa-solid fa-flag-checkered';
  }

  document.getElementById('content').innerHTML = `
    <div class="empty-state">
      <i class="${icon}"></i>
      <p>${msg}</p>
    </div>`;
}

loadMatches();

setInterval(() => {
  if (allMatches.some(m => getStatus(m) === 'live')) loadMatches();
}, 60000);
