/* =====================================================================
   VERSION DE PRÉSENTATION (GitHub Pages) — aucun serveur, aucune vraie donnée.
   Ce fichier n'est utilisé QUE par la copie publiée sur cslaplume.github.io.
   - Espace parents : code de démonstration 12345 (contenu fictif)
   - Suivi de mon enfant : téléphone 01 00 00 00 00 + code 123456 (élèves fictifs)
   - Formulaires / espace enseignants : message « version de présentation »
   ===================================================================== */
(function () {
  var MSG = 'Version de présentation : cette fonction sera active sur le site officiel de l’école. Contactez le secrétariat au +229 01 61 16 96 69.';
  var PROGRAMS = window.CS_DEMO_PROGRAMS || { heads: '', list: '' };
  var real = window.fetch.bind(window);
  var ss = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} }
  };
  var reply = function (body) { return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } })); };
  var fail = function (msg) { return reply({ ok: false, error: msg }); };

  /* Dates relatives à aujourd'hui pour que la démo paraisse toujours récente */
  var day = function (n) { var d = new Date(); d.setDate(d.getDate() - n); while (d.getDay() === 0) d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); };
  var fr = function (n) { return new Date(day(n) + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };

  /* ---------- Espace parents (fictif) ---------- */
  var annonces = '<div class="ps-ann">'
    + '<article><span class="archive-date">' + fr(2) + '</span><h4>Réunion parents – enseignants</h4><p>Les parents sont invités à rencontrer les enseignants samedi à 9 h, dans la grande salle de réunion. (Exemple de démonstration)</p></article>'
    + '<article><span class="archive-date">' + fr(9) + '</span><h4>Sortie pédagogique des CE1 et CE2</h4><p>Visite du Musée Honmè de Porto-Novo. Autorisation parentale à rendre au maître de la classe. (Exemple de démonstration)</p></article>'
    + '<article><span class="archive-date">' + fr(20) + '</span><h4>Remise des bulletins du 1er trimestre</h4><p>Les bulletins sont remis aux parents contre émargement au secrétariat. (Exemple de démonstration)</p></article>'
    + '</div>';
  var frais = '<div class="ps-two">'
    + '<div class="ps-box"><h4>Listes de fournitures</h4><p>Les listes par classe (maternelle, CI, CP, CE1, CE2, CM1, CM2) seront téléchargeables ici en PDF.<br><em>Contenu de démonstration.</em></p></div>'
    + '<div class="ps-box"><h4>Frais de scolarité</h4><p>L’échéancier des frais de scolarité, de cantine et de transport sera publié ici, réservé aux parents.<br><em>Contenu de démonstration : montants non affichés.</em></p></div>'
    + '</div>';

  /* ---------- Suivi de mon enfant (élèves fictifs) ---------- */
  var DEMO_PHONE = '0100000000', DEMO_CODE = '123456';
  var acks = JSON.parse(ss.get('csDemoAcks') || '{}');
  var E = function (id, n, type, extra) { var o = { id: id, date: day(n), type: type, level: '', title: '', text: '', justified: false, by: '', forClass: false }; for (var k in extra) o[k] = extra[k]; o.readAt = acks[id] || (o.read ? day(n) + 'T18:00:00' : null); delete o.read; return o; };
  var famData = function () {
    return { ok: true, logged: true, parentName: 'Famille DÉMO (fictive)', children: [
      { id: 'demo1', firstName: 'Ami', lastName: 'EXEMPLE', class: 'CE1', teacher: 'M. DOSSOU (fictif)', entries: [
        E('d1', 0, 'felicitations', { title: 'Excellent travail en lecture', text: 'Ami a lu son texte avec beaucoup d’aisance devant toute la classe. Bravo !', by: 'M. DOSSOU' }),
        E('d2', 1, 'conduite', { level: 'excellent', title: 'Conduite de la semaine', text: 'Élève attentif, poli et serviable.', by: 'M. DOSSOU' }),
        E('d3', 3, 'travail', { title: 'Exercices de calcul à revoir', text: 'Merci de revoir avec lui les tables de multiplication par 6 et 7.', by: 'M. DOSSOU' }),
        E('d4', 6, 'retard', { title: 'Arrivée à 7 h 40', text: 'Arrivé avec 10 minutes de retard.', by: 'M. DOSSOU', read: true }),
        E('d5', 8, 'conduite', { level: 'bien', title: 'Conduite de la semaine', text: 'Bon comportement, un peu bavard en classe.', by: 'M. DOSSOU', read: true }),
        E('d6', 10, 'info', { title: 'Sortie pédagogique', text: 'Sortie au Musée Honmè : prévoir une casquette et une gourde.', by: 'Direction', forClass: true, read: true }),
        E('d7', 14, 'absence', { title: 'Absence', text: 'Absent toute la journée (certificat médical remis).', justified: true, by: 'M. DOSSOU', read: true }),
        E('d8', 15, 'conduite', { level: 'bien', title: 'Conduite de la semaine', text: 'Bonne participation.', by: 'M. DOSSOU', read: true })
      ] },
      { id: 'demo2', firstName: 'Lina', lastName: 'EXEMPLE', class: 'Maternelle — Grande section', teacher: 'Mme AGBO (fictive)', entries: [
        E('m1', 0, 'info', { title: 'Fête de fin de trimestre', text: 'Les enfants présenteront une petite chorégraphie. Tenue blanche souhaitée.', by: 'Mme AGBO', forClass: true }),
        E('m2', 2, 'conduite', { level: 'excellent', title: 'Conduite de la semaine', text: 'Très sage et appliquée dans les ateliers.', by: 'Mme AGBO' }),
        E('m3', 5, 'sante', { title: 'Petite chute à la récréation', text: 'Égratignure au genou, soignée à l’infirmerie. Tout va bien.', by: 'Mme AGBO', read: true }),
        E('m4', 9, 'felicitations', { title: 'Bravo pour le dessin', text: 'Son dessin est affiché dans la classe !', by: 'Mme AGBO', read: true })
      ] }
    ] };
  };

  /* ---------- Interception des appels au serveur ---------- */
  window.fetch = function (url, opt) {
    var u = String(url && url.url || url);
    if (u.indexOf('api/index.php') === -1) return real(url, opt);
    var a = (u.match(/action=([A-Za-z]+)/) || [])[1] || '';
    var part = (u.match(/part=([A-Za-z]+)/) || [])[1] || '';
    var b = {}; try { b = JSON.parse(opt && opt.body || '{}'); } catch (e) {}

    switch (a) {
      case 'hit': return reply({ ok: true });
      /* Espace parents */
      case 'resultsLogin':
        if (b.type === 'parents' && String(b.code) === '12345') { ss.set('csDemoRes', 'parents'); return reply({ ok: true, type: 'parents' }); }
        return fail(b.type === 'parents' ? 'Code incorrect. Pour la démonstration, utilisez le code 12345.' : MSG);
      case 'resultsMe':
        return reply(ss.get('csDemoRes') ? { ok: true, logged: true, type: 'parents', email: '', files: {} } : { ok: true, logged: false });
      case 'resultsLogout': ss.set('csDemoRes', null); return reply({ ok: true });
      case 'privateHtml':
        if (!ss.get('csDemoRes')) return fail('Reconnectez-vous à l’espace parents.');
        if (part === 'parents') return reply({ ok: true, annonces: annonces, frais: frais });
        if (part === 'programs') return reply({ ok: true, heads: PROGRAMS.heads, list: PROGRAMS.list });
        return fail(MSG);
      /* Suivi de mon enfant */
      case 'famLogin':
        if (String(b.phone || '').replace(/\D/g, '').slice(-10) === DEMO_PHONE && String(b.code) === DEMO_CODE) { ss.set('csDemoFam', '1'); return reply({ ok: true }); }
        return fail('Identifiants incorrects. Pour la démonstration : téléphone 01 00 00 00 00 et code 123456.');
      case 'famMe': return reply(ss.get('csDemoFam') ? famData() : { ok: true, logged: false });
      case 'famAck': acks[b.id] = new Date().toISOString(); ss.set('csDemoAcks', JSON.stringify(acks)); return reply({ ok: true, readAt: acks[b.id] });
      case 'famLogout': ss.set('csDemoFam', null); return reply({ ok: true });
      default: return reply({ ok: false, logged: false, error: MSG });
    }
  };

  /* Bandeau d'aide sur les écrans de connexion (démonstration uniquement) */
  var hint = function (sel, html) {
    var el = document.querySelector(sel); if (!el || el.querySelector('.demo-hint')) return;
    var p = document.createElement('p'); p.className = 'demo-hint'; p.innerHTML = html;
    p.style.cssText = 'margin:14px auto 0;padding:10px 14px;border-radius:12px;background:#fff7d6;border:1px dashed #d4a300;color:#5a4500;font-size:13.5px;line-height:1.5;max-width:420px;text-align:center';
    el.appendChild(p);
  };
  document.addEventListener('DOMContentLoaded', function () {
    hint('#session-parents form', '🎤 <b>Démonstration</b> : code parental <b>12345</b> (contenu fictif)');
    hint('[data-sv-form]', '🎤 <b>Démonstration</b> : téléphone <b>01 00 00 00 00</b> et code <b>123456</b> (élèves fictifs)');
  });
})();
