/* Rubrique Actualités : filtres, à venir / passé, fiche détaillée, agenda et partage WhatsApp. */
(() => {
  const root = document.getElementById('actualites');
  if (!root) return;

  /* À venir / déjà passé recalculé chaque jour (la page statique peut dater de la veille) */
  const today = new Date(); const iso = d => d.toISOString().slice(0, 10);
  const t = iso(new Date(today.getTime() - today.getTimezoneOffset() * 60000));
  const up = root.querySelector('[data-ev-group="up"] .ev-grid');
  const past = root.querySelector('[data-ev-group="past"] .ev-grid');
  if (up && past) {
    [...up.children].forEach(c => { if ((c.dataset.end || '') < t) past.prepend(c); });
    const sortBy = (grid, dir) => [...grid.children].sort((a, b) => dir * a.dataset.date.localeCompare(b.dataset.date)).forEach(c => grid.appendChild(c));
    sortBy(up, 1); sortBy(past, -1);
  }

  /* Filtres par catégorie */
  const refresh = () => {
    root.querySelectorAll('.ev-group').forEach(g => {
      g.hidden = ![...g.querySelectorAll('.ev-card')].some(c => !c.hidden);
    });
  };
  root.querySelectorAll('[data-ev-filter]').forEach(btn => btn.addEventListener('click', () => {
    root.querySelectorAll('[data-ev-filter]').forEach(b => b.classList.toggle('active', b === btn));
    const cat = btn.dataset.evFilter;
    root.querySelectorAll('.ev-card').forEach(c => { c.hidden = !!cat && c.dataset.cat !== cat; });
    refresh();
  }));
  refresh();

  /* Fiche détaillée (#actu-N) */
  let open = null;
  const show = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = /^actu-\d+$/.test(id) ? document.getElementById(id) : null;
    if (open && open !== el) { open.hidden = true; open = null; document.body.classList.remove('ev-open'); }
    if (el) {
      el.hidden = false; open = el; document.body.classList.add('ev-open');
      const wa = el.querySelector('[data-ev-wa]');
      if (wa) {
        const d = el.dataset;
        const txt = `📢 ${d.title}\n${d.summary || ''}\n${location.origin}${location.pathname}#${id}`;
        wa.href = 'https://wa.me/?text=' + encodeURIComponent(txt);
      }
      requestAnimationFrame(() => el.querySelector('.ev-close')?.focus({ preventScroll: true }));
    }
  };
  const close = () => { if (open) history.pushState(null, '', '#actualites'), show(); };
  addEventListener('hashchange', show); show();
  root.addEventListener('click', e => { if (e.target.classList?.contains('ev-detail')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  /* Ajouter à mon agenda : fichier .ics (téléphone, Google Agenda, Outlook) */
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-ev-ics]'); if (!b) return;
    const d = b.closest('.ev-detail').dataset;
    const ymd = s => s.replace(/-/g, '');
    const esc = s => (s || '').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const next = s => { const x = new Date(s + 'T12:00:00'); x.setDate(x.getDate() + 1); return iso(x); };
    let start = `DTSTART;VALUE=DATE:${ymd(d.date)}`, end = `DTEND;VALUE=DATE:${ymd(next(d.end || d.date))}`;
    const m = (d.time || '').match(/(\d{1,2})\s*[hH:]\s*(\d{2})?/);
    if (m && !d.end) {
      const hh = m[1].padStart(2, '0'), mm = (m[2] || '00');
      const h2 = String(Math.min(23, +hh + 2)).padStart(2, '0');
      start = `DTSTART:${ymd(d.date)}T${hh}${mm}00`; end = `DTEND:${ymd(d.date)}T${h2}${mm}00`;
    }
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CS La Plume//Actualites//FR', 'BEGIN:VEVENT',
      `UID:${d.date}-${Date.now()}@cslaplume`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      start, end, `SUMMARY:${esc(d.title)}`, `DESCRIPTION:${esc(d.summary)}`, d.place ? `LOCATION:${esc(d.place)}` : '',
      'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = (d.title || 'evenement').normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase() + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
