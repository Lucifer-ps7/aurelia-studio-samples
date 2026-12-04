// Flight: a drone-style move through a chain of real photographs, driven by scroll.
// Each .fl-frame is a full-stage photo. data-to="cx cy w" names the spot the camera
// flies into (cx, cy in % of the photo; w = how much of the screen width the next
// photo starts at, in %). The next frame grows out of that spot through a soft
// opening, so one photo becomes the next like flying through a window or doorway.
// Progress comes from scroll-craft's --sc-p on the pinned act.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var HOLD = 0.3;                                    // share of each leg spent lingering
  var ease = function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  var smooth = function (x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  var nums = function (s, d) { return (s || d).trim().split(/\s+/).map(parseFloat); };

  function Flight(stage) {
    var act = stage.closest('[data-sc-act]');
    var frames = [].slice.call(stage.querySelectorAll('.fl-frame')).map(function (el) {
      var img = el.querySelector('img');
      var f = nums(el.getAttribute('data-focal'), '50 50'), to = el.getAttribute('data-to');
      img.style.objectPosition = f[0] + '% ' + f[1] + '%';
      return { el: el, img: img, iw: +img.getAttribute('width'), ih: +img.getAttribute('height'),
               fx: f[0] / 100, fy: f[1] / 100, to: to ? nums(to).map(function (v) { return v / 100; }) : null };
    });
    var stops = [].slice.call(stage.querySelectorAll('.fl-path li'));
    var N = frames.length, last = -1, smoothP = 0;

    // target rect for frame k, in screen px at zoom 1
    function target(fr, W, H) {
      var s = Math.max(W / fr.iw, H / fr.ih), dw = fr.iw * s, dh = fr.ih * s;
      var ox = (W - dw) * fr.fx, oy = (H - dh) * fr.fy;
      var w = fr.to ? fr.to[2] : 0.82, rw = W * w, rh = H * w;
      var cx = fr.to ? ox + fr.to[0] * dw : W / 2, cy = fr.to ? oy + fr.to[1] * dh : H * 0.5;
      cx = Math.min(W - rw / 2, Math.max(rw / 2, cx));
      cy = Math.min(H - rh / 2, Math.max(rh / 2, cy));
      return { cx: cx, cy: cy, w: w, rw: rw, rh: rh };
    }

    function render(p) {
      var W = stage.clientWidth, H = stage.clientHeight;
      var t = Math.min(N - 1e-4, Math.max(0, p * N)), k = Math.floor(t), u = t - k;
      frames.forEach(function (fr, i) { if (i !== k && i !== k + 1) { fr.el.style.opacity = 0; fr.el.style.visibility = 'hidden'; } });

      var cur = frames[k], nxt = frames[k + 1], T = target(cur, W, H);
      cur.el.style.visibility = 'visible'; cur.el.style.opacity = 1;

      if (reduce) {                                   // no camera move: a plain dissolve
        cur.el.style.transform = 'none';
        if (nxt) { nxt.el.style.visibility = 'visible'; nxt.el.style.transform = 'none'; nxt.el.style.webkitMaskImage = nxt.el.style.maskImage = 'none';
                   nxt.el.style.opacity = smooth((u - 0.6) / 0.35); }
      } else {
        var hold = k === 0 ? 0 : HOLD;                 // the first leg dives on the first scroll
        var x = Math.max(0, (u - hold) / (1 - hold));
        var fly = nxt ? 0.5 * x + 0.5 * ease(x) : 0;  // half linear: the camera moves from the first pixel of scroll
        var g = nxt ? (hold ? 0.06 * smooth(u / hold) : 0) + (hold ? 0.94 : 1) * fly : 0.5 * smooth(u);   // share of the full zoom
        var Z = Math.pow(1 / T.w, g);
        var k2 = (1 - 1 / Z) / (1 - T.w);                                         // 0 at start, 1 when the rect fills the screen
        var cx = W / 2 + (T.cx - W / 2) * k2, cy = H / 2 + (T.cy - H / 2) * k2;
        var Lx = cx - W / (2 * Z), Ly = cy - H / (2 * Z);
        cur.el.style.transform = 'translate3d(' + (-Lx * Z).toFixed(2) + 'px,' + (-Ly * Z).toFixed(2) + 'px,0) scale(' + Z.toFixed(4) + ')';
        if (nxt) {
          var rx = T.cx - T.rw / 2, ry = T.cy - T.rh / 2, o = smooth((fly - 0.3) / 0.35);
          nxt.el.style.visibility = o > 0 ? 'visible' : 'hidden';
          nxt.el.style.opacity = o;
          nxt.el.style.transform = 'translate3d(' + ((rx - Lx) * Z).toFixed(2) + 'px,' + ((ry - Ly) * Z).toFixed(2) + 'px,0) scale(' + (Z * T.w).toFixed(4) + ')';
          // a soft opening that widens until the new room has no edge at all
          // tied to the new photo's size on screen, so the edge stays soft until it fills the view
          var sz = Z * T.w, r = 50 + 130 * smooth((sz - 0.86) / 0.14);
          var m = 'radial-gradient(' + r.toFixed(1) + '% ' + r.toFixed(1) + '% at 50% 50%, #000 28%, transparent 100%)';
          nxt.el.style.webkitMaskImage = nxt.el.style.maskImage = fly > 0.985 ? 'none' : m;
          cur.el.style.filter = fly > 0.5 ? 'brightness(' + (1 - 0.25 * smooth((fly - 0.5) / 0.5)).toFixed(3) + ')' : 'none';
        } else cur.el.style.filter = 'none';
      }
      var at = Math.min(N - 1, Math.round(t - 0.2));
      if (at !== last) { last = at; stops.forEach(function (li, i) { li.toggleAttribute('aria-current', i === at); li.classList.toggle('is-past', i < at); }); }
      stage.style.setProperty('--fl-t', (t / (N - 1)).toFixed(4));
    }

    function tick() {
      var p = parseFloat(act.style.getPropertyValue('--sc-p'));
      if (isNaN(p)) { var r = act.getBoundingClientRect(); p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))); }
      if (Math.abs(p - smoothP) > 1e-4 || last < 0) { smoothP = p; render(p); }
      requestAnimationFrame(tick);
    }
    addEventListener('resize', function () { render(smoothP); });
    stops.forEach(function (li, i) {                 // the route list jumps to a stop
      var a = li.querySelector('a'); if (!a) return;
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var top = act.getBoundingClientRect().top + scrollY, travel = act.offsetHeight - innerHeight;
        scrollTo({ top: top + travel * ((i + 0.12) / N), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    render(0); requestAnimationFrame(tick);
  }
  [].forEach.call(document.querySelectorAll('[data-flight]'), Flight);
})();
