/* Corre en el mundo de la página (MAIN). Avisa cuando React ya hidrató toda la cifra,
   para que Acordes+ no cambie el texto antes y provoque un desajuste de hidratación. */
(function () {
  const t0 = Date.now();
  const hydrated = (el) => !!el && Object.keys(el).some((k) => k.startsWith('__reactFiber'));
  const done = () => setTimeout(() => document.documentElement.setAttribute('data-ccx-ready', '1'), 400);
  (function check() {
    const bs = document.querySelectorAll('pre b[data-chord-name]');
    const last = bs[bs.length - 1];
    const tone = document.querySelector('button[aria-label="Aumentar tono"], button[aria-label="Aumentar tom"]');
    if (bs.length && hydrated(bs[0]) && hydrated(last) && (!tone || hydrated(tone))) return done();
    if (Date.now() - t0 > 30000) return done(); // por si el sitio deja de usar React
    setTimeout(check, 150);
  })();
})();
