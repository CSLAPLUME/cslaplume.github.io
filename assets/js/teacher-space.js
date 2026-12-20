/* Session enseignant : connexion par e-mail + mot de passe, puis Espace enseignants.
   Identifiants vérifiés par le serveur ; annonces et documents envoyés seulement après connexion. */
(() => {
  const page = document.getElementById('session-apprenant'); if (!page) return;
  const lock = page.querySelector('[data-ts-lock]'), space = page.querySelector('[data-ts-space]');
  const form = page.querySelector('[data-ts-form]'); if (!form) return;
  const msg = form.querySelector('.res-login-msg');
  const call = async (action, payload) => {
    if (location.protocol === 'file:') throw new Error('Les connexions ne fonctionnent pas en ouvrant le fichier directement. Ouvrez le site avec le raccourci « CS LA PLUME - Site ».');
    const opt = payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {};
    let res;
    try { res = await fetch(`api/index.php?action=${action}`, { credentials: 'same-origin', cache: 'no-store', ...opt }); }
    catch { throw new Error('Le serveur du site ne répond pas. Réessayez dans un instant.'); }
    const json = await res.json().catch(() => ({ ok: false, error: 'Réponse invalide du serveur.' }));
    if (!json.ok) throw new Error(json.error || 'Erreur');
    return json;
  };

  function showLock() {
    space.hidden = true; lock.hidden = false; msg.textContent = '';
    page.querySelectorAll('[data-private]').forEach(el => (el.innerHTML = '<p class="perf-empty">Chargement…</p>'));
    form.querySelectorAll('input').forEach(i => { if (document.activeElement !== i) i.value = ''; });
  }
  async function showSpace(email) {
    lock.hidden = true; space.hidden = false;
    page.querySelector('[data-ts-who]').textContent = 'Session enseignant' + (email ? ' · ' + email : '');
    page.querySelectorAll('[data-ts-panel]').forEach(p => (p.hidden = true));
    page.querySelectorAll('.ps-tile').forEach(t => t.classList.remove('on'));
    space.classList.remove('in'); void space.offsetWidth; space.classList.add('in');
    try {
      const r = await call('privateHtml&part=teachers');
      ['t-annonces', 't-documents'].forEach(k => { const el = page.querySelector(`[data-private="${k}"]`); if (el) el.innerHTML = r[k] || ''; });
    } catch { showLock(); }
  }
  async function enter() {
    if (location.hash !== '#session-apprenant') return;
    let me = null; try { me = await call('resultsMe'); } catch {}
    if (me?.logged && me.type === 'teachers') showSpace(me.email); else showLock();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault(); msg.textContent = ''; form.classList.remove('error');
    const email = form.email.value.trim(), password = form.password.value;
    if (!email || !password) { msg.textContent = 'Merci de remplir les deux champs.'; form.classList.add('error'); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      await call('resultsLogin', { type: 'teachers', email, password });
      form.password.value = ''; form.classList.add('success');
      setTimeout(() => { form.classList.remove('success'); showSpace(email.toLowerCase()); scrollTo({ top: 0, behavior: 'instant' }); }, 400);
    } catch (err) { msg.textContent = err.message; form.classList.add('error'); form.password.value = ''; form.password.focus(); }
    btn.disabled = false;
  });

  page.querySelector('[data-ts-logout]').addEventListener('click', async () => { try { await call('resultsLogout', {}); } catch {} showLock(); });

  page.querySelectorAll('[data-ts-open]').forEach(t => t.addEventListener('click', () => {
    const panel = page.querySelector(`[data-ts-panel="${t.dataset.tsOpen}"]`), wasOpen = !panel.hidden;
    page.querySelectorAll('[data-ts-panel]').forEach(p => (p.hidden = true));
    page.querySelectorAll('.ps-tile').forEach(x => x.classList.remove('on'));
    if (!wasOpen) { panel.hidden = false; t.classList.add('on'); panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }));

  addEventListener('hashchange', enter);
  enter();
})();
