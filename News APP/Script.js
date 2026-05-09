// News categories — Sports, Politics, Economy, Entertainment, Technology
var apikey = '65e9fb299271ffc9d38c812919da19db';

function fetchNews(category, gridId) {
  fetch('https://gnews.io/api/v4/top-headlines?category=' + category + '&lang=en&max=10&apikey=' + apikey)
    .then(function(r) { return r.json(); })
    .then(function(data) {
      if (!data.articles || data.articles.length === 0) {
        document.getElementById(gridId).innerHTML = '<p style="color:var(--muted);padding:1rem">No articles available.</p>';
        return;
      }
      var html = '';
      for (var i = 0; i < data.articles.length; i++) {
        var a = data.articles[i];
        html += '<div class="news-card">' +
                  '<img src="' + (a.image || '') + '" onerror="this.style.display=\'none\'">' +
                  '<h3>' + a.title + '</h3>' +
                  '<p>' + (a.description || '') + '</p>' +
                  '<a href="' + a.url + '" target="_blank">Read More</a>' +
                '</div>';
      }
      document.getElementById(gridId).innerHTML = html;
    })
    .catch(function() {
      document.getElementById(gridId).innerHTML = '<p style="color:var(--muted);padding:1rem">Failed to load news.</p>';
    });
}

fetchNews('sports',        'sports-grid');
// fetchNews('politics',      'politics-grid');
fetchNews('business',      'economy-grid');       // GNews uses 'business' for economy
fetchNews('entertainment', 'entertainment-grid');
fetchNews('technology',    'technology-grid');
