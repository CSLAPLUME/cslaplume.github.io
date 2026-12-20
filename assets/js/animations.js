/* =========================================================
   Animations : préchargeur, entrée du hero, apparitions au
   défilement (titres masqués, images en rideau, cartes en
   cascade), compteurs, parallaxe, barre de progression,
   bouton retour en haut. Respecte "réduire les animations".
   ========================================================= */
(() => {
  const root = document.documentElement;

  /* À chaque actualisation : repartir du haut pour que toutes les animations se rejouent
     (le navigateur ne restaure plus la position de défilement)… */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash || location.hash === '#accueil') scrollTo({ top: 0, behavior: 'instant' });
  /* …et si la page revient du cache (bouton Retour), on la recharge pour tout rejouer. */
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Préchargeur ---------- */
  const pre = document.getElementById('preloader');
  let started = false;
  function start() {
    if (started) return; started = true;
    if (pre) { pre.classList.add('done'); setTimeout(() => pre.remove(), 700); }
    requestAnimationFrame(() => document.body.classList.add('loaded'));
  }
  if (document.readyState === 'complete') setTimeout(start, 300);
  else { addEventListener('load', () => setTimeout(start, 250)); setTimeout(start, 2000); }

  if (reduce) { root.classList.remove('js'); return; }

  /* ---------- Titre du hero : lignes qui montent derrière un masque ---------- */
  document.querySelectorAll('.hero-title-line').forEach((line, i) => {
    const mask = document.createElement('span'); mask.className = 'line-mask';
    line.parentNode.insertBefore(mask, line); mask.appendChild(line);
    line.style.setProperty('--d', (350 + i * 140) + 'ms');
  });

  /* ---------- Attribution des effets ---------- */
  const siblingIndex = el => [...el.parentElement.children].filter(c => c.tagName === el.tagName).indexOf(el);
  function assign(selector, type, { stagger = 0, base = 0 } = {}) {
    document.querySelectorAll(selector).forEach(el => {
      if (el.closest('.hero') || el.dataset.anim) return;
      el.dataset.anim = type;
      el.style.setProperty('--d', (base + (stagger ? (siblingIndex(el) % 6) * stagger : 0)) + 'ms');
    });
  }
  assign('.kicker', 'left');
  assign('.display', 'mask', { base: 80 });
  assign('.mission-text p, .mission-sign', 'up', { stagger: 140, base: 200 });
  assign('.welcome p, .cycle p, .section-head p, .session-panel p', 'up', { stagger: 90, base: 160 });
  assign('.welcome .btn, .cycle .btn, .session-panel .btn, .access-card .btn', 'up', { base: 300 });
  assign('.facts li', 'up', { stagger: 120, base: 250 });
  assign('.welcome-photo', 'wipe');
  assign('.welcome-seal', 'pop', { base: 700 });
  assign('.collage > div', 'wipe-up', { stagger: 160 });
  assign('.why-text p', 'up', { stagger: 140, base: 150 });
  assign('.why-card', 'up', { stagger: 120 });
  assign('.facility', 'up', { stagger: 100 });
  assign('.form-card', 'up', { stagger: 140 });
  assign('.person', 'zoom', { base: 200 });
  assign('.tl-group', 'left', { base: 100 });
  assign('.tl-item', 'right', { stagger: 120 });
  assign('.teach-title', 'mask', { base: 80 });
  assign('.teach-intro', 'up', { base: 160 });
  assign('.calendar, .quote-slider, .map, .video-note, .access-card, .team-note, .contact-hours', 'up', { base: 120 });
  assign('.cards .card, .quick, .contact-card, .program, .media-card, .archive-list article, .member', 'up', { stagger: 110 });
  assign('.session-art', 'pop', { base: 200 });
  assign('.banner', 'zoom');
  assign('.footgrid > div', 'up', { stagger: 110 });

  /* ---------- Apparition au défilement ---------- */
  /* Un élément entièrement masqué (clip-path) n'est jamais « visible » pour le navigateur :
     pour les effets masque/rideau, on surveille donc son parent. */
  const watchers = new Map();
  const reveal = el => {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    setTimeout(() => el.classList.add('done'), 1500 + (parseInt(el.style.getPropertyValue('--d')) || 0));
    if (el.matches('.facts li')) countUp(el.querySelector('b'));
  };
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    (watchers.get(e.target) || []).forEach(reveal);
    watchers.delete(e.target); io.unobserve(e.target);
  }), { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  const observeAll = () => document.querySelectorAll('[data-anim]:not(.in)').forEach(el => {
    const target = /mask|wipe/.test(el.dataset.anim) ? el.parentElement : el;
    if (!watchers.has(target)) { watchers.set(target, []); io.observe(target); }
    if (!watchers.get(target).includes(el)) watchers.get(target).push(el);
  });
  observeAll();
  const tlIo = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('drawn', e.isIntersecting)), { threshold: .05 });
  document.querySelectorAll('.timeline').forEach(t => tlIo.observe(t));
  /* Changement de rubrique : les éléments de la rubrique affichée se réaniment */
  function replay() {
    document.querySelectorAll('main > section.site-active [data-anim]').forEach(el => el.classList.remove('in', 'done'));
    if (document.body.dataset.page === 'home' && document.querySelector('#accueil.site-active') && scrollY < innerHeight) {
      document.body.classList.remove('loaded'); void document.body.offsetWidth;
      requestAnimationFrame(() => document.body.classList.add('loaded'));
      document.querySelectorAll('.hero-badge b').forEach(b => setTimeout(() => countUp(b), 1300));
    }
    requestAnimationFrame(observeAll);
    setTimeout(revealVisible, 900);
  }
  /* Filet de sécurité : tout élément animé déjà à l'écran apparaît, même si l'observateur a raté le changement de page */
  function revealVisible() {
    document.querySelectorAll('[data-anim]:not(.in)').forEach(el => {
      const box = (/mask|wipe/.test(el.dataset.anim) ? el.parentElement : el).getBoundingClientRect();
      if (box.height && box.bottom > 0 && box.top < innerHeight) reveal(el);
    });
  }
  addEventListener('scroll', () => { clearTimeout(revealVisible.t); revealVisible.t = setTimeout(revealVisible, 400); }, { passive: true });
  setTimeout(revealVisible, 1500);
  let lastPage = document.body.dataset.page;
  addEventListener('hashchange', () => setTimeout(() => {
    const page = document.body.dataset.page;
    if (page !== lastPage) replay(); else { observeAll(); setTimeout(revealVisible, 900); }
    lastPage = page;
  }, 30));

  /* ---------- Compteurs (nombres seuls, ex. 18 ; « 10+ » garde son signe) ---------- */
  function countUp(el) {
    if (!el) return; const m = el.textContent.trim().match(/^(\d+)(\+?)$/); if (!m) return;
    const target = +m[1], suffix = m[2], t0 = performance.now(), dur = 1600;
    const tick = now => { const p = Math.min((now - t0) / dur, 1); el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix; if (p < 1) requestAnimationFrame(tick); };
    el.textContent = '0' + suffix; requestAnimationFrame(tick);
    setTimeout(() => { el.textContent = target + suffix; }, dur + 150);
  }
  document.querySelectorAll('.hero-badge b').forEach(b => setTimeout(() => countUp(b), 1300));

  /* ---------- Barre de progression, retour en haut, parallaxe ---------- */
  const bar = document.createElement('div'); bar.className = 'scroll-progress'; document.body.appendChild(bar);
  const top = document.createElement('button'); top.className = 'to-top'; top.type = 'button'; top.setAttribute('aria-label', 'Retour en haut'); top.textContent = '↑';
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' })); document.body.appendChild(top);
  const heroBg = document.querySelector('.hero-bg'), heroContent = document.querySelector('.hero-content'), seal = document.querySelector('.welcome-seal');
  let ticking = false;
  function onScroll() {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    top.classList.toggle('show', y > 700);
    if (document.body.dataset.page === 'home' && y < innerHeight * 1.2) {
      if (heroBg) heroBg.style.translate = `0 ${y * 0.3}px`;
      if (heroContent) { heroContent.style.translate = `0 ${y * 0.12}px`; heroContent.style.opacity = Math.max(0, 1 - y / (innerHeight * .8)); }
    }
    if (seal && seal.classList.contains('in')) seal.style.rotate = `${(y * 0.06) % 360}deg`;
    ticking = false;
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();
})();
