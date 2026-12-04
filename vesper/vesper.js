// Vesper page behaviour. The booking form sets the table: guests lay places,
// the sitting time re-lights the photograph from early evening to late candlelight.
(function () {
const $ = (s) => document.querySelector(s);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { guests: 2, time: '19:30' };
const LIGHT = {
  '18:00': { filter: 'brightness(1.06) saturate(1) sepia(0)', glow: 0.12 },
  '19:30': { filter: 'brightness(0.9) saturate(1.05) sepia(0.12)', glow: 0.35 },
  '21:00': { filter: 'brightness(0.68) saturate(1.15) sepia(0.28)', glow: 0.7 },
};
const scene = $('.reserve__scene'), seats = $('#seats');
function applyState() {
  const L = LIGHT[state.time];
  scene.style.setProperty('--set-filter', L.filter);
  scene.style.setProperty('--set-glow', L.glow);
  $('#laid-text').textContent = `Laid for ${state.guests} · ${state.time}`;
  while (seats.children.length < state.guests) seats.appendChild(document.createElement('i'));
  while (seats.children.length > state.guests) seats.lastChild.remove();
}
// ---------------------------------------------------------------- form wiring
const out = $('#guests'), less = $('#less'), more = $('#more'), summary = $('#summary');
const dateEl = $('#date');
{ const d = new Date(); d.setDate(d.getDate() + 1); dateEl.min = d.toISOString().slice(0, 10); }
function fmtDate(v) {
  if (!v) return '';
  const d = new Date(v + 'T12:00:00');
  return ' on ' + d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}
function sync() {
  out.value = state.guests;
  less.disabled = state.guests <= 1; more.disabled = state.guests >= 8;
  summary.textContent = `A table for ${state.guests} at ${state.time}${fmtDate(dateEl.value)}`;
  applyState();
}
less.addEventListener('click', () => { state.guests = Math.max(1, state.guests - 1); sync(); });
more.addEventListener('click', () => { state.guests = Math.min(8, state.guests + 1); sync(); });
document.querySelectorAll('input[name="time"]').forEach((r) => r.addEventListener('change', () => { state.time = r.value; sync(); }));
dateEl.addEventListener('change', sync);
$('#booking').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.currentTarget, st = $('#status');
  if (!f.checkValidity()) { st.textContent = 'Add a date, your name and a valid email, then try again.'; f.reportValidity(); return; }
  st.textContent = `Sample site: nothing was booked. On a live site this request reaches the restaurant: ${state.guests} guests, ${state.time}${fmtDate(dateEl.value)}.`;
});

// index: mark where the visitor is, and let course links jump into the lateral rail
const links = [...document.querySelectorAll('.index a[data-k]')];
const rail = $('#courses .rail'), courses = $('#courses');
function railScrollFor(el) {
  const travel = courses.offsetHeight - innerHeight;
  const over = rail.scrollWidth - courses.querySelector('[data-sc-stage]').clientWidth;
  const k = clamp01((el.offsetLeft - innerWidth * 0.12) / Math.max(1, over));
  return courses.getBoundingClientRect().top + scrollY + travel * k;
}
[...links, ...document.querySelectorAll('.menu-card a[data-k]')].forEach((a) => {
  const el = document.getElementById(a.dataset.k);
  if (el && el.closest('.rail')) a.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: railScrollFor(el), behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + a.dataset.k);
  });
});
function markIndex() {
  let cur = 'table';
  const pr = courses.getBoundingClientRect();
  if (pr.top <= 1 && pr.bottom > innerHeight * 0.5) {
    const mid = innerWidth * 0.55;
    rail.querySelectorAll('.dish').forEach((d) => { if (d.getBoundingClientRect().left < mid) cur = d.id; });
    if (cur === 'table') cur = 'oyster';
  } else if ($('#reserve').getBoundingClientRect().top < innerHeight * 0.5) cur = 'reserve';
  else if ($('#room').getBoundingClientRect().top < innerHeight * 0.5) cur = 'room';
  else if (pr.top < innerHeight * 0.5) cur = 'oyster';
  links.forEach((a) => a.setAttribute('aria-current', String(a.dataset.k === cur)));
}
addEventListener('scroll', markIndex, { passive: true });
markIndex();

sync();
window.__vesper = { state, sync };
})();
