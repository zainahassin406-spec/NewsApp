const API_KEY = '76f36fd220abc50978daf007f67915c53723bca0ae3313b5c1772ede3894bd42';

function getZoneClass(pos, total) {
  if (pos <= 4) return 'champ';
  if (pos === 5) return 'europa';
  if (pos === 6) return 'conf';
  if (pos > total - 3) return 'relegation';
  return '';
}

function renderForm(form) {
  if (!form) return '<div class="form-cell">—</div>';
  const results = form.trim().split('').filter(c => ['W','D','L'].includes(c)).slice(-5);
  return `<div class="form-cell">${results.map(r => `<div class="form-dot ${r}">${r}</div>`).join('')}</div>`;
}


function extractStandings(data) {
  if (!data || data.success !== 1 || !data.result) return null;
  const r = data.result;

  if (Array.isArray(r.total) && r.total.length > 0) return r.total;

  if (Array.isArray(r) && r.length > 0) return r;

  if (typeof r === 'object') {
    for (const key of Object.keys(r)) {
      if (Array.isArray(r[key]) && r[key].length > 0 && r[key][0].standing_team) {
        return r[key];
      }
    }
  }

  return null;
}

function renderTable(standings) {
  if (!standings || standings.length === 0) {
    return '<div class="error-msg">No standings data available.</div>';
  }

  const total = standings.length;

  return `
    <table>
      <thead>
        <tr>
          <th colspan="2">Pos</th>
          <th>Team</th>
          <th>Pl</th>
          <th>W</th>
          <th>D</th>
          <th>L</th>
          <th class="gf-col">GF</th>
          <th class="ga-col">GA</th>
          <th>GD</th>
          <th>Pts</th>
          <th class="form-col">Form</th>
        </tr>
      </thead>
      <tbody>
        ${standings.map((team, i) => {
          const pos = parseInt(team.standing_place) || (i + 1);
          const zone = getZoneClass(pos, total);
          const gd = parseInt(team.standing_GD) || 0;
          const gdClass = gd > 0 ? 'gd-pos' : gd < 0 ? 'gd-neg' : 'gd-zero';
          const gdStr = gd > 0 ? `+${gd}` : `${gd}`;

          return `
            <tr class="${zone}" style="animation-delay:${i * 30}ms">
              <td>
                <div class="pos-cell">
                  <div class="pos-bar"></div>
                  <span class="pos-num">${pos}</span>
                </div>
              </td>
              <td></td>
              <td>
                <div class="team-cell">
                  <img src="${team.team_logo || ''}" alt="${team.standing_team}" onerror="this.style.display='none'">
                  <span class="team-name">${team.standing_team}</span>
                </div>
              </td>
              <td>${team.standing_PL || 0}</td>
              <td>${team.standing_W  || 0}</td>
              <td>${team.standing_D  || 0}</td>
              <td>${team.standing_L  || 0}</td>
              <td class="gf-col">${team.standing_F || 0}</td>
              <td class="ga-col">${team.standing_A || 0}</td>
              <td class="${gdClass}">${gdStr}</td>
              <td class="pts">${team.standing_PTS || 0}</td>
              <td class="form-col">${renderForm(team.standing_form)}</td>
            </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

async function loadStandings(leagueId) {
  document.getElementById('table-container').innerHTML =
    '<div class="loading"><div class="spinner"></div>Loading Standings...</div>';

  try {
    const url = `https://apiv2.allsportsapi.com/football/?met=Standings&leagueId=${leagueId}&APIkey=${API_KEY}`;
    const res  = await fetch(url);
    const data = await res.json();
    console.log('API Response:', data);

    const standings = extractStandings(data);

    if (!standings) {
      console.error('Could not extract standings. Full response:', JSON.stringify(data));
      document.getElementById('table-container').innerHTML =
        '<div class="error-msg">⚠ Failed to load standings. Check console for details.</div>';
      return;
    }

    document.getElementById('table-container').innerHTML = renderTable(standings);

    if (standings[0]?.league_season) {
      document.getElementById('season-label').textContent = standings[0].league_season;
    }

  } catch (err) {
    console.error('Fetch error:', err);
    document.getElementById('table-container').innerHTML =
      '<div class="error-msg">⚠ Failed to load standings.</div>';
  }
}

document.querySelectorAll('.league-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.league-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');

    const leagueId = tab.dataset.league;
    const name     = tab.dataset.name;
    const logo     = tab.querySelector('img').src;

    document.getElementById('league-title').innerHTML = `${name} <span id="season-label"></span>`;
    document.getElementById('league-logo').src = logo;

    loadStandings(leagueId);
  });
});

loadStandings(302);