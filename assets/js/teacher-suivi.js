/* Session enseignant : appel du jour et carnet de liaison (classes autorisées par l'administration). */
(() => {
  const page = document.getElementById('session-apprenant');
  const box = page?.querySelector('[data-ts-suivi]');
  if (!box) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const TYPES = { conduite: ['🙂', 'Conduite'], absence: ['🚫', 'Absence'], retard: ['⏰', 'Retard'], felicitations: ['🏅', 'Félicitations'], travail: ['📚', 'Travail scolaire'], sante: ['🩺', 'Santé'], avertissement: ['⚠️', 'Avertissement'], info: ['📢', 'Information'] };
  const LEVELS = [['excellent', '😃 Excellente'], ['bien', '🙂 Bonne'], ['moyen', '😐 À améliorer'], ['insuffisant', '😟 Préoccupante']];
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const fmt = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
  let D = null, cls = '', date = today(), tab = 'call', notice = '';

  const call = async (action, payload) => {
    const opt = { credentials: 'same-origin', cache: 'no-store' };
    if (payload) Object.assign(opt, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    let r; try { r = await fetch(`api/index.php?action=${action}`, opt); } catch { throw new Error('Le serveur ne répond pas. Réessayez.'); }
    const j = await r.json().catch(() => ({ ok: false, error: 'Réponse invalide du serveur.' }));
    if (!j.ok) throw new Error(j.error || 'Erreur');
    return j;
  };
  const load = async () => {
    try { D = await call('tSuiviLoad'); } catch (e) { box.innerHTML = `<p class="perf-empty">${esc(e.message)}</p>`; return; }
    if (!D.classes.includes(cls)) cls = D.classes.find(c => D.students.some(s => s.class === c)) || D.classes[0];
    draw();
  };
  const kids = () => D.students.filter(s => s.class === cls).sort((a, b) => (a.lastName + a.firstName).localeCompare(b.lastName + b.firstName));
  const nameOf = s => s ? `${s.lastName} ${s.firstName}` : '';

  function draw() {
    const list = kids();
    box.innerHTML = `
      <div class="tsv-bar">
        <label><span>Classe</span><select data-tsv-cls>${D.classes.map(c => `<option ${c === cls ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label><span>Date</span><input type="date" data-tsv-date value="${date}" max="${today()}"></label>
        <span class="tsv-who">👩🏾‍🏫 ${esc(D.name || D.email)} · ${list.length} élève${list.length > 1 ? 's' : ''}</span>
      </div>
      <div class="tsv-tabs" role="tablist">${[['call', '✅ Appel du jour'], ['note', '✍️ Écrire aux parents'], ['log', '📒 Messages envoyés']].map(([k, l]) => `<button type="button" role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-tsv-tab="${k}">${l}</button>`).join('')}</div>
      ${notice ? `<p class="tsv-notice">${notice}</p>` : ''}
      <div class="tsv-body">${!list.length ? '<p class="perf-empty">Aucun élève n’est encore inscrit dans cette classe.</p>' : ({ call: callView, note: noteView, log: logView })[tab](list)}</div>`;
    notice = '';
    if (tab === 'note') syncNote();
  }

  function callView(list) {
    const st = id => D.entries.find(e => e.studentId === id && e.date === date && ['absence', 'retard'].includes(e.type));
    return `<form data-tsv-call><ul class="tsv-call">${list.map(s => { const e = st(s.id), v = e ? e.type : 'present';
      return `<li><span class="tsv-name">${esc(nameOf(s))}${e && e.readAt ? ' <small>· vu par le parent</small>' : ''}</span><span class="tsv-seg" role="radiogroup" aria-label="${esc(nameOf(s))}">
        ${[['present', 'Présent'], ['absence', 'Absent'], ['retard', 'Retard']].map(([k, l]) => `<label class="tsv-${k}"><input type="radio" name="${s.id}" value="${k}" ${k === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</span></li>`; }).join('')}</ul>
      <div class="tsv-actions"><button class="btn btn-primary" type="submit">✔ Enregistrer l’appel</button><small>Seuls les absents et les retards sont transmis aux parents.</small></div></form>`;
  }

  function noteView(list) {
    return `<form class="tsv-form" data-tsv-note>
      <div class="tsv-quick">${['felicitations', 'conduite', 'travail', 'sante', 'info'].map(k => `<button type="button" data-tsv-quick="${k}">${TYPES[k][0]} ${TYPES[k][1]}</button>`).join('')}</div>
      <label><span>Élève</span><select name="student"><option value="">👥 Toute la classe</option>${list.map(s => `<option value="${s.id}">${esc(nameOf(s))}</option>`).join('')}</select></label>
      <label><span>Type</span><select name="type">${Object.entries(TYPES).map(([k, [i, l]]) => `<option value="${k}">${i} ${l}</option>`).join('')}</select></label>
      <label data-only="conduite"><span>Appréciation</span><select name="level">${LEVELS.map(([k, l]) => `<option value="${k}" ${k === 'bien' ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label data-only="absence retard" class="tsv-check"><input type="checkbox" name="justified"> Justifié(e) par la famille</label>
      <label class="tsv-wide"><span>Titre (facultatif)</span><input type="text" name="title" maxlength="160" placeholder="Ex. Excellent travail en lecture"></label>
      <label class="tsv-wide"><span>Message aux parents</span><textarea name="text" rows="4" maxlength="3000" placeholder="Un message clair et bienveillant."></textarea></label>
      <div class="tsv-actions tsv-wide"><button class="btn btn-primary" type="submit">📨 Publier dans le carnet</button><small>Signé : ${esc(D.name || D.email)}</small></div>
    </form>`;
  }
  function syncNote() {
    const f = box.querySelector('[data-tsv-note]'); if (!f) return;
    const toggle = () => f.querySelectorAll('[data-only]').forEach(el => { el.hidden = !el.dataset.only.split(' ').includes(f.type.value); });
    f.type.addEventListener('change', toggle); toggle();
    f.querySelectorAll('[data-tsv-quick]').forEach(b => b.addEventListener('click', () => { f.type.value = b.dataset.tsvQuick; toggle(); f.text.focus(); }));
  }

  function logView(list) {
    const ids = list.map(s => s.id);
    const items = D.entries.filter(e => ids.includes(e.studentId) || (!e.studentId && e.class === cls)).sort((a, b) => b.date.localeCompare(a.date));
    if (!items.length) return '<p class="perf-empty">Aucun message ces 60 derniers jours.</p>';
    return `<ul class="tsv-log">${items.map(e => { const s = D.students.find(x => x.id === e.studentId), t = TYPES[e.type] || TYPES.info;
      const read = s ? (e.readAt ? '<span class="ok">✔ Lu par le parent</span>' : '<span class="wait">⏳ Pas encore lu</span>') : `<span class="ok">${e.readCount} famille(s) ont lu</span>`;
      return `<li><span class="tsv-ico">${t[0]}</span><div><b>${s ? esc(nameOf(s)) : '👥 Toute la classe'}</b> · ${t[1]}${['absence', 'retard'].includes(e.type) ? (e.justified ? ' (justifié)' : '') : ''} · <time>${fmt(e.date)}</time>
        ${e.title ? `<br><span>${esc(e.title)}</span>` : ''}${e.text ? `<br><small>${esc(e.text.slice(0, 160))}</small>` : ''}<br>${read}${e.mine ? '' : ` <small>· par ${esc(e.by)}</small>`}</div>
        ${e.mine ? `<button type="button" class="tsv-del" data-tsv-del="${esc(e.id)}" aria-label="Supprimer">🗑</button>` : ''}</li>`; }).join('')}</ul>`;
  }

  box.addEventListener('change', e => {
    if (e.target.matches('[data-tsv-cls]')) { cls = e.target.value; draw(); }
    if (e.target.matches('[data-tsv-date]')) { date = e.target.value || today(); draw(); }
  });
  box.addEventListener('click', async e => {
    const t = e.target.closest('[data-tsv-tab]'); if (t) { tab = t.dataset.tsvTab; draw(); return; }
    const d = e.target.closest('[data-tsv-del]');
    if (d && confirm('Supprimer ce message ? Le parent ne le verra plus.')) {
      try { await call('tSuiviDelete', { id: d.dataset.tsvDel }); notice = 'Message supprimé.'; await load(); } catch (err) { alert(err.message); }
    }
  });
  box.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, btn = f.querySelector('[type=submit]');
    let entries = [];
    if (f.matches('[data-tsv-call]')) {
      const had = id => D.entries.find(x => x.studentId === id && x.date === date && ['absence', 'retard'].includes(x.type));
      entries = kids().map(s => [s, f.querySelector(`input[name="${s.id}"]:checked`)?.value, had(s.id)])
        .filter(([, v, h]) => v && (v !== 'present' || h) && v !== h?.type)
        .map(([s, v]) => ({ studentId: s.id, type: v, date, title: v === 'absence' ? 'Absent(e) ce jour' : v === 'retard' ? 'Arrivé(e) en retard' : '' }));
      if (!entries.length) { notice = kids().some(s => had(s.id)) ? 'Aucun changement par rapport à l’appel déjà enregistré.' : '👏 Tout le monde est présent : rien à transmettre aux parents.'; draw(); return; }
    } else {
      const sid = f.student.value, type = f.type.value;
      if (!sid && ['absence', 'retard', 'conduite', 'avertissement'].includes(type)) { alert('Pour ce type de message, choisissez un élève précis.'); return; }
      if (!f.text.value.trim() && !f.title.value.trim()) { alert('Écrivez un message pour les parents.'); return; }
      entries = [{ studentId: sid, class: cls, type, date, level: f.level.value, justified: f.justified.checked, title: f.title.value, text: f.text.value }];
    }
    btn.disabled = true;
    try {
      const r = await call('tSuiviSave', { entries });
      notice = f.matches('[data-tsv-call]') ? `✔ Appel enregistré : ${r.count} absence(s) / retard(s) transmis aux parents${r.removed ? `, ${r.removed} correction(s) (élève finalement présent)` : ''}.` : '✔ Message publié : les parents le verront dans « Suivi de mon enfant ».';
      await load();
    } catch (err) { alert(err.message); btn.disabled = false; }
  });

  /* Chargement à l'ouverture de la tuile ; effacement à la déconnexion */
  page.querySelector('[data-ts-open="suivi"]')?.addEventListener('click', () => { if (!page.querySelector('[data-ts-panel="suivi"]').hidden) load(); });
  page.querySelector('[data-ts-logout]')?.addEventListener('click', () => { D = null; box.innerHTML = '<p class="perf-empty">Chargement…</p>'; });
})();
