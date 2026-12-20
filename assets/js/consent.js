/* Bandeau de consentement aux cookies + mesure d'audience + suivi des appels à l'action.
   • Mesure intégrée : sans cookie ni donnée personnelle (aucun consentement requis).
   • Google Analytics (si un identifiant est réglé dans l'administration) : chargé UNIQUEMENT après « Accepter ». */
(() => {
  const KEY = 'csConsent', MAX_AGE = 1000 * 60 * 60 * 24 * 182;   // choix redemandé au bout de 6 mois
  const GA = window.CS_GA || '';
  const online = location.protocol.startsWith('http');
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); return v && Date.now() - v.t < MAX_AGE ? v.c : null; } catch { return null; } };
  const save = c => { try { localStorage.setItem(KEY, JSON.stringify({ c, t: Date.now() })); } catch {} };

  /* ---------- Mesure d'audience intégrée ---------- */
  const send = (kind, name) => {
    if (!online) return;
    const body = JSON.stringify({ kind, name, ref: kind === 'view' ? document.referrer : '' });
    try { fetch('api/index.php?action=hit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'same-origin' }).catch(() => {}); } catch {}
  };
  let lastPage = '';
  const pageName = () => {
    const h = decodeURIComponent(location.hash.slice(1)) || 'accueil';
    const sec = document.getElementById(h)?.closest('main > section');
    return sec && !sec.classList.contains('home') ? sec.id : (sec ? 'accueil' : h);
  };
  const view = () => { const p = pageName(); if (p === lastPage) return; lastPage = p; send('view', p); if (window.gtag) gtag('event', 'page_view', { page_title: p, page_location: location.href }); };
  addEventListener('hashchange', view); view();

  /* Appels à l'action : inscription, téléphone, WhatsApp, e-mail, formulaires */
  document.addEventListener('click', e => {
    const a = e.target.closest('a, button'); if (!a) return;
    const href = a.getAttribute('href') || '';
    let name = a.dataset.cta || '';
    if (!name) {
      if (href.startsWith('tel:')) name = 'appel';
      else if (href.includes('wa.me')) name = 'whatsapp';
      else if (href.startsWith('mailto:')) name = 'email';
      else if (a.classList.contains('nav-cta')) name = 'inscription-menu';
    }
    if (name) { send('cta', name); if (window.gtag) gtag('event', 'cta_click', { cta: name }); }
  }, true);
  document.addEventListener('submit', e => { const f = e.target.dataset.form || e.target.dataset.psSubmit; if (f) send('cta', 'formulaire-' + f); }, true);

  /* ---------- Google Analytics (après consentement uniquement) ---------- */
  function loadGA() {
    if (!GA || window.gtag || !online) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('js', new Date()); gtag('config', GA, { anonymize_ip: true });
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA);
    document.head.appendChild(s);
  }
  function removeGA() {
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga/.test(n)).forEach(n => {
      const host = location.hostname.replace(/^www\./, '');
      ['', '; domain=.' + host, '; domain=' + location.hostname].forEach(dm => { document.cookie = `${n}=; Max-Age=0; path=/${dm}`; });
    });
  }

  /* ---------- Bandeau ---------- */
  const bar = document.getElementById('cookie-banner');
  const show = () => { if (!bar) return; bar.hidden = false; requestAnimationFrame(() => bar.classList.add('show')); };
  const hide = () => { if (!bar) return; bar.classList.remove('show'); setTimeout(() => (bar.hidden = true), 400); };
  const choose = c => { save(c); hide(); if (c === 'yes') loadGA(); else removeGA(); };
  bar?.querySelector('[data-consent="yes"]')?.addEventListener('click', () => choose('yes'));
  bar?.querySelector('[data-consent="no"]')?.addEventListener('click', () => choose('no'));
  document.querySelectorAll('[data-cookie-settings]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); show(); }));

  const c = read();
  if (c === 'yes') loadGA();
  else if (c === null) setTimeout(show, 1600);   // après l'animation d'ouverture
})();
