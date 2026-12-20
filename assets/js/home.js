/* Accueil : calendrier scolaire (dates gérées dans l'administration) et slider des valeurs.
   Types d'événements : holiday (jour férié, en rouge), vacation (congés), school (événement), term (trimestre). */
(() => {
  const CFG = window.CS_CALENDAR || { showHolidays: true, events: [] };
  /* Jours fériés fixes au Bénin (répétés chaque année) */
  const FIXED = [
    ['01-01', 'Jour de l’an', 'New Year’s Day'], ['05-01', 'Fête du Travail', 'Labour Day'],
    ['08-01', 'Fête de l’Indépendance', 'Independence Day'], ['08-15', 'Assomption', 'Assumption Day'],
    ['11-01', 'Toussaint', 'All Saints’ Day'], ['12-25', 'Noël', 'Christmas Day']
  ];
  const T = {
    fr: { months: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'], short: ['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'], days: ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'], holiday: 'Jour férié', vacation: 'Congés', school: 'À retenir', term: 'Trimestre', none: 'Aucune date particulière ce mois-ci.', from: 'du', to: 'au' },
    en: { months: ['January','February','March','April','May','June','July','August','September','October','November','December'], short: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], days: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], holiday: 'Public holiday', vacation: 'Holidays', school: 'Key date', term: 'Term', none: 'No special dates this month.', from: 'from', to: 'to' }
  };
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const parse = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };

  /* Événements de l'administration, normalisés */
  const EVENTS = (CFG.events || []).map(e => {
    const start = parse(e.date); if (!start) return null;
    const end = parse(e.end) || start;
    return { start, end: end < start ? start : end, title: e.title || '', detail: e.detail || '', type: ['holiday', 'vacation', 'term', 'school'].includes(e.type) ? e.type : 'school' };
  }).filter(Boolean).sort((a, b) => a.start - b.start);

  const cal = $('calendar');
  if (cal) {
    const today = new Date();
    let y = today.getFullYear(), m = today.getMonth();
    /* Si aujourd'hui est en dehors de l'année scolaire saisie, on ouvre sur le mois de départ */
    if (EVENTS.length) {
      const first = EVENTS[0].start, last = EVENTS.reduce((a, e) => (e.end > a ? e.end : a), EVENTS[0].end);
      if ((today < first || today > last) && /^\d{4}-\d{2}$/.test(CFG.startMonth || '')) { y = +CFG.startMonth.slice(0, 4); m = +CFG.startMonth.slice(5) - 1; }
    }
    const lang = () => document.documentElement.lang === 'en' ? 'en' : 'fr';
    const fmt = d => `${d.getDate() === 1 && lang() === 'fr' ? '1er' : d.getDate()} ${T[lang()].short[d.getMonth()]}`;

    function monthData(year, month) {
      const firstDay = new Date(year, month, 1), lastDay = new Date(year, month + 1, 0);
      const list = EVENTS.filter(e => e.end >= firstDay && e.start <= lastDay);
      if (CFG.showHolidays) {
        FIXED.forEach(([md, fr, en]) => {
          if (+md.slice(0, 2) !== month + 1) return;
          const dte = new Date(year, month, +md.slice(3));
          if (!list.some(e => e.type === 'holiday' && e.start <= dte && e.end >= dte)) list.push({ start: dte, end: dte, title: lang() === 'en' ? en : fr, detail: '', type: 'holiday', fixed: true });
        });
      }
      return list.sort((a, b) => a.start - b.start);
    }

    function render(animate) {
      const t = T[lang()], list = monthData(y, m);
      $('cal-year').textContent = y; $('cal-title').textContent = t.months[m] + ' ' + y; $('cal-events-title').textContent = t.months[m] + ' ' + y;
      $('cal-month-list').innerHTML = t.months.map((n, i) => `<li><button type="button" data-month="${i}" class="${i === m ? 'active' : ''}">${n}</button></li>`).join('');
      const first = (new Date(y, m, 1).getDay() + 6) % 7, count = new Date(y, m + 1, 0).getDate();
      let html = t.days.map((d, i) => `<span class="dow${i > 4 ? ' we' : ''}">${d}</span>`).join('');
      for (let i = 0; i < first; i++) html += '<span class="day empty"></span>';
      for (let d = 1; d <= count; d++) {
        const dt = new Date(y, m, d), cls = ['day'];
        const on = list.filter(e => e.start <= dt && e.end >= dt);
        if (on.some(e => e.type === 'holiday')) cls.push('holiday');
        else if (on.some(e => e.type === 'vacation')) cls.push('vacation');
        if (on.some(e => e.type === 'school' && +e.start === +dt)) cls.push('has-event');
        if (on.some(e => e.type === 'term' && (+e.start === +dt || +e.end === +dt))) cls.push('term-edge');
        if ((dt.getDay() + 6) % 7 > 4) cls.push('we');
        if (d === today.getDate() && m === today.getMonth() && y === today.getFullYear()) cls.push('today');
        const tip = on.map(e => e.title).join(' · ');
        html += `<span class="${cls.join(' ')}" style="animation-delay:${(first + d) * 12}ms"${tip ? ` title="${esc(tip)}"` : ''}>${d}</span>`;
      }
      const grid = $('cal-grid'); grid.classList.remove('anim'); grid.innerHTML = html;
      if (animate) { void grid.offsetWidth; grid.classList.add('anim'); }
      $('cal-events').innerHTML = list.length ? list.map(e => {
        const same = +e.start === +e.end;
        const badge = same ? pad(e.start.getDate()) : (e.start.getMonth() === m && e.start.getFullYear() === y ? pad(e.start.getDate()) : '…');
        const when = same ? fmt(e.start) : `${t.from} ${fmt(e.start)} ${t.to} ${fmt(e.end)}`;
        return `<li class="${e.type}"><b>${badge}</b><span><strong>${esc(e.title)}</strong><small>${esc(when)}${e.type === 'holiday' ? ' · ' + t.holiday : ''}</small></span></li>`;
      }).join('') : `<li class="none">${t.none}</li>`;
    }
    cal.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.month) m = +b.dataset.month;
      else if (b.dataset.cal === 'prev') { m--; if (m < 0) { m = 11; y--; } }
      else if (b.dataset.cal === 'next') { m++; if (m > 11) { m = 0; y++; } }
      else if (b.dataset.cal === 'prev-year') y--;
      else if (b.dataset.cal === 'next-year') y++;
      render(true);
    });
    document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => setTimeout(() => render(false), 0)));
    render(false);
  }

  /* ---------- Slider des valeurs ---------- */
  const slider = $('quote-slider');
  if (slider) {
    const quotes = [...slider.querySelectorAll('.quote')], dots = [...slider.querySelectorAll('.quote-dots button')]; let i = 0, timer;
    if (quotes.length) {
      const go = n => { i = (n + quotes.length) % quotes.length; quotes.forEach((q, k) => q.classList.toggle('active', k === i)); dots.forEach((d, k) => { d.classList.toggle('active', k === i); d.setAttribute('aria-selected', k === i); }); };
      const auto = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches && quotes.length > 1) timer = setInterval(() => go(i + 1), 6000); };
      dots.forEach((d, k) => d.addEventListener('click', () => { go(k); auto(); })); go(0); auto();
    }
  }
})();
