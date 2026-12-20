/* Accès protégés (résultats et programmes) : code parental (5 chiffres) ou compte enseignant.
   Les identifiants sont vérifiés par le serveur (api/index.php), jamais dans la page. */
(() => {
  const API = 'api/index.php';
  const call = async (action, payload) => {
    const opt = payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {};
    if (location.protocol === 'file:') throw new Error('Les connexions ne fonctionnent pas en ouvrant le fichier directement. Ouvrez le site avec le raccourci « CS LA PLUME - Site ».');
    let res;
    try { res = await fetch(`${API}?action=${action}`, { credentials: 'same-origin', cache: 'no-store', ...opt }); }
    catch { throw new Error('Le serveur du site ne répond pas. Ouvrez le site avec le raccourci « CS LA PLUME - Site » et laissez la fenêtre noire ouverte.'); }
    const json = await res.json().catch(() => ({ ok: false, error: 'Réponse invalide du serveur.' }));
    if (!json.ok) throw new Error(json.error || 'Erreur');
    return json;
  };
  /* Mémoire de navigation (onglet en cours) */
  const read = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const store = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch {} };
  const json = k => { try { return JSON.parse(read(k)) || null; } catch { return null; } };
  const getYear = () => json('csResYear'), getProg = () => json('csResProg');
  const nextPage = () => read('csResNext') || '#espace-resultats';

  const showLabels = () => {
    const y = getYear(), pg = getProg();
    document.querySelectorAll('.res-login [data-res-year-label], #espace-resultats [data-res-year-label]').forEach(el => { el.textContent = y ? y.title : 'Année scolaire'; });
    document.querySelectorAll('[data-prog-label]').forEach(el => { el.textContent = pg ? 'Programme ' + pg.title : 'Programme'; });
  };

  /* Clics : année choisie (résultats) ou programme choisi */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-res-year],[data-prog]'); if (!a) return;
    if (a.dataset.resYear) { store('csResYear', { num: a.dataset.resYear, title: a.dataset.resTitle || ('Année scolaire ' + a.dataset.resYear) }); store('csResNext', null); }
    if (a.dataset.prog) { store('csResProg', { key: a.dataset.prog, title: a.dataset.progTitle || '' }); store('csResNext', '#programme-contenu'); store('csProgOk', null); }
  });

  /* ----- Code parental : 5 cases par formulaire, passage automatique ----- */
  document.querySelectorAll('.res-code').forEach(group => {
    const boxes = [...group.querySelectorAll('input')];
    boxes.forEach((b, i) => {
      b.addEventListener('input', () => {
        const digits = b.value.replace(/\D/g, '');
        /* Plusieurs chiffres d'un coup (saisie rapide, remplissage automatique) : on les répartit */
        if (digits.length > 1) { digits.slice(0, 5 - i).split('').forEach((d, k) => { boxes[i + k].value = d; }); (boxes[Math.min(i + digits.length, 4)]).focus(); }
        else { b.value = digits; if (b.value && boxes[i + 1]) boxes[i + 1].focus(); }
        if (boxes.every(x => /^\d$/.test(x.value))) b.form.requestSubmit();
      });
      b.addEventListener('focus', () => b.select());
      b.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !b.value && boxes[i - 1]) { e.preventDefault(); boxes[i - 1].value = ''; boxes[i - 1].focus(); }
        if (e.key === 'ArrowLeft' && boxes[i - 1]) { e.preventDefault(); boxes[i - 1].focus(); }
        if (e.key === 'ArrowRight' && boxes[i + 1]) { e.preventDefault(); boxes[i + 1].focus(); }
      });
      b.addEventListener('paste', e => {
        const digits = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 5); if (!digits) return;
        e.preventDefault(); digits.split('').forEach((d, k) => { if (boxes[k]) boxes[k].value = d; }); (boxes[digits.length] || boxes[4]).focus();
        if (digits.length === 5) b.form.requestSubmit();
      });
    });
  });

  /* ----- Formulaires de connexion ----- */
  document.querySelectorAll('[data-res-login]:not([data-ps-form])').forEach(form => {
    const msg = form.querySelector('.res-login-msg'), btn = form.querySelector('button[type=submit]');
    const boxes = [...form.querySelectorAll('.res-code input')];
    form.addEventListener('submit', async e => {
      e.preventDefault(); msg.textContent = ''; form.classList.remove('error');
      const type = form.dataset.resLogin, payload = { type };
      if (type === 'parents') {
        payload.code = boxes.map(b => b.value).join('');
        if (!/^\d{5}$/.test(payload.code)) { msg.textContent = 'Le code parental contient 5 chiffres.'; form.classList.add('error'); return; }
      } else {
        payload.email = form.email.value.trim(); payload.password = form.password.value;
        if (!payload.email || !payload.password) { msg.textContent = 'Merci de remplir les deux champs.'; form.classList.add('error'); return; }
      }
      btn.disabled = true;
      try {
        await call('resultsLogin', payload);
        form.classList.add('success'); form.reset();
        const dest = form.dataset.nextPage || nextPage();
        if (dest === '#programme-contenu') store('csProgOk', (getProg() || {}).key || 'all');
        setTimeout(() => { form.classList.remove('success'); location.hash = dest; }, 450);
      } catch (err) {
        msg.textContent = err.message; form.classList.add('error');
        if (boxes.length) { boxes.forEach(b => (b.value = '')); boxes[0].focus(); }
      }
      btn.disabled = false;
    });
  });

  let me = null;
  const whoAmI = async () => { try { me = await call('resultsMe'); } catch { me = null; } return me; };

  /* ----- Espace résultats (classes) ----- */
  const space = document.getElementById('espace-resultats');
  async function enterSpace() {
    if (location.hash !== '#espace-resultats' || !space) return;
    space.classList.add('locked');
    if (!(await whoAmI())?.logged) { location.replace('#acces-parents'); return; }
    if (!getYear()) store('csResYear', { num: '', title: 'Année scolaire' });
    showLabels();
    space.querySelector('[data-res-role]').textContent = me.type === 'teachers' ? `Espace enseignants · ${me.email}` : 'Espace parents';
    space.querySelector('.res-class-panel').innerHTML = '';
    space.querySelectorAll('.res-class').forEach(c => c.classList.remove('on'));
    space.classList.remove('locked');
  }
  space?.querySelectorAll('.res-class').forEach(btn => btn.addEventListener('click', () => {
    space.querySelectorAll('.res-class').forEach(c => c.classList.toggle('on', c === btn));
    const y = getYear() || {}, file = me?.files?.[y.num];
    space.querySelector('.res-class-panel').innerHTML = `<div class="res-panel-card"><b>Classe de ${btn.dataset.class}</b><span>${y.title || ''}</span>`
      + (file ? `<a class="btn btn-primary res-btn" href="${file}" target="_blank" rel="noopener" download>⬇ Télécharger les résultats</a>`
              : `<p>Les résultats de cette classe seront mis en ligne par l’école prochainement.</p>`) + '</div>';
  }));

  /* ----- Programme : table des matières par classe (après connexion) ----- */
  const progPage = document.getElementById('programme-contenu');
  async function enterProgram() {
    if (location.hash !== '#programme-contenu' || !progPage) return;
    progPage.classList.add('locked');
    const pg = getProg();
    const unlocked = read('csProgOk') && read('csProgOk') === ((pg || {}).key || 'all');
    if (!unlocked || !(await whoAmI())?.logged) { store('csResNext', '#programme-contenu'); location.replace('#acces-programme'); return; }
    /* Contenu du programme : envoyé par le serveur seulement après connexion */
    try {
      const r = await call('privateHtml&part=programs');
      progPage.querySelector('[data-private="heads"]').innerHTML = r.heads || '';
      progPage.querySelector('[data-private="list"]').innerHTML = r.list || '';
    } catch { store('csResNext', '#programme-contenu'); location.replace('#acces-programme'); return; }
    const heads = [...progPage.querySelectorAll('[data-prog-content]')];
    heads.forEach(h => { h.hidden = !(pg && h.dataset.progContent === pg.key); });
    if (!pg && heads[0]) heads[0].hidden = false;
    progPage.classList.remove('locked');
    progPage.classList.remove('play'); void progPage.offsetWidth; progPage.classList.add('play');
  }
  progPage?.querySelectorAll('[data-toc-class]').forEach(btn => btn.addEventListener('click', () => {
    progPage.querySelectorAll('[data-toc-class]').forEach(c => c.classList.toggle('on', c === btn));
    progPage.querySelector('[data-toc-label]').textContent = 'Classe de ' + btn.dataset.tocClass;
    const list = progPage.querySelector('.prog-toc-list'); list.classList.remove('swap'); void list.offsetWidth; list.classList.add('swap');
  }));

  /* Déjà connecté : on évite de redemander l'accès */
  function clearLogins() {
    const sec = document.querySelector(location.hash && /^#[\w-]+$/.test(location.hash) ? location.hash : 'body');
    if (!sec) return;
    const wipe = () => sec.querySelectorAll('[data-res-login]').forEach(f => {
      f.querySelectorAll('input').forEach(i => { if (document.activeElement !== i || i.type === 'password' && i.value.length > 20) i.value = ''; });
      const m = f.querySelector('.res-login-msg'); if (m) m.textContent = ''; f.classList.remove('error');
    });
    wipe(); setTimeout(wipe, 350);
  }
  async function maybeSkip() {
    const h = location.hash; showLabels();
    if (['#acces-parents', '#acces-enseignants', '#acces-programme'].includes(h)) clearLogins();
    if (h === '#acces-programme') { setTimeout(() => document.querySelector('#acces-programme .res-code input')?.focus(), 300); return; }
    if (h !== '#acces-parents' && h !== '#acces-enseignants') return;
    const r = await whoAmI();
    if (r?.logged && ((h === '#acces-parents' && r.type === 'parents') || (h === '#acces-enseignants' && r.type === 'teachers'))) location.hash = nextPage();
  }

  document.querySelectorAll('[data-res-logout]').forEach(b => b.addEventListener('click', async () => {
    try { await call('resultsLogout', {}); } catch {}
    store('csProgOk', null);
    document.querySelectorAll('#programme-contenu [data-private], #session-parents [data-private]').forEach(el => (el.innerHTML = ''));
    location.hash = b.closest('#programme-contenu') ? '#programmes' : '#resultats';
  }));
  addEventListener('hashchange', () => { enterSpace(); enterProgram(); maybeSkip(); });
  enterSpace(); enterProgram(); maybeSkip();
})();
