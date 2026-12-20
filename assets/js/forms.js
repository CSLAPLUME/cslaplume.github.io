/* Formulaires de la page Contact : demande de contact et demande de bulletin.
   Les demandes sont enregistrées et consultables dans l'administration (« Demandes reçues »). */
(() => {
  const wrap = document.getElementById('formulaires'); if (!wrap) return;
  const success = wrap.dataset.success || 'Merci ! Votre demande a bien été envoyée.';
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

  wrap.querySelectorAll('form[data-form]').forEach(form => {
    const msg = form.querySelector('.form-msg'), btn = form.querySelector('button[type=submit]');
    const show = (text, type) => { msg.textContent = text; msg.className = 'form-msg show ' + type; };
    form.addEventListener('input', e => e.target.closest('.f')?.classList.remove('invalid'));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      /* Vérification des champs obligatoires */
      let first = null;
      form.querySelectorAll('[required]').forEach(el => {
        const bad = !el.value.trim() || (el.type === 'email' && !emailOk(el.value)) || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 8);
        el.closest('.f').classList.toggle('invalid', bad);
        if (bad && !first) first = el;
      });
      if (first) { show('Merci de remplir correctement les champs marqués en rouge.', 'error'); first.focus(); return; }

      const data = Object.fromEntries(new FormData(form).entries());
      data.type = form.dataset.form;
      btn.disabled = true; const label = btn.innerHTML; btn.innerHTML = 'Envoi en cours…';
      try {
        const res = await fetch('api/index.php?action=submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const json = await res.json();
        if (!json.ok) throw new Error(json.error || 'Erreur');
        form.reset(); show(success, 'success');
        form.classList.add('sent'); setTimeout(() => form.classList.remove('sent'), 1200);
      } catch (err) {
        show(err.message && err.message !== 'Failed to fetch' && !/JSON/.test(err.message)
          ? err.message
          : 'L’envoi n’a pas abouti. Vous pouvez aussi appeler le secrétariat.', 'error');
      }
      btn.disabled = false; btn.innerHTML = label;
    });
  });
})();
