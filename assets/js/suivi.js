/* Suivi de mon enfant : connexion par famille (téléphone + code personnel), conduite, assiduité, carnet de liaison. */
(() => {
  const root = document.getElementById('suivi');
  if (!root) return;
  const API = 'api/index.php';
  const $ = s => root.querySelector(s);
  const lock = $('[data-sv-lock]'), space = $('[data-sv-space]'), form = $('[data-sv-form]');
  const msg = form.querySelector('.res-login-msg');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const TYPES = {
    conduite: ['🙂', 'Conduite', '#1f65b8'], absence: ['🚫', 'Absence', '#c8102e'], retard: ['⏰', 'Retard', '#c25e00'],
    felicitations: ['🏅', 'Félicitations', '#007a39'], travail: ['📚', 'Travail scolaire', '#6a52c8'], sante: ['🩺', 'Santé', '#0a7488'],
    avertissement: ['⚠️', 'Avertissement', '#b3261e'], info: ['📢', 'Information', '#4f5888']
  };
  const LEVELS = { excellent: ['😃', 'Excellente', '#007a39', 4], bien: ['🙂', 'Bonne', '#2f8f4e', 3], moyen: ['😐', 'À améliorer', '#c25e00', 2], insuffisant: ['😟', 'Préoccupante', '#c8102e', 1] };
  const FILTERS = [['all', 'Tout'], ['unread', 'Non lus'], ['conduite', 'Conduite'], ['assiduite', 'Assiduité'], ['felicitations', 'Félicitations'], ['travail', 'Travail'], ['sante', 'Santé'], ['info', 'Informations']];
  const inFilter = (e, f) => f === 'all' || (f === 'unread' ? !e.readAt : f === 'assiduite' ? ['absence', 'retard'].includes(e.type)
    : f === 'conduite' ? ['conduite', 'avertissement'].includes(e.type) : e.type === f);

  const months = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const fmt = iso => { const [y, m, d] = String(iso).split('-').map(Number); return y ? `${d === 1 ? '1er' : d} ${months[m - 1]} ${y}` : ''; };
  const now = new Date();
  const yearStart = `${now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1}-09-01`;

  let state = null, current = 0, filter = 'all';

  const call = async (action, payload) => {
    const opt = { method: payload ? 'POST' : 'GET', credentials: 'same-origin', headers: {} };
    if (payload) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(payload); }
    let r, j;
    try { r = await fetch(`${API}?action=${action}`, opt); j = await r.json(); }
    catch { throw new Error('Le service est momentanément indisponible. Réessayez dans un instant.'); }
    if (!j.ok) { const e = new Error(j.error || 'Erreur'); e.status = r.status; throw e; }
    return j;
  };

  const showLock = () => { lock.hidden = false; space.hidden = true; state = null; $('[data-sv-child]').innerHTML = ''; };
  const load = async () => {
    try {
      const r = await call('famMe');
      if (!r.logged) return showLock();
      state = r; lock.hidden = true; space.hidden = false;
      $('[data-sv-hello]').textContent = r.parentName ? `Bonjour ${r.parentName}` : 'Bonjour';
      if (current >= r.children.length) current = 0;
      renderKids(); renderChild();
    } catch { showLock(); }
  };

  const renderKids = () => {
    const box = $('[data-sv-kids]');
    box.hidden = state.children.length < 2;
    box.innerHTML = state.children.map((c, i) => {
      const unread = c.entries.filter(e => !e.readAt).length;
      return `<button type="button" role="tab" aria-selected="${i === current}" class="${i === current ? 'on' : ''}" data-sv-kid="${i}"><b>${esc(c.firstName)}</b><small>${esc(c.class)}</small>${unread ? `<em>${unread}</em>` : ''}</button>`;
    }).join('');
  };

  const renderChild = () => {
    const box = $('[data-sv-child]');
    const c = state.children[current];
    if (!c) { box.innerHTML = '<p class="sv-empty">Aucun enfant n’est encore rattaché à votre numéro. Contactez le secrétariat de l’école.</p>'; return; }
    const year = c.entries.filter(e => e.date >= yearStart);
    const abs = year.filter(e => e.type === 'absence'), ret = year.filter(e => e.type === 'retard');
    const absNJ = abs.filter(e => !e.justified).length;
    const cond = c.entries.filter(e => e.type === 'conduite' && LEVELS[e.level]);
    const last = cond[0] ? LEVELS[cond[0].level] : null;
    const trend = cond.slice(0, 8).reverse();
    const fel = year.filter(e => e.type === 'felicitations').length;
    const unread = c.entries.filter(e => !e.readAt).length;
    const list = c.entries.filter(e => inFilter(e, filter));
    const initials = ((c.firstName[0] || '') + (c.lastName[0] || '')).toUpperCase();

    box.innerHTML = `
      <div class="sv-id">
        <span class="sv-avatar" aria-hidden="true">${esc(initials)}</span>
        <div><h3>${esc(c.firstName)} ${esc(c.lastName)}</h3><p>Classe : <b>${esc(c.class)}</b>${c.teacher ? ` · Enseignant(e) : <b>${esc(c.teacher)}</b>` : ''}</p></div>
      </div>
      <div class="sv-cards">
        <div class="sv-card" style="--c:${last ? last[2] : '#8a8d96'}">
          <span class="sv-card-k">Conduite</span>
          <b class="sv-card-v">${last ? `${last[0]} ${last[1]}` : '—'}</b>
          <small>${cond[0] ? 'Dernière appréciation : ' + fmt(cond[0].date) : 'Aucune appréciation pour le moment'}</small>
          ${trend.length > 1 ? `<div class="sv-trend" aria-label="Évolution de la conduite">${trend.map(e => `<i style="--h:${LEVELS[e.level][3] * 25}%;--c:${LEVELS[e.level][2]}" title="${fmt(e.date)} : ${LEVELS[e.level][1]}"></i>`).join('')}</div>` : ''}
        </div>
        <div class="sv-card" style="--c:${absNJ ? '#c8102e' : '#007a39'}">
          <span class="sv-card-k">Assiduité <small>(cette année)</small></span>
          <b class="sv-card-v">${abs.length} absence${abs.length > 1 ? 's' : ''}</b>
          <small>${abs.length ? `${abs.length - absNJ} justifiée${abs.length - absNJ > 1 ? 's' : ''} · ${absNJ} non justifiée${absNJ > 1 ? 's' : ''}` : 'Aucune absence 👏'}<br>${ret.length} retard${ret.length > 1 ? 's' : ''}</small>
        </div>
        <div class="sv-card" style="--c:#007a39">
          <span class="sv-card-k">Félicitations <small>(cette année)</small></span>
          <b class="sv-card-v">🏅 ${fel}</b>
          <small>${fel ? 'Bravo, continuez ainsi !' : 'Les encouragements apparaîtront ici.'}</small>
        </div>
        <div class="sv-card" style="--c:${unread ? '#e07a00' : '#007a39'}">
          <span class="sv-card-k">Messages</span>
          <b class="sv-card-v">${unread ? `📩 ${unread} non lu${unread > 1 ? 's' : ''}` : '✔ Tout est lu'}</b>
          <small>${c.entries.length} message${c.entries.length > 1 ? 's' : ''} au total</small>
        </div>
      </div>
      <div class="sv-filters" role="group" aria-label="Filtrer le carnet">${FILTERS.map(([k, l]) => `<button type="button" class="${k === filter ? 'on' : ''}" data-sv-filter="${k}">${l}</button>`).join('')}</div>
      <div class="sv-timeline">${list.length ? list.map(e => {
        const t = TYPES[e.type] || TYPES.info, lv = e.type === 'conduite' ? LEVELS[e.level] : null;
        return `<article class="sv-entry${e.readAt ? '' : ' unread'}" style="--c:${t[2]}">
          <div class="sv-entry-ico" aria-hidden="true">${t[0]}</div>
          <div class="sv-entry-body">
            <header><span class="sv-entry-type">${t[1]}</span>${lv ? `<span class="sv-pill" style="--p:${lv[2]}">${lv[0]} ${lv[1]}</span>` : ''}
              ${['absence', 'retard'].includes(e.type) ? `<span class="sv-pill" style="--p:${e.justified ? '#007a39' : '#c8102e'}">${e.justified ? 'Justifié' : 'Non justifié'}</span>` : ''}
              ${e.forClass ? '<span class="sv-pill" style="--p:#4f5888">Toute la classe</span>' : ''}<time>${fmt(e.date)}</time></header>
            ${e.title ? `<h4>${esc(e.title)}</h4>` : ''}
            ${e.text ? `<p>${esc(e.text).replace(/\n/g, '<br>')}</p>` : ''}
            <footer>${e.by ? `<span>— ${esc(e.by)}</span>` : '<span></span>'}
              ${e.readAt ? `<span class="sv-read">✔ Lu le ${fmt(e.readAt.slice(0, 10))}</span>` : `<button type="button" class="btn btn-primary sv-ack" data-sv-ack="${esc(e.id)}">J’ai pris connaissance</button>`}</footer>
          </div></article>`;
      }).join('') : `<p class="sv-empty">${filter === 'all' ? 'Aucune information pour le moment. Les messages de l’école apparaîtront ici.' : 'Aucun message dans cette catégorie.'}</p>`}</div>`;
  };

  /* Connexion */
  form.addEventListener('submit', async e => {
    e.preventDefault(); msg.textContent = ''; form.classList.remove('error');
    const phone = form.phone.value.trim(), code = form.code.value.trim();
    if (phone.replace(/\D/g, '').length < 8) { msg.textContent = 'Saisissez le numéro de téléphone donné à l’école.'; form.classList.add('error'); return; }
    if (!/^\d{6}$/.test(code)) { msg.textContent = 'Le code personnel contient 6 chiffres.'; form.classList.add('error'); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try { await call('famLogin', { phone, code }); form.reset(); current = 0; filter = 'all'; await load(); scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (err) { msg.textContent = err.message; form.classList.add('error'); }
    btn.disabled = false;
  });
  form.code.addEventListener('input', () => { form.code.value = form.code.value.replace(/\D/g, '').slice(0, 6); });

  root.addEventListener('click', async e => {
    const kid = e.target.closest('[data-sv-kid]');
    if (kid) { current = +kid.dataset.svKid; filter = 'all'; renderKids(); renderChild(); return; }
    const f = e.target.closest('[data-sv-filter]');
    if (f) { filter = f.dataset.svFilter; renderChild(); return; }
    const ack = e.target.closest('[data-sv-ack]');
    if (ack) {
      ack.disabled = true;
      try {
        const r = await call('famAck', { id: ack.dataset.svAck });
        state.children.forEach(c => c.entries.forEach(en => { if (en.id === ack.dataset.svAck) en.readAt = r.readAt; }));
        renderKids(); renderChild();
      } catch (err) { ack.disabled = false; if (err.status === 401) showLock(); else alert(err.message); }
      return;
    }
    if (e.target.closest('[data-sv-logout]')) { await call('famLogout', {}).catch(() => {}); showLock(); }
  });

  /* Vérifie la connexion à l'ouverture de la page Suivi */
  const check = () => { if (location.hash === '#suivi') load(); };
  addEventListener('hashchange', check); check();
})();
