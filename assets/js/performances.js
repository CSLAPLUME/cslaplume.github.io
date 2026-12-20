/* Page « Années précédentes » : frise défilante (6 cercles max) et résultats par année. */
(() => {
  const page = document.getElementById('annees-precedentes'); if (!page) return;
  const track = page.querySelector('.perf-track');
  const prev = page.querySelector('.perf-arrow.prev'), next = page.querySelector('.perf-arrow.next');
  const items = [...page.querySelectorAll('.perf-item')], details = [...page.querySelectorAll('.perf-details')];
  const step = () => (items[0]?.getBoundingClientRect().width || 200);

  const update = () => {
    const max = track.scrollWidth - track.clientWidth - 2;
    prev.disabled = track.scrollLeft <= 2; next.disabled = track.scrollLeft >= max;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step() * 2, behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step() * 2, behavior: 'smooth' }));
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') next.click(); if (e.key === 'ArrowLeft') prev.click(); });
  addEventListener('resize', update);

  /* Choisir une année : affiche ses résultats en dessous */
  items.forEach(it => it.addEventListener('click', () => {
    items.forEach(x => x.classList.toggle('active', x === it));
    details.forEach(dv => {
      const on = dv.dataset.index === it.dataset.index;
      dv.classList.toggle('show', on);
      if (on) { dv.classList.remove('flash'); void dv.offsetWidth; dv.classList.add('flash'); }
    });
  }));

  /* À l'ouverture de la page : on montre les années les plus récentes et on anime les cercles */
  const reveal = () => {
    if (!page.classList.contains('site-active')) return;
    track.scrollLeft = track.scrollWidth;
    update();
    /* Les cercles visibles apparaissent l'un après l'autre, de gauche à droite */
    const box = track.getBoundingClientRect(); let order = 0;
    items.forEach(it => { const r = it.getBoundingClientRect(); const vis = r.right > box.left + 4 && r.left < box.right - 4; it.style.setProperty('--d', vis ? (order++ * 110) + 'ms' : '0ms'); });
    page.classList.remove('play'); void page.offsetWidth; page.classList.add('play');
  };
  addEventListener('hashchange', () => setTimeout(reveal, 60));
  setTimeout(reveal, 300);
})();

/* Page Résultats et pages d'accès : relance l'animation à chaque ouverture */
(() => {
  const play = () => document.querySelectorAll('.res-page, .res-year-page').forEach(sec => {
    if (!sec.classList.contains('site-active')) { sec.classList.remove('play'); return; }
    sec.classList.remove('play'); void sec.offsetWidth; sec.classList.add('play');
  });
  addEventListener('hashchange', () => setTimeout(play, 40));
  setTimeout(play, 300);
})();
