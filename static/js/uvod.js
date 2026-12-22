// Úvod: postava, které scroll a prst mažou stopu. Kreslí se jen při pohybu, v klidu nic neběží.
(function () {
  var c = document.getElementById('platno'), scena = document.querySelector('.scena');
  var klid = matchMedia('(prefers-reduced-motion:reduce)').matches, api = null, doba = 0;
  function misto(W, H) {
    var r = innerWidth < 900 ? { x: W * .545 - H * .70 * .34, y: H * .125, h: H * .70, d: .9 } : { x: W * .535 - H * .86 * .34, y: H * .12, h: H * .88, d: .62 };
    scena.style.setProperty('--fx', r.x + 'px'); scena.style.setProperty('--fy', r.y + 'px'); scena.style.setProperty('--fh', r.h + 'px');
    return r;
  }
  misto(scena.clientWidth, scena.clientHeight);
  addEventListener('resize', function () { misto(scena.clientWidth, scena.clientHeight); });
  function scroll() {
    if (!api || klid) return;
    var p = Math.min(1, Math.max(0, scrollY / (scena.clientHeight * .8)));
    if (p !== api.S.p) { api.S.p = p; api.kresli(); }
  }
  window.Postava && Postava(c, {
    foto: c.dataset.foto, stopa: c.dataset.stopa, misto: misto,
    hotovo: function (a) {
      api = a; a.S.p = 0; scroll(); a.ted(); scena.classList.add('zije');
      if (klid) return;
      addEventListener('scroll', scroll, { passive: true });
      var usni;
      scena.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        a.S.kx = e.clientX - r.left; a.S.ky = e.clientY - r.top;
        cil(1); clearTimeout(usni); usni = setTimeout(function () { cil(0); }, 500);
      }, { passive: true });
      scena.addEventListener('pointerleave', function () { cil(0); });
      var k = 0, bezi = false;
      function cil(x) { k = x; if (!bezi) { bezi = true; doba = performance.now(); requestAnimationFrame(krok); } }
      function krok(t) {
        var dt = Math.min(50, t - doba); doba = t;
        a.S.ks += (k - a.S.ks) * (1 - Math.exp(-dt / (k ? 90 : 420)));
        if (Math.abs(k - a.S.ks) < .01) { a.S.ks = k; bezi = false; }
        a.ted(); if (bezi) requestAnimationFrame(krok);
      }
    }
  });

  // Co o vás najde Google: ťuknutím nález zhasne i v obraze a připraví se zpráva do formuláře.
  var tl = [].slice.call(document.querySelectorAll('.nalez')), pr = document.querySelectorAll('.pruh');
  var posl = document.getElementById('posoudit'), stav = document.getElementById('nalezy-stav'), puv = stav.textContent, sahl = false;
  function nastav(i, o) { tl[i].classList.toggle('pryc', o); pr[i].classList.toggle('pryc', o); }
  tl.forEach(function (b, i) {
    b.addEventListener('click', function () {
      if (!sahl) { sahl = true; nastav(0, false); }
      var o = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', o); nastav(i, o);
      var n = vybrane().length;
      posl.textContent = 'Poslat k posouzení' + (n ? ' (' + n + ')' : '');
      stav.textContent = n ? 'Vybrané oblasti doplníme do formuláře níže. Dalším ťuknutím je vrátíte.' : puv;
    });
  });
  function vybrane() { return tl.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).map(function (b) { return b.dataset.co; }); }
  posl.addEventListener('click', function () {
    var v = vybrane(), t = document.querySelector('[name=zprava]');
    if (v.length) t.value = 'Chci probrat: ' + v.join(', ') + '.\n';
  });
  if ('IntersectionObserver' in window && !klid) {
    var io = new IntersectionObserver(function (z) {
      if (!z[0].isIntersecting) return; io.disconnect();
      setTimeout(function () { if (!sahl) nastav(0, true); }, 500);
      setTimeout(function () { if (!sahl) nastav(0, false); }, 2600);
    }, { threshold: .9 });
    io.observe(tl[0]);
  }
})();
