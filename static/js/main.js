// Formulář: demo režim neodesílá nic, ostrý režim posílá na endpoint ze site.json (data-endpoint).
(function () {
  document.querySelectorAll('form.formular').forEach(function (f) {
    var stav = f.querySelector('.formular-stav');
    f.addEventListener('submit', function (e) {
      var endpoint = f.getAttribute('data-endpoint');
      var demo = f.getAttribute('data-demo') === '1';
      if (f.querySelector('.past input').value) { e.preventDefault(); return; }   // robot
      if (demo || !endpoint) {
        e.preventDefault();
        stav.textContent = 'Ukázka formuláře: nic se neodesílá. Po spuštění webu bude zpráva doručena na e-mail firmy.';
        return;
      }
      e.preventDefault();
      stav.textContent = 'Odesílám…';
      fetch(endpoint, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error(r.status); f.reset(); stav.textContent = 'Děkujeme, zpráva byla odeslána.'; })
        .catch(function () { stav.textContent = 'Odeslání se nepodařilo. Napište nám prosím e-mailem.'; });
    });
  });
})();

// Hlavička, menu, mazání stop u služeb, předvyplnění balíčku.
(function () {
  var h = document.querySelector('.hlavicka'), tl = document.querySelector('.menu-tl'), menu = document.getElementById('menu');
  function plna() { h.classList.toggle('plna', scrollY > 40); }
  addEventListener('scroll', plna, { passive: true }); plna();
  function prepni(o) {
    menu.classList.toggle('otevrene', o);
    tl.setAttribute('aria-expanded', o);
    tl.firstElementChild.textContent = o ? 'Zavřít' : 'Menu';
    document.documentElement.style.overflow = o ? 'hidden' : '';
  }
  tl.addEventListener('click', function () { prepni(!menu.classList.contains('otevrene')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) prepni(false); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('otevrene')) { prepni(false); tl.focus(); } });

  var v = document.querySelectorAll('.vysledek');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (zaz) {
      zaz.forEach(function (z) { if (z.isIntersecting) { z.target.classList.add('cisto'); io.unobserve(z.target); } });
    }, { rootMargin: '0px 0px -28% 0px', threshold: .5 });
    v.forEach(function (x) { io.observe(x); });
  } else v.forEach(function (x) { x.classList.add('cisto'); });

  var b = new URLSearchParams(location.search).get('balicek'), t = document.querySelector('[name=zprava]');
  if (b && t && !t.value) t.value = 'Mám zájem o: ' + b.slice(0, 40) + '\n';
})();
