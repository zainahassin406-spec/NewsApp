const API_KEY = "76f36fd220abc50978daf007f67915c53723bca0ae3313b5c1772ede3894bd42";
const BASE    = "https://apiv2.allsportsapi.com/football/";
let currentTab = 'scorers';
let cache = {};

function getLeagueId() { return document.getElementById('league-select').value; }

function onLeagueChange() {
  const sel  = document.getElementById('league-select');
  const name = sel.options[sel.selectedIndex].dataset.name;
  document.getElementById('league-title').textContent = name.toUpperCase() + ' · STATISTICS';
  document.getElementById('league-logo-wrap').innerHTML = '';
  cache = {};
  loadTab(currentTab);
}

function switchTab(tab, btn) {
  currentTab = tab;
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  loadTab(tab);
}

async function loadTab(tab) {
  const lid = getLeagueId();

  if (cache[lid] && cache[lid][tab]) {
    render(tab, cache[lid][tab]);
    return;
  }

  const labelMap = { scorers: 'Top Scorers', yellow: 'Yellow Cards', red: 'Red Cards' };
  document.getElementById('content').innerHTML = `
    <div class="loading-state">
      <div class="spinner"></div>
      <p>Loading ${labelMap[tab]}...</p>
    </div>`;

  try {
    if (tab === 'scorers') {
      // Topscorers endpoint
      const url  = `${BASE}?met=Topscorers&leagueId=${lid}&APIkey=${API_KEY}`;
      const res  = await fetch(url);
      const data = await res.json();

      if (!data.result || data.result.length === 0) { showEmpty(); return; }

      let players = data.result
        .filter(p => p.goals && parseInt(p.goals) > 0)
        .sort((a, b) => parseInt(b.goals) - parseInt(a.goals))
        .slice(0, 20);

      // enrich with team_logo + player_image via Teams endpoint
      const teamKeys = [...new Set(players.map(p => p.team_key).filter(Boolean))];
      const teamMap  = {};

      await Promise.all(teamKeys.slice(0, 10).map(async (tk) => {
        try {
          const r = await fetch(`${BASE}?met=Teams&teamId=${tk}&APIkey=${API_KEY}`);
          const d = await r.json();
          if (d.result && d.result[0]) {
            const team = d.result[0];
            const pMap = {};
            (team.players || []).forEach(p => {
              pMap[String(p.player_key)] = p.player_image || '';
            });
            teamMap[String(tk)] = { team_logo: team.team_logo || '', players: pMap };
          }
        } catch (e) {}
      }));

      players = players.map(p => {
        const td = teamMap[String(p.team_key)] || {};
        return {
          ...p,
          team_logo:    td.team_logo || '',
          player_image: (td.players && td.players[String(p.player_key)]) || ''
        };
      });

      if (!cache[lid]) cache[lid] = {};
      cache[lid][tab] = players;
      render(tab, players);

    } else {
      // Cards tab — fetch all teams then collect players
      const teamsRes  = await fetch(`${BASE}?met=Teams&leagueId=${lid}&APIkey=${API_KEY}`);
      const teamsData = await teamsRes.json();

      if (!teamsData.result || teamsData.result.length === 0) { showEmpty(); return; }

      let allPlayers = [];
      teamsData.result.forEach(team => {
        (team.players || []).forEach(p => {
          allPlayers.push({
            player_key:          p.player_key,
            player_name:         p.player_name,
            player_image:        p.player_image || '',
            player_yellow_cards: p.player_yellow_cards,
            player_red_cards:    p.player_red_cards,
            player_goals:        p.player_goals,
            team_name:           team.team_name,
            team_key:            team.team_key,
            team_logo:           team.team_logo || ''
          });
        });
      });

      const field = tab === 'yellow' ? 'player_yellow_cards' : 'player_red_cards';
      let players = allPlayers
        .filter(p => p[field] && parseInt(p[field]) > 0)
        .sort((a, b) => parseInt(b[field]) - parseInt(a[field]))
        .slice(0, 20);

      if (players.length === 0) { showEmpty(); return; }

      if (!cache[lid]) cache[lid] = {};
      cache[lid][tab] = players;
      render(tab, players);
    }

    if (!document.getElementById('league-logo-wrap').innerHTML) {
      trySetLeagueLogo(lid);
    }

  } catch (e) {
    console.error(e);
    document.getElementById('content').innerHTML =
      `<div class="empty-state"><i class="fa-solid fa-triangle-exclamation"></i><p>Failed to load data</p></div>`;
  }
}

