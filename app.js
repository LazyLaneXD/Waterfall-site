import { games as localGames, startGame } from './games.js';
import { embeddedGames } from './embedded-games.js';
import { browse } from './proxy-client.js';
import { wispUrl } from './config.js';

const $ = (selector) => document.querySelector(selector);
const games = [...embeddedGames, ...localGames];
const gate = $('#gate');
const app = $('#app');
const storage = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The site still works without persistent storage. */ }
  },
};
let favorites = storage.get('waterfall-favorites', []);
if (!Array.isArray(favorites)) favorites = [];
let currentCategory = 'All';
let currentGame = null;
let stopGame = null;

function enter() {
  gate.hidden = true;
  app.hidden = false;
  route();
}

if (storage.get('waterfall-unlocked', false) === true) enter();
$('#gate-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if ($('#pin').value.trim() !== '5121') {
    $('#gate-message').textContent = 'That PIN is not quite right. Try again!';
    return;
  }
  $('#gate-message').style.color = '#4d378b';
  $('#gate-message').textContent = 'Loading Waterfall...';
  $('#gate-form button').disabled = true;
  storage.set('waterfall-unlocked', true);
  setTimeout(enter, 700);
});
$('#reset-gate').addEventListener('click', () => {
  storage.set('waterfall-unlocked', false);
  location.reload();
});

function card(game) {
  const favorite = favorites.includes(game.id);
  return `<article class="game-card">
    <div class="game-art" style="background:${game.color}"><small>${game.category.toUpperCase()} / ${game.number}</small><span class="game-symbol">${game.symbol}</span><span class="art-corner">✳</span></div>
    <div class="card-body"><div class="card-top"><h3>${game.name}</h3><button class="favorite-button ${favorite ? 'is-favorite' : ''}" data-favorite="${game.id}" aria-label="${favorite ? 'Remove' : 'Add'} ${game.name} ${favorite ? 'from' : 'to'} favorites" aria-pressed="${favorite}">${favorite ? '♥' : '♡'}</button></div><p>${game.description}</p><div class="card-bottom"><span>✦ ${game.category.toUpperCase()}</span><button class="play-button" data-play="${game.id}">PLAY ↗</button></div></div>
  </article>`;
}

function render() {
  $('#featured-grid').innerHTML = games.slice(0, 4).map(card).join('');
  $('#nav-count').textContent = games.length;
  const favoritePage = location.hash === '#favorites';
  const search = $('#game-search').value.trim().toLowerCase();
  const filtered = games.filter((game) => (!favoritePage || favorites.includes(game.id))
    && (currentCategory === 'All' || game.category === currentCategory)
    && `${game.name} ${game.description} ${game.category}`.toLowerCase().includes(search));
  $('#library-grid').innerHTML = filtered.map(card).join('');
  $('#results-count').textContent = `${filtered.length} ${filtered.length === 1 ? 'GAME' : 'GAMES'} / READY TO PLAY`;
  $('#empty-state').hidden = filtered.length !== 0;
  $('#category-filters').innerHTML = ['All', ...new Set(games.map((game) => game.category))]
    .map((category) => `<button type="button" class="${category === currentCategory ? 'active' : ''}" data-category="${category}" aria-pressed="${category === currentCategory}">${category}</button>`).join('');
}

