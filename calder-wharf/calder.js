// Calder Wharf page behaviour: hero waterline, floor picker on the real facade, enquiry.
(function () {
  var $ = function (s) { return document.querySelector(s); };

  // ---- hero: keep the two planes split exactly at the photo's waterline
  var IMG_W = 1920, IMG_H = 1204, WATERLINE = 0.565, POS_Y = 0.56;
  var hero = $('.hero');
  function placeWaterline() {
    var w = hero.clientWidth, h = hero.clientHeight;
    var s = Math.max(w / IMG_W, h / IMG_H), dh = IMG_H * s;
    hero.style.setProperty('--hz', ((h - dh) * POS_Y + WATERLINE * dh).toFixed(1) + 'px');
  }
  placeWaterline();
  addEventListener('resize', placeWaterline);

  // ---- floor picker. Window rows measured on the photo (600px-wide space):
  // y at x=180 and y at x=300 for each visible floor, top floor first.
  var ROWS = [[425, 388], [456, 418], [482, 444], [507, 471], [533, 498], [560, 525], [590, 553],
              [621, 582], [649, 618], [678, 648], [707, 679], [737, 709], [763, 742], [790, 764]];
  var TOP_FLOOR = 30;
  var leftEdge = function (y) { return 165 - (y - 447) * 53 / 338; };   // facade's left silhouette
  var corner = function (y) { return 448 - (y - 370) * 43 / 920; };     // the vertical corner
  var svg = $('.facade svg'), NS = 'http://www.w3.org/2000/svg';
  var polys = {}, centers = {};
  ROWS.forEach(function (r, i) {
    var n = TOP_FLOOR - i, slope = (r[1] - r[0]) / 120;
    var lineY = function (x) { return r[0] + (x - 180) * slope; };
    var gap = i < ROWS.length - 1 ? (ROWS[i + 1][0] - r[0]) : 27, half = gap * 0.5;
    var xl = Math.max(0, leftEdge(lineY(170))) + 2, xr = corner(lineY(440)) - 2;
    var pts = [[xl, lineY(xl) - half], [xr, lineY(xr) - half], [xr, lineY(xr) + half], [xl, lineY(xl) + half]];
    var p = document.createElementNS(NS, 'polygon');
    p.setAttribute('points', pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '));
    p.addEventListener('mouseenter', function () { setHover(n); });
    p.addEventListener('mouseleave', function () { setHover(0); });
    p.addEventListener('click', function () { select(n); });
    svg.appendChild(p);
    polys[n] = p;
    centers[n] = (lineY(xr) - 300) / 1034 * 100;   // % down the cropped photo, for the tag
  });

  var floorsUI = $('.floors'), btns = {};
  for (var n = TOP_FLOOR; n > TOP_FLOOR - ROWS.length; n--) (function (n) {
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
    Object.keys(polys).forEach(function (k) {
      polys[k].classList.toggle('is-hover', +k === n);
      btns[k].classList.toggle('is-hover', +k === n);
    });
  }
  function describe(n) {
    var k = (n - (TOP_FLOOR - ROWS.length + 1)) / (ROWS.length - 1);   // 0 low .. 1 top
    return {
      homes: n >= 28 ? 'Two penthouses' : n >= 22 ? 'One-beds and two-beds' : 'Studios and one-beds',
      face: n >= 28 ? 'Manhattan and the harbour, both ways' : 'East, straight across to Manhattan',
      height: Math.round(8 + (n - 1) * 3.3) + ' m above the river',
      k: k
    };
  }
  var viewImg = $('#view-img');
  function select(n) {
    state.selected = n;
    var d = describe(n);
    Object.keys(polys).forEach(function (k) {
      polys[k].classList.toggle('is-on', +k === n);
      btns[k].setAttribute('aria-pressed', String(+k === n));
    });
    var tag = $('#tag'); tag.textContent = 'Floor ' + n; tag.style.top = centers[n].toFixed(2) + '%';
    $('#card-title').textContent = 'Floor ' + n;
    $('#card-homes').textContent = d.homes; $('#card-face').textContent = d.face; $('#card-height').textContent = d.height;
    // higher floors see further: less zoom, more sky over the skyline
    viewImg.style.objectPosition = '50% ' + (72 - d.k * 34).toFixed(1) + '%';
    viewImg.style.transform = 'scale(' + (1.32 - d.k * 0.3).toFixed(3) + ')';
    $('#chosen').textContent = 'Floor ' + n + ' · ' + (n >= 28 ? 'Penthouse' : 'East view');
    $('#floor-field').value = n;
  }
  select(24);

  $('#enquiry').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.currentTarget, status = $('#status');
    if (!f.checkValidity()) { status.textContent = 'Add your name, a valid email and a day, then try again.'; f.reportValidity(); return; }
    status.textContent = 'Sample site: nothing was sent. On a live site this request reaches the sales team with Floor ' + state.selected + ' and a ' + f.slot.value.toLowerCase() + ' visit attached.';
  });
  window.__calder = { select: select, state: state };
})();
