// Formulario de contacto SIMULADO: valida en el navegador y muestra una confirmación. No envía ni guarda datos.
(function () {
  'use strict';
  var form = document.getElementById('form-contacto');
  if (!form) return;
  var resumen = document.getElementById('resumen-errores');
  var confirmacion = document.getElementById('confirmacion');
  var params = new URLSearchParams(location.search);

  function actualizarTipo() {
    var tipo = form.querySelector('input[name="tipo"]:checked');
    var esReclamo = tipo && tipo.value === 'reclamo';
    var esEmpresa = esReclamo && form.perfil.value === 'empresa';
    form.querySelectorAll('[data-solo]').forEach(function (el) {
      el.hidden = el.getAttribute('data-solo') === 'empresa' ? !esEmpresa : !esReclamo;
    });
    document.getElementById('titulo-form').textContent = esReclamo ? 'Ingresa tu reclamo' : 'Escríbenos';
  }
  if (params.get('tipo') === 'reclamo') form.querySelector('input[value="reclamo"]').checked = true;
  var fondo = params.get('fondo');
  if (fondo && form.fondo.querySelector('option[value="' + fondo + '"]')) form.fondo.value = fondo;
  form.addEventListener('change', function (e) { if (e.target.name === 'tipo' || e.target.name === 'perfil') actualizarTipo(); });
  var hoy = new Date();
  form['fecha-solicitud'].max = new Date(hoy - hoy.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  actualizarTipo();

  // RUT chileno: revisa el dígito verificador
  function rutValido(v) {
    var r = v.replace(/[.\s-]/g, '').toUpperCase();
    if (!/^\d{7,8}[\dK]$/.test(r)) return false;
    var suma = 0, factor = 2;
    for (var i = r.length - 2; i >= 0; i--) { suma += r[i] * factor; factor = factor === 7 ? 2 : factor + 1; }
    var dv = 11 - suma % 11;
    return r.slice(-1) === (dv === 11 ? '0' : dv === 10 ? 'K' : String(dv));
  }
  var elegido = function (v) { return v !== ''; };

  // En el orden de la página; las que no se ven no se revisan
  var reglas = [
    { id: 'nombre', ok: function (v) { return v.trim().length >= 2; }, msj: 'Escribe tu nombre.' },
    { id: 'rut', ok: rutValido, msj: 'Revisa tu RUT, por ejemplo 11.111.111-1.' },
    { id: 'correo', ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }, msj: 'Escribe un correo válido, por ejemplo nombre@dominio.cl.' },
    { id: 'empresa', ok: function (v) { return v.trim().length >= 2; }, msj: 'Escribe el nombre de la empresa.' },
    { id: 'rut-empresa', ok: rutValido, msj: 'Revisa el RUT de la empresa.' },
    { id: 'motivo', ok: elegido, msj: 'Elige cuál es el problema.' },
    { id: 'institucion', ok: elegido, msj: 'Elige la institución financiera.' },
    { id: 'fecha-solicitud', ok: function (v) { return v !== '' && v <= form['fecha-solicitud'].max; }, msj: 'Indica cuándo pediste el crédito, hasta hoy.' },
    { id: 'respuesta', ok: elegido, msj: 'Elige qué te respondió la institución.' },
    { id: 'mensaje', ok: function (v) { return v.trim().length >= 10; }, msj: 'Cuéntanos qué necesitas (al menos 10 caracteres).' }
  ];

  // Un campo corregido deja de verse en rojo de inmediato
  var limpiar = function (e) {
    var r = reglas.filter(function (x) { return x.id === e.target.id; })[0];
    if (!r || e.target.getAttribute('aria-invalid') !== 'true' || !r.ok(e.target.value)) return;
    e.target.setAttribute('aria-invalid', 'false');
    document.getElementById('error-' + r.id).hidden = true;
    var enlace = resumen.querySelector('a[href="#' + r.id + '"]');
    if (enlace) enlace.parentNode.remove();
    if (!resumen.querySelector('li')) resumen.hidden = true;
  };
  form.addEventListener('input', limpiar);
  form.addEventListener('change', limpiar);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var errores = [];
    reglas.forEach(function (r) {
      var el = document.getElementById(r.id);
      var err = document.getElementById('error-' + r.id);
      var ok = el.closest('.campo').hidden || r.ok(el.value);
      el.setAttribute('aria-invalid', String(!ok));
      err.hidden = ok;
      err.textContent = ok ? '' : r.msj;
      if (!ok) errores.push(r);
    });
    if (errores.length) {
      resumen.hidden = false;
      resumen.querySelector('ul').innerHTML = errores.map(function (r) {
        return '<li><a href="#' + r.id + '">' + r.msj + '</a></li>';
      }).join('');
      resumen.focus();
      return;
    }
    resumen.hidden = true;
    var tipo = form.querySelector('input[name="tipo"]:checked').value;
    confirmacion.querySelector('[data-tipo]').textContent = tipo === 'reclamo' ? 'reclamo' : 'consulta';
    confirmacion.querySelector('[data-correo]').textContent = document.getElementById('correo').value.trim();
    form.reset();
    form.hidden = true;
    confirmacion.hidden = false;
    confirmacion.focus();
  });

  resumen.addEventListener('click', function (e) {
    var a = e.target.closest('a');
    if (!a) return;
    e.preventDefault();
    document.querySelector(a.getAttribute('href')).focus();
  });

  document.getElementById('otra-consulta').addEventListener('click', function () {
    confirmacion.hidden = true;
    form.hidden = false;
    actualizarTipo();
    document.getElementById('nombre').focus();
  });
})();
