/* Version de présentation (GitHub Pages) : pas de serveur PHP.
   Les envois de formulaires et les espaces privés affichent un message clair. */
(function () {
  var MSG = 'Version de présentation : cette fonction sera active sur le site officiel de l’école. Contactez le secrétariat au +229 01 61 16 96 69.';
  var real = window.fetch.bind(window);
  window.fetch = function (url, opt) {
    var u = String(url && url.url || url);
    if (u.indexOf('api/index.php') === -1) return real(url, opt);
    var a = (u.match(/action=([A-Za-z]+)/) || [])[1] || '';
    var body = a === 'hit' ? { ok: true }
      : /^(me|resMe|famMe|parentMe|teacherMe)$/.test(a) || /Me$/.test(a) ? { ok: true, logged: false }
      : { ok: false, logged: false, error: MSG };
    return Promise.resolve(new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } }));
  };
})();