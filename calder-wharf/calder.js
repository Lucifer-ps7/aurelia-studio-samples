// Calder Wharf page behaviour: floor picker on the real facade (the chosen floor
// slides out of the building), and the enquiry. The arrival flight lives in flight.js.
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Floor bands measured from the window mullions of the photo (1370 x 1920 crop),
  // top floor first: left edge, corner, right edge along the top line, then back
  // along the bottom line. The two faces slope differently, so the corner is a point.
  var FLOORS = [[[232,703],[638,601],[1197,719],[1269,783],[638,651],[219,756]],[[219,756],[638,651],[1269,783],[1269,833],[638,701],[203,810]],[[203,810],[638,701],[1269,833],[1270,883],[638,752],[186,865]],[[186,865],[638,752],[1270,883],[1270,934],[638,812],[161,931]],[[161,931],[638,812],[1270,934],[1271,993],[638,862],[155,983]],[[155,983],[638,862],[1271,993],[1272,1045],[638,916],[149,1038]],[[149,1038],[638,916],[1272,1045],[1272,1097],[638,968],[143,1092]],[[143,1092],[638,968],[1272,1097],[1273,1150],[638,1023],[137,1148]],[[137,1148],[638,1023],[1273,1150],[1274,1205],[638,1076],[131,1203]],[[131,1203],[638,1076],[1274,1205],[1274,1260],[638,1132],[121,1261]],[[121,1261],[638,1132],[1274,1260],[1275,1312],[638,1188],[118,1318]],[[118,1318],[638,1188],[1275,1312],[1276,1366],[638,1240],[113,1371]],[[113,1371],[638,1240],[1276,1366],[1277,1436],[638,1309],[105,1442]],[[105,1442],[638,1309],[1277,1436],[1278,1492],[638,1367],[98,1502]],[[98,1502],[638,1367],[1278,1492],[1279,1551],[638,1426],[91,1562]],[[91,1562],[638,1426],[1279,1551],[1280,1609],[638,1485],[86,1623]],[[86,1623],[638,1485],[1280,1609],[1281,1668],[638,1545],[79,1685]],[[79,1685],[638,1545],[1281,1668],[1281,1729],[638,1606],[72,1747]],[[72,1747],[638,1606],[1281,1729],[1283,1790],[638,1668],[64,1811]],[[64,1811],[638,1668],[1283,1790],[1284,1852],[638,1731],[57,1876]],[[57,1876],[638,1731],[1284,1852],[1285,1915],[638,1793],[49,1940]]];
  var IW = 1370, IH = 1920, TOP = 30, LOW = TOP - FLOORS.length + 1;

  var svg = $('.facade svg'), NS = 'http://www.w3.org/2000/svg';
  var slabOn = $('.slab--on'), slabHover = $('.slab--hover'), tag = $('#tag');
  var geo = {};
  FLOORS.forEach(function (pts, i) {
    var n = TOP - i;
    var p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', pts.map(function (q) { return q.join(','); }).join(' '));
    p.addEventListener('mouseenter', function () { setHover(n); });
    p.addEventListener('click', function () { select(n); });
    svg.appendChild(p);
    var ys = pts.map(function (q) { return q[1]; });
    geo[n] = {
      clip: 'polygon(' + pts.map(function (q) { return (q[0] / IW * 100).toFixed(2) + '% ' + (q[1] / IH * 100).toFixed(2) + '%'; }).join(',') + ')',
      ox: (pts[1][0] / IW * 100).toFixed(2) + '%',                                   // grow from the corner
      oy: ((pts[1][1] + pts[4][1]) / 2 / IH * 100).toFixed(2) + '%',
      tagY: ((pts[3][1] + pts[2][1]) / 2 / IH * 100)                                 // right-hand edge, where the tag sits
    };
  });
  svg.addEventListener('mouseleave', function () { setHover(0); });

  function place(slab, n) {
    var g = geo[n];
    slab.style.setProperty('--clip', g.clip);
    slab.style.setProperty('--ox', g.ox); slab.style.setProperty('--oy', g.oy);
  }

  var floorsUI = $('.floors'), btns = {};
  for (var n = TOP; n >= LOW; n--) (function (n) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = n; b.setAttribute('aria-label', 'Floor ' + n);
    b.addEventListener('click', function () { select(n); });
    b.addEventListener('mouseenter', function () { setHover(n); });
    b.addEventListener('mouseleave', function () { setHover(0); });
    btns[n] = b; floorsUI.appendChild(b);
  })(n);

  var state = { selected: 24, hover: 0 };
  function setHover(n) {
    state.hover = n;
    Object.keys(btns).forEach(function (k) { btns[k].classList.toggle('is-hover', +k === n); });
    if (n && n !== state.selected) { place(slabHover, n); slabHover.classList.add('is-on'); }
    else slabHover.classList.remove('is-on');
  }
  function describe(n) {
    return {
      homes: n >= 28 ? 'Two penthouses' : n >= 20 ? 'One-beds and two-beds' : 'Studios and one-beds',
      face: n >= 28 ? 'Manhattan and the harbour, both ways' : 'East, straight across to Manhattan',
      height: Math.round(8 + (n - 1) * 3.3) + ' m above the river',
      k: (n - LOW) / (TOP - LOW)
    };
  }
  var POP = 'translateX(-5%) scale(1.1, 1.32)';
  var viewImg = $('#view-img');
  function select(n) {
    var changed = state.selected !== n;
    state.selected = n;
    var d = describe(n);
    Object.keys(btns).forEach(function (k) { btns[k].setAttribute('aria-pressed', String(+k === n)); });
    place(slabOn, n);
    if (reduce) slabOn.style.transform = POP;
    else slabOn.animate([{ transform: 'none' }, { transform: 'translateX(-6%) scale(1.12, 1.4)', offset: 0.6 }, { transform: POP }],
                        { duration: changed ? 520 : 0, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)', fill: 'forwards' });
    if (state.hover === n) slabHover.classList.remove('is-on');
    tag.textContent = 'Floor ' + n; tag.style.top = geo[n].tagY.toFixed(2) + '%';
    $('#card-title').textContent = 'Floor ' + n;
    $('#card-homes').textContent = d.homes; $('#card-face').textContent = d.face; $('#card-height').textContent = d.height;
    // higher floors see further: less zoom, more sky over the skyline
    viewImg.style.objectPosition = '50% ' + (72 - d.k * 34).toFixed(1) + '%';
    viewImg.style.transform = 'scale(' + (1.32 - d.k * 0.3).toFixed(3) + ')';
    $('#chosen').textContent = 'Floor ' + n + ' · ' + (n >= 28 ? 'Penthouse' : 'East view');
    $('#floor-field').value = n;
  }
  select(24);

  // arrow keys step through floors once the picker has focus
  floorsUI.addEventListener('keydown', function (e) {
    var step = e.key === 'ArrowUp' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowDown' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    var n = Math.min(TOP, Math.max(LOW, state.selected + step));
    select(n); btns[n].focus();
  });

  $('#enquiry').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.currentTarget, status = $('#status');
    if (!f.checkValidity()) { status.textContent = 'Add your name, a valid email and a day, then try again.'; f.reportValidity(); return; }
    status.textContent = 'Sample site: nothing was sent. On a live site this request reaches the sales team with Floor ' + state.selected + ' and a ' + f.slot.value.toLowerCase() + ' visit attached.';
  });
  window.__calder = { select: select, state: state };
})();
