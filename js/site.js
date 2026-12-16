// Jenyan: código compartido por todas las páginas.
// Contador de visitas, botón flotante de WhatsApp, botones de paquete y formulario de reserva.
(function () {
  var WA = '523320339939';
  var body = document.body;

  // Contador de visitas (panel de estadísticas).
  // Solo cuenta si alguien toca, desliza, mueve el mouse o se queda 10 segundos: así se ignoran los robots.
  try {
    if (!navigator.webdriver) {
      var sent = false, timer;
      var events = ['pointerdown', 'touchstart', 'scroll', 'keydown', 'mousemove', 'wheel'];
      var send = function () {
        if (sent) return;
        sent = true;
        clearTimeout(timer);
        events.forEach(function (e) { removeEventListener(e, send, true); });
        navigator.sendBeacon('https://site-stats-ten.vercel.app/api/hit', JSON.stringify({
          s: location.hostname, p: location.pathname, r: document.referrer, q: location.search, w: screen.width
        }));
      };
      events.forEach(function (e) { addEventListener(e, send, { capture: true, passive: true }); });
      var arm = function () {
        clearTimeout(timer);
        if (document.visibilityState === 'visible') timer = setTimeout(send, 10000);
      };
      arm();
      document.addEventListener('visibilitychange', arm);
    }
  } catch (e) {}

  var waLink = function (text) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text);
  };

  // Año actual en el pie de página
  document.querySelectorAll('.js-year').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Botón flotante de WhatsApp
  var gold = body.dataset.waStyle === 'gold';
  var fab = document.createElement('a');
  fab.href = waLink(body.dataset.waText || 'Hola, te escribo desde tu página web');
  fab.target = '_blank';
  fab.rel = 'noopener';
  fab.setAttribute('aria-label', 'Escríbeme por WhatsApp');
  fab.className = 'wa-fab' + (gold ? ' wa-fab--gold' : '');
  fab.innerHTML = '<i class="fab fa-whatsapp"></i><span>WhatsApp</span>';
  body.appendChild(fab);

  // Botones "Quiero este paquete"
  var form = document.getElementById('reserva-form');
  var hidden = document.getElementById('paquete-seleccionado');
  var label = document.getElementById('paquete-label');
  var showPackage = function (name) {
    if (!label) return;
    label.innerHTML = name ? 'Paquete elegido: <b>' + name + '</b>' : '';
    label.classList.toggle('hidden', !name);
  };
  document.querySelectorAll('[data-paquete]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (hidden) hidden.value = btn.dataset.paquete;
      showPackage(btn.dataset.paquete);
      var target = document.getElementById('formulario-reserva');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setTimeout(function () { var n = document.getElementById('nombre'); if (n) n.focus({ preventScroll: true }); }, 600);
    });
  });
  if (hidden && hidden.value) showPackage(hidden.value);

  // Formulario de reserva: abre WhatsApp con el mensaje armado
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
      var fecha = val('fecha');
      if (fecha) { var p = fecha.split('-'); fecha = p[2] + '/' + p[1] + '/' + p[0]; }
      var lines = [
        'Hola, soy ' + val('nombre'),
        'Quiero agendar ' + (form.dataset.servicio || 'una sesión'),
        'Teléfono: ' + val('telefono'),
        'Fecha que me interesa: ' + fecha
      ];
      if (hidden && hidden.value) lines.push('Paquete: ' + hidden.value);
      var code = val('codigo-descuento');
      if (code) lines.push('Código de descuento: ' + code);
      var win = window.open(waLink(lines.join('\n')), '_blank');
      if (!win) location.href = waLink(lines.join('\n'));
    });
  }
})();