function route() {
  const page = ['games', 'favorites', 'browser'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'home';
  $('#home-section').hidden = page !== 'home';
  $('#library-section').hidden = page !== 'games' && page !== 'favorites';
  $('#browser-section').hidden = page !== 'browser';
  $('#library-title').innerHTML = page === 'favorites' ? 'Your favorites<span>.</span>' : 'All games<span>.</span>';
  $('#library-crumb').textContent = page === 'favorites' ? 'FAVORITES' : 'ALL GAMES';
  $('#library-description').textContent = page === 'favorites' ? 'All your saved games, right where you left them.' : 'Find your next favorite way to take five.';
  document.querySelectorAll('[data-page]').forEach((link) => {
    link.classList.toggle('active', link.dataset.page === page);
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  currentCategory = 'All';
  $('#game-search').value = '';
  render();
}
window.addEventListener('hashchange', route);
$('#game-search').addEventListener('input', render);
document.addEventListener('click', (event) => {
  const favorite = event.target.closest('[data-favorite]');
  const play = event.target.closest('[data-play]');
  const category = event.target.closest('[data-category]');
  if (favorite) {
    const id = favorite.dataset.favorite;
    favorites = favorites.includes(id) ? favorites.filter((item) => item !== id) : [...favorites, id];
    storage.set('waterfall-favorites', favorites);
    render();
  } else if (play) {
    currentGame = games.find((game) => game.id === play.dataset.play);
    if (!currentGame) return;
    $('#game-title').textContent = currentGame.name;
    $('#game-instructions').textContent = currentGame.instructions;
    $('#game-dialog').showModal();
    restart();
  } else if (category) {
    currentCategory = category.dataset.category;
    render();
  }
});

function restart() {
  if (stopGame) stopGame();
  stopGame = null;
  const external = Boolean(currentGame.url);
  $('#local-game').hidden = external;
  $('#external-game').hidden = !external;
  if (external) {
    $('#game-score').textContent = '';
    $('#external-frame').src = currentGame.url;
    $('#external-link').href = currentGame.url;
    return;
  }
  $('#external-frame').src = 'about:blank';
  stopGame = startGame(currentGame.id, $('#game-canvas'), $('#game-score'));
}
$('#restart-game').addEventListener('click', restart);
$('#close-game').addEventListener('click', () => $('#game-dialog').close());
$('#game-dialog').addEventListener('close', () => {
  if (stopGame) stopGame();
  stopGame = null;
  $('#external-frame').src = 'about:blank';
});
document.querySelectorAll('.touch-controls button').forEach((button) => {
  button.addEventListener('click', () => document.dispatchEvent(new KeyboardEvent('keydown', { key: button.dataset.key, bubbles: true })));
});
const sameOriginWisp = `${location.protocol === 'https:' ? 'wss:' : 'ws:'}//${location.host}/wisp/`;
$('#proxy-endpoint').value = storage.get('waterfall-proxy-endpoint', '') || wispUrl || sameOriginWisp;
$('#proxy-provider').value = storage.get('waterfall-proxy-provider', 'scramjet-libcurl');
$('#browser-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const value = $('#browser-input').value.trim();
  if (!value) return;
  let url;
  if (/^https?:\/\//i.test(value)) {
    try { url = new URL(value); } catch { $('#browser-input').setCustomValidity('Enter a valid web address.'); $('#browser-input').reportValidity(); return; }
  } else if (/^[\w-]+(?:\.[\w-]+)+(?:[/:?#]\S*)?$/i.test(value)) {
    try { url = new URL(`https://${value}`); } catch { $('#browser-input').setCustomValidity('Enter a valid web address.'); $('#browser-input').reportValidity(); return; }
  } else {
    url = new URL('https://www.google.com/search');
    url.searchParams.set('q', value);
  }
  if (!['http:', 'https:'].includes(url.protocol)) return;
  const endpoint = $('#proxy-endpoint').value.trim();
  const provider = $('#proxy-provider').value;
  const button = $('#browser-form button');
  button.disabled = true;
  $('#proxy-error').textContent = 'Connecting to the proxy…';
  try {
    await browse({ url: url.href, provider, endpoint, iframe: $('#proxy-frame') });
    $('#proxy-frame').hidden = false;
    $('#proxy-error').textContent = 'Opening site through the proxy. Some websites may not support proxy browsing.';
    storage.set('waterfall-proxy-endpoint', endpoint);
    storage.set('waterfall-proxy-provider', provider);
  } catch (error) {
    $('#proxy-error').textContent = `Proxy error: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});
$('#browser-input').addEventListener('input', () => $('#browser-input').setCustomValidity(''));
render();
