// Formulario de contacto SIMULADO: valida en el navegador y muestra una confirmación. No envía ni guarda datos.
(function () {
  'use strict';
  var form = document.getElementById('form-contacto');
  if (!form) return;
  var resumen = document.getElementById('resumen-errores');
  var confirmacion = document.getElementById('confirmacion');
  var campoInstitucion = document.getElementById('campo-institucion');
  var params = new URLSearchParams(location.search);

  function actualizarTipo() {
    var tipo = form.querySelector('input[name="tipo"]:checked');
    var esReclamo = tipo && tipo.value === 'reclamo';
    campoInstitucion.hidden = !esReclamo;
    document.getElementById('titulo-form').textContent = esReclamo ? 'Ingresa tu reclamo' : 'Escríbenos';
  }
  if (params.get('tipo') === 'reclamo') form.querySelector('input[value="reclamo"]').checked = true;
  var fondo = params.get('fondo');
  if (fondo && form.fondo.querySelector('option[value="' + fondo + '"]')) form.fondo.value = fondo;
  form.addEventListener('change', function (e) { if (e.target.name === 'tipo') actualizarTipo(); });
  actualizarTipo();

  var reglas = [
    { id: 'nombre', ok: function (v) { return v.trim().length >= 2; }, msj: 'Escribe tu nombre.' },
    { id: 'correo', ok: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()); }, msj: 'Escribe un correo válido, por ejemplo nombre@dominio.cl.' },
    { id: 'mensaje', ok: function (v) { return v.trim().length >= 10; }, msj: 'Cuéntanos tu consulta (al menos 10 caracteres).' }
  ];

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var errores = [];
    reglas.forEach(function (r) {
      var el = document.getElementById(r.id);
      var err = document.getElementById('error-' + r.id);
      var ok = r.ok(el.value);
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