async function trySetLeagueLogo(lid) {
  try {
    const r = await fetch(`${BASE}?met=Leagues&APIkey=${API_KEY}`);
    const d = await r.json();
    if (d.result) {
      const lg = d.result.find(l => String(l.league_key) === String(lid));
      if (lg && lg.league_logo) {
        document.getElementById('league-logo-wrap').innerHTML =
          `<img class="league-logo" src="${lg.league_logo}" alt="league" onerror="this.parentElement.textContent='⚽'">`;
      }
    }
  } catch (e) {}
}

// ── render — shows goals + yellow + red cards on EVERY card ─────────────────

function render(tab, players) {
  const labelMap = { scorers: 'Top Scorers', yellow: 'Yellow Cards', red: 'Red Cards' };

  let html = `<div class="section-title">${labelMap[tab]}</div>`;

  players.forEach((p, i) => {
    const rankClass = i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : '';

    const photo = p.player_image
      ? `<img class="player-photo" src="${p.player_image}" alt=""
           onerror="this.outerHTML='<div class=player-photo-placeholder><i class=\\'fa-solid fa-user\\'></i></div>'">`
      : `<div class="player-photo-placeholder"><i class="fa-solid fa-user"></i></div>`;

    const teamLogo = p.team_logo
      ? `<img class="team-logo-sm" src="${p.team_logo}" alt="" onerror="this.style.display='none'">`
      : '';

    // Primary stat (big badge, highlighted for this tab)
    let primaryBadge = '';
    if (tab === 'scorers') {
      primaryBadge = `<div class="stat-badge badge-goals"><i class="fa-solid fa-futbol"></i> ${p.goals ?? '—'}</div>`;
    } else if (tab === 'yellow') {
      primaryBadge = `<div class="stat-badge badge-yellow"><span class="card-icon yellow"></span> ${p.player_yellow_cards ?? '—'}</div>`;
    } else {
      primaryBadge = `<div class="stat-badge badge-red"><span class="card-icon red"></span> ${p.player_red_cards ?? '—'}</div>`;
    }

    // Secondary mini stats — always show all three together
    const goals   = p.goals               ?? p.player_goals        ?? 0;
    const yellows = p.player_yellow_cards ?? '—';
    const reds    = p.player_red_cards    ?? '—';

    const miniStats = `
      <div class="mini-stats">
        <span class="mini-stat goals-mini"  title="Goals"><i class="fa-solid fa-futbol"></i> ${goals}</span>
        <span class="mini-stat yellow-mini" title="Yellow Cards"><span class="card-icon yellow" style="width:10px;height:14px;display:inline-block;border-radius:2px;vertical-align:middle;margin-right:2px"></span>${yellows}</span>
        <span class="mini-stat red-mini"    title="Red Cards"><span class="card-icon red" style="width:10px;height:14px;display:inline-block;border-radius:2px;vertical-align:middle;margin-right:2px"></span>${reds}</span>
      </div>`;

    html += `
      <div class="player-card" style="animation-delay:${i * 35}ms">
        <div class="rank ${rankClass}">${i + 1}</div>
        ${photo}
        <div class="player-info">
          <div class="player-name">${p.player_name ?? '—'}</div>
          <div class="team-row">${teamLogo}<span class="team-name-sm">${p.team_name ?? '—'}</span></div>
          ${miniStats}
        </div>
        ${primaryBadge}
      </div>`;
  });

  document.getElementById('content').innerHTML = html;
}

function showEmpty() {
  document.getElementById('content').innerHTML =
    `<div class="empty-state"><i class="fa-regular fa-calendar-xmark"></i><p>No data available</p></div>`;
}

loadTab('scorers');
