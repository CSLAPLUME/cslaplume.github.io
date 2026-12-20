/* Session parents : code parental demandé dès l'arrivée, puis Espace parents.
   Le code est vérifié par le serveur (api/index.php). */
(() => {
  const page = document.getElementById('session-parents'); if (!page) return;
  const API = 'api/index.php';
  const lock = page.querySelector('[data-ps-lock]'), space = page.querySelector('[data-ps-space]');
  const form = page.querySelector('[data-ps-form]'), msg = form.querySelector('.res-login-msg');
  const boxes = [...form.querySelectorAll('.res-code input')];
  const KEY = 'csParentsOk';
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
  const flag = v => { try { v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); } catch {} };
  const hasFlag = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

  function showLock() {
    space.hidden = true; lock.hidden = false;
    boxes.forEach(b => (b.value = '')); msg.textContent = '';
    page.classList.remove('play'); void page.offsetWidth; page.classList.add('play');
    setTimeout(() => boxes[0]?.focus(), 350);
  }
  /* Annonces et frais : envoyés par le serveur seulement après connexion (absents de la page publique) */
  async function loadPrivate() {
    try {
      const r = await call('privateHtml&part=parents');
      ['annonces', 'frais'].forEach(k => { const el = page.querySelector(`[data-private="${k}"]`); if (el) el.innerHTML = r[k] || ''; });
    } catch (err) { if (/Reconnectez/.test(err.message)) { flag(false); showLock(); } }
  }
  function showSpace() {
    loadPrivate();
    lock.hidden = true; space.hidden = false;
    page.querySelectorAll('[data-ps-panel]').forEach(p => (p.hidden = true));
    page.querySelectorAll('.ps-tile').forEach(t => t.classList.remove('on'));
    space.classList.remove('in'); void space.offsetWidth; space.classList.add('in');
  }
  async function enter() {
    if (location.hash !== '#session-parents') return;
    let me = null; try { me = await call('resultsMe'); } catch {}
    if (hasFlag() && me?.logged && me.type === 'parents') showSpace(); else { flag(false); showLock(); }
  }

  /* Connexion avec le code parental */
  form.addEventListener('submit', async e => {
    e.preventDefault(); msg.textContent = ''; form.classList.remove('error');
    const code = boxes.map(b => b.value).join('');
    if (!/^\d{5}$/.test(code)) { msg.textContent = 'Le code parental contient 5 chiffres.'; form.classList.add('error'); return; }
    const btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    try { await call('resultsLogin', { type: 'parents', code }); flag(true); form.classList.add('success'); setTimeout(() => { form.classList.remove('success'); showSpace(); scrollTo({ top: 0, behavior: 'instant' }); }, 400); }
    catch (err) { msg.textContent = err.message; form.classList.add('error'); boxes.forEach(b => (b.value = '')); boxes[0].focus(); }
    btn.disabled = false;
  });

  /* Déconnexion */
  page.querySelector('[data-ps-logout]').addEventListener('click', async () => { try { await call('resultsLogout', {}); } catch {} flag(false); page.querySelectorAll('[data-private]').forEach(el => (el.innerHTML = '')); showLock(); });

  /* Tuiles : ouvrent la rubrique correspondante sous les tuiles */
  page.querySelectorAll('[data-ps-open]').forEach(t => t.addEventListener('click', () => {
    const key = t.dataset.psOpen, panel = page.querySelector(`[data-ps-panel="${key}"]`);
    const wasOpen = !panel.hidden;
    page.querySelectorAll('[data-ps-panel]').forEach(p => (p.hidden = true));
    page.querySelectorAll('.ps-tile').forEach(x => x.classList.remove('on'));
    if (!wasOpen) { panel.hidden = false; t.classList.add('on'); panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); panel.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }));

  /* Formulaires absence / rendez-vous */
  page.querySelectorAll('[data-ps-submit]').forEach(f => {
    const out = f.querySelector('.form-msg');
    f.addEventListener('input', e => e.target.closest('.f')?.classList.remove('invalid'));
    f.addEventListener('submit', async e => {
      e.preventDefault();
      let first = null;
      f.querySelectorAll('[required]').forEach(el => { const bad = !el.value.trim() || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 8); el.closest('.f').classList.toggle('invalid', bad); if (bad && !first) first = el; });
      if (first) { out.textContent = 'Merci de remplir les champs marqués en rouge.'; out.className = 'form-msg show error'; first.focus(); return; }
      const data = Object.fromEntries(new FormData(f).entries()); data.type = f.dataset.psSubmit;
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        await call('submit', data); f.reset();
        out.textContent = data.type === 'absence' ? 'Merci, l’absence a bien été signalée à l’école.' : 'Merci, votre demande de rendez-vous a été envoyée. Le secrétariat vous recontactera.';
        out.className = 'form-msg show success';
      } catch (err) {
        out.textContent = err.message; out.className = 'form-msg show error';
        if (/Reconnectez/.test(err.message)) { flag(false); setTimeout(showLock, 1200); }
      }
      btn.disabled = false;
    });
  });

  addEventListener('hashchange', enter);
  enter();
})();
