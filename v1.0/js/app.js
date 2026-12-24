// Maqueta Fondos de Garantía — comportamiento mínimo. Nada envía datos a ningún servidor.
(function () {
  'use strict';

  // Menú móvil
  var botonMenu = document.querySelector('.boton-menu');
  var nav = document.querySelector('.nav-principal');
  var abrirMenu = function (abierto) { // el CSS decide desde qué ancho se usa data-abierto
    if (!botonMenu || !nav) return;
    botonMenu.setAttribute('aria-expanded', String(abierto));
    nav.setAttribute('data-abierto', String(abierto));
  };
  if (botonMenu && nav) {
    botonMenu.addEventListener('click', function () {
      abrirMenu(botonMenu.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) abrirMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || botonMenu.getAttribute('aria-expanded') !== 'true') return;
      abrirMenu(false);
      botonMenu.focus();
    });
    abrirMenu(false);
  }

  // Mensaje para enlaces que en la maqueta no llevan a ninguna parte
  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  toast.hidden = true;
  document.body.appendChild(toast);
  var temporizador;
  var avisar = function (texto) {
    toast.textContent = texto;
    toast.hidden = false;
    clearTimeout(temporizador);
    temporizador = setTimeout(function () { toast.hidden = true; }, 3500);
  };
  document.addEventListener('click', function (e) {
    var enlace = e.target.closest('[data-demo]');
    if (!enlace) return;
    e.preventDefault();
    avisar(enlace.getAttribute('data-demo'));
  });

  // Formularios de búsqueda: nunca se envían
  document.querySelectorAll('form[data-simulado]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.hasAttribute('data-filtra-faq')) return;
      avisar('Maqueta: el buscador aún no funciona. Prueba el buscador de Preguntas frecuentes.');
    });
  });

  // Resultados: año vigente / acumulado
  var segmentos = document.querySelectorAll('.segmentos button');
  segmentos.forEach(function (b) {
    b.addEventListener('click', function () {
      segmentos.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      var periodo = b.getAttribute('data-periodo');
      document.querySelectorAll('[data-texto-periodo]').forEach(function (el) {
        el.classList.toggle('inactivo', el.getAttribute('data-texto-periodo') !== periodo);
      });
    });
  });

  // Filtro por fondo (agenda y preguntas)
  document.querySelectorAll('.filtros').forEach(function (grupo) {
    var objetivo = document.getElementById(grupo.getAttribute('data-objetivo'));
    var botones = grupo.querySelectorAll('button');
    botones.forEach(function (b) {
      b.addEventListener('click', function () {
        botones.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
        objetivo.setAttribute('data-fondo', b.getAttribute('data-fondo'));
        objetivo.dispatchEvent(new Event('filtrar'));
      });
    });
  });

  // Listas filtrables por fondo (agenda del inicio, noticias)
  document.querySelectorAll('[data-filtrable]').forEach(function (lista) {
    lista.addEventListener('filtrar', function () {
      var fondo = lista.getAttribute('data-fondo');
      var visibles = 0;
      lista.querySelectorAll('[data-fondos]').forEach(function (el) {
        var ok = fondo === 'todos' || el.getAttribute('data-fondos').split(' ').indexOf(fondo) !== -1;
        el.hidden = !ok;
        if (ok) visibles++;
      });
      var vacio = lista.querySelector('.vacio');
      if (vacio) vacio.hidden = visibles > 0;
    });
  });

  // Preguntas frecuentes: pestañas + fondo + texto
  var faq = document.getElementById('lista-faq');
  if (faq) {
    var tabs = document.querySelectorAll('.pestanas [role="tab"]');
    var buscador = document.getElementById('buscar-faq');
    var contador = document.getElementById('contador-faq');
    var normalizar = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    var aplicar = function () {
      var grupo = document.querySelector('.pestanas [aria-selected="true"]').getAttribute('data-grupo');
      var fondo = faq.getAttribute('data-fondo') || 'todos';
      var texto = normalizar(buscador.value.trim());
      var n = 0, enOtra = 0;
      faq.querySelectorAll('details').forEach(function (d) {
        var coincide = (fondo === 'todos' || d.getAttribute('data-fondo') === fondo || d.getAttribute('data-fondo') === 'todos') &&
          (!texto || normalizar(d.textContent).indexOf(texto) !== -1);
        var ok = coincide && d.getAttribute('data-grupo') === grupo;
        d.hidden = !ok;
        if (ok) n++; else if (coincide) enOtra++;
      });
      contador.textContent = n === 1 ? '1 pregunta' : n + ' preguntas';
      var aviso = document.getElementById('sin-resultados');
      var otra = document.querySelector('.pestanas [aria-selected="false"]').textContent;
      aviso.hidden = n > 0;
      aviso.textContent = enOtra
        ? 'No hay resultados en esta pestaña, pero sí en «' + otra + '» (' + enOtra + ').'
        : 'No encontramos preguntas con ese criterio. Prueba otra palabra o elige «Todos».';
    };
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (o) { o.setAttribute('aria-selected', String(o === t)); o.tabIndex = o === t ? 0 : -1; });
        faq.setAttribute('aria-labelledby', t.id);
        aplicar();
      });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var lista = Array.prototype.slice.call(tabs);
        var i = lista.indexOf(t) + (e.key === 'ArrowRight' ? 1 : -1);
        var sig = lista[(i + lista.length) % lista.length];
        sig.focus(); sig.click();
      });
    });
    buscador.addEventListener('input', aplicar);
    faq.addEventListener('filtrar', aplicar);
    // Abrir la pestaña de instituciones si viene en la dirección (#instituciones)
    if (location.hash === '#instituciones') document.getElementById('tab-instituciones').click();
    // Filtrar por fondo si viene en la dirección (?fondo=fogape)
    var fondoUrl = new URLSearchParams(location.search).get('fondo');
    var botonFondo = fondoUrl && document.querySelector('.filtros[data-objetivo="lista-faq"] [data-fondo="' + fondoUrl + '"]');
    if (botonFondo) botonFondo.click();
    aplicar();
  }

  // Páginas de fondo: marcar en la subnavegación la sección visible
  var enlacesSub = document.querySelectorAll('.subnav a');
  if (enlacesSub.length && 'IntersectionObserver' in window) {
    var marcar = function (id) {
      enlacesSub.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) marcar(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    enlacesSub.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) obs.observe(s);
    });
  }
})();
