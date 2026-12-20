/* Menu mobile, navigation par rubriques, barre au défilement, visionneuse photo. */
(() => {
  /* Site ouvert en double-cliquant sur index.html : les connexions et formulaires ne peuvent pas marcher.
     Si le serveur local tourne, on bascule automatiquement dessus ; sinon on prévient. */
  if (location.protocol === 'file:') {
    const ping = new Image();
    ping.onload = () => { location.href = 'http://127.0.0.1:8765/' + location.hash; };
    ping.onerror = () => {
      const w = document.createElement('div'); w.className = 'file-warning';
      w.innerHTML = '⚠ Le site est ouvert sans son serveur : les connexions (codes, mots de passe) et les formulaires ne fonctionneront pas. Ouvrez-le avec le raccourci « CS LA PLUME - Site » puis l’adresse <a href="http://127.0.0.1:8765/">http://127.0.0.1:8765/</a>.';
      document.body.appendChild(w);
    };
    ping.src = 'http://127.0.0.1:8765/assets/images/favicon.ico?t=' + Date.now();
  }
  const main = document.querySelector('main');
  const menu = document.getElementById('menu'), links = document.getElementById('links');

  /* ---------- Menu mobile ---------- */
  const setMenu = open => { links?.classList.toggle('open', open); menu?.setAttribute('aria-expanded', String(open)); };
  menu?.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  document.addEventListener('click', e => { if (links?.classList.contains('open') && !e.target.closest('.nav')) setMenu(false); });

  /* ---------- Rubriques : l'accueil montre les sections .home, les autres s'ouvrent seules ---------- */
  if (main) {
    if (!location.hash) history.replaceState(null, '', '#accueil');
    const sections = () => [...main.querySelectorAll(':scope > section')];
    const showHome = id => {
      sections().forEach(s => s.classList.toggle('site-active', s.classList.contains('home')));
      document.body.dataset.page = 'home';
      const el = id && id !== 'accueil' ? document.getElementById(id) : null;
      if (el) requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      else scrollTo({ top: 0, behavior: 'instant' });
    };
    const openView = () => {
      sections().forEach(s => s.classList.remove('site-active'));
      document.querySelectorAll('.program').forEach(p => p.style.display = '');
      const key = decodeURIComponent(location.hash.slice(1));
      const target = key && document.getElementById(key);
      const section = target?.closest('main > section');
      document.querySelectorAll('#links a').forEach(a => a.classList.toggle('current', a.getAttribute('href') === '#' + key));
      setMenu(false);
      if (!section || section.classList.contains('home')) return showHome(section ? key : null);
      section.classList.add('site-active'); document.body.dataset.page = section.id;
      /* Programmes : on montre tous les cycles et on met en valeur celui choisi */
      document.querySelectorAll('.program.focus').forEach(p => p.classList.remove('focus'));
      if (target.classList.contains('program')) { target.classList.add('focus'); setTimeout(() => target.classList.remove('focus'), 2600); }
      if (target !== section) requestAnimationFrame(() => target.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      else scrollTo({ top: 0, behavior: 'instant' });
    };
    document.body.classList.add('site-routed');
    addEventListener('hashchange', openView); openView();
  }

  /* ---------- Barre de menu au défilement ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => nav?.classList.toggle('scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- Visionneuse photo (galerie) ---------- */
  const lb = document.getElementById('lightbox');
  if (lb) {
    const img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
    let list = [], i = 0;
    const show = n => { i = (n + list.length) % list.length; const a = list[i]; img.src = a.getAttribute('href'); img.alt = a.dataset.caption || ''; cap.textContent = a.dataset.caption || ''; };
    const open = a => { list = [...document.querySelectorAll('.lightbox-link')]; show(list.indexOf(a)); lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); };
    const close = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); };
    document.addEventListener('click', e => { const a = e.target.closest('.lightbox-link'); if (a) { e.preventDefault(); open(a); } });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', () => show(i - 1));
    lb.querySelector('.lb-next').addEventListener('click', () => show(i + 1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
  }
})();
