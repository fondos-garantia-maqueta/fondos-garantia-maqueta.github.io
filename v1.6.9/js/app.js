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

  // Próximas fechas del inicio: las que ya pasaron no se muestran (la de hoy, sí)
  var agenda = document.getElementById('agenda');
  if (agenda) {
    var h = new Date();
    var hoyIso = h.getFullYear() + '-' + ('0' + (h.getMonth() + 1)).slice(-2) + '-' + ('0' + h.getDate()).slice(-2);
    agenda.querySelectorAll('[data-fecha]').forEach(function (li) {
      if (li.getAttribute('data-fecha') < hoyIso) li.remove();
    });
    agenda.querySelector('.vacio').hidden = !!agenda.querySelector('[data-fecha]');
  }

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

  // El inicio muestra solo las 3 más próximas del fondo elegido; el resto está en el calendario
  if (agenda) {
    var recortar = function () {
      agenda.querySelectorAll('[data-fecha]:not([hidden])').forEach(function (li, i) { if (i > 2) li.hidden = true; });
    };
    agenda.addEventListener('filtrar', recortar);
    recortar();
  }

  // Para buscar sin importar mayúsculas ni tildes
  var normalizar = function (s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };

  // Documentos: fondo + tipo + año + texto
  var docs = document.getElementById('lista-documentos');
  if (docs) {
    var campoTexto = document.getElementById('buscar-documento');
    var campoTipo = document.getElementById('tipo-documento');
    var campoAnio = document.getElementById('anio-documento');
    var limpiar = document.getElementById('limpiar-documentos');
    var botonDe = function (f) { return document.querySelector('.filtros[data-objetivo="lista-documentos"] [data-fondo="' + f + '"]'); };
    var filtrarDocs = function () {
      var fondo = docs.getAttribute('data-fondo');
      var palabras = normalizar(campoTexto.value).split(/\s+/).filter(Boolean);
      var anio = campoAnio.value;
      var total = 0;
      docs.querySelectorAll('.grupo-documentos').forEach(function (grupo) {
        var enGrupo = 0;
        var tipoOk = !campoTipo.value || grupo.getAttribute('data-tipo') === campoTipo.value;
        var titulo = grupo.querySelector('h2').textContent;
        grupo.querySelectorAll('[data-fondos]').forEach(function (el) {
          var serie = el.classList.contains('serie');
          var texto = normalizar(titulo + ' ' + (serie ? el.querySelector('.serie-titulo') : el).textContent);
          var anios = (el.getAttribute('data-anios') || el.getAttribute('data-anio')).split(' ');
          var ok = tipoOk && (fondo === 'todos' || el.getAttribute('data-fondos').split(' ').indexOf(fondo) !== -1) &&
            (!anio || anios.indexOf(anio) !== -1) &&
            palabras.every(function (p) { return texto.indexOf(p) !== -1; });
          el.hidden = !ok;
          if (!serie) { if (ok) enGrupo++; return; }
          el.querySelectorAll('[data-anio]').forEach(function (a) {
            a.hidden = !!anio && a.getAttribute('data-anio') !== anio;
            if (ok && !a.hidden) enGrupo += a.querySelectorAll('[data-doc]').length;
          });
          el.querySelector('.serie-titulo .boton').hidden = !!anio && anios[0] !== anio; // el último es de otro año
          el.querySelector('summary').textContent = anio ? 'Ver los reportes de ' + anio : 'Ver todos los reportes por fecha';
        });
        grupo.hidden = !enGrupo;
        total += enGrupo;
      });
      document.getElementById('contador-documentos').textContent = total === 1 ? '1 documento' : total + ' documentos';
      var aviso = document.getElementById('sin-documentos');
      aviso.hidden = total > 0;
      aviso.textContent = fondo === 'fonavi'
        ? 'FONAVI aún no tiene documentos publicados.'
        : 'No hay documentos con esos filtros. Prueba otra palabra o quita los filtros.';
      limpiar.hidden = fondo === 'todos' && !palabras.length && !anio && !campoTipo.value;
    };
    campoTexto.addEventListener('input', filtrarDocs);
    campoTipo.addEventListener('change', filtrarDocs);
    campoAnio.addEventListener('change', filtrarDocs);
    docs.addEventListener('filtrar', filtrarDocs);
    limpiar.addEventListener('click', function () {
      campoTexto.value = campoTipo.value = campoAnio.value = '';
      botonDe('todos').click();
      campoTexto.focus();
    });
    // Filtros desde la dirección: ?fondo=fogaes&tipo=reportes
    var pedido = new URLSearchParams(location.search);
    if (/^(reportes|estados|normativa)$/.test(pedido.get('tipo'))) campoTipo.value = pedido.get('tipo');
    if (/^(fogape|fogaes|fonavi)$/.test(pedido.get('fondo'))) botonDe(pedido.get('fondo')).click();
    filtrarDocs();
  }

  // Instituciones: fondo + programa + estado + nombre
  var listaInst = document.getElementById('lista-instituciones');
  if (listaInst) {
    var nombreInst = document.getElementById('buscar-institucion');
    var selPrograma = document.getElementById('programa-institucion');
    var selEstado = document.getElementById('estado-institucion');
    var limpiarInst = document.getElementById('limpiar-instituciones');
    var masProgramas = document.getElementById('mas-programas');
    var programas = Array.prototype.slice.call(listaInst.querySelectorAll('.programa'));
    var fondoDe = function (p) { return p.closest('[data-fondo-grupo]').getAttribute('data-fondo-grupo'); };
    var botonInst = function (f) { return document.querySelector('.filtros[data-objetivo="lista-instituciones"] [data-fondo="' + f + '"]'); };
    var delFondo = function (p) { var f = listaInst.getAttribute('data-fondo'); return f === 'todos' || f === fondoDe(p); };
    var llenarProgramas = function () { // solo los programas del fondo elegido
      var antes = selPrograma.value;
      while (selPrograma.options.length > 1) selPrograma.remove(1);
      programas.filter(delFondo).forEach(function (p) {
        selPrograma.add(new Option(p.getAttribute('data-nombre') + (p.getAttribute('data-estado') === 'terminado' ? ' (terminado)' : ''), p.getAttribute('data-programa')));
      });
      selPrograma.value = antes;
      if (selPrograma.selectedIndex < 0) selPrograma.value = '';
    };
    var filtrarInst = function () {
      var palabras = normalizar(nombreInst.value).split(/\s+/).filter(Boolean);
      var distintas = {}, conResultados = 0, enOtroEstado = 0;
      programas.forEach(function (p) {
        var n = 0;
        p.querySelectorAll('[data-institucion]').forEach(function (el) {
          var texto = normalizar(el.querySelector('strong').textContent + ' ' + (el.getAttribute('data-alias') || ''));
          el.hidden = !palabras.every(function (w) { return texto.indexOf(w) !== -1; });
          if (!el.hidden) n++;
        });
        p.querySelectorAll('.grupo-instituciones').forEach(function (g) { g.hidden = !g.querySelector('[data-institucion]:not([hidden])'); });
        var pedido = n > 0 && delFondo(p) && (!selPrograma.value || selPrograma.value === p.getAttribute('data-programa'));
        var ok = pedido && (!selEstado.value || selEstado.value === p.getAttribute('data-estado'));
        p.hidden = !ok;
        if (pedido && !ok) enOtroEstado++;
        if (!ok) return;
        conResultados++;
        p.querySelectorAll('[data-institucion]:not([hidden])').forEach(function (el) { distintas[el.getAttribute('data-institucion')] = 1; });
      });
      listaInst.querySelectorAll('[data-fondo-grupo]').forEach(function (g) { g.hidden = !g.querySelector('.programa:not([hidden])'); });
      var total = Object.keys(distintas).length;
      document.getElementById('contador-instituciones').textContent = !total ? '' : total + (total === 1 ? ' institución en ' : ' instituciones en ') + conResultados + (conResultados === 1 ? ' programa' : ' programas');
      var aviso = document.getElementById('sin-instituciones');
      aviso.hidden = total > 0;
      aviso.textContent = listaInst.getAttribute('data-fondo') === 'fonavi'
        ? 'FONAVI aún no tiene instituciones participantes. Se informarán cuando se realice la primera compra de cartera.'
        : enOtroEstado ? 'No participa en programas ' + selEstado.value + 's, pero sí en otros.' : 'No encontramos esa institución. Prueba otro nombre o quita los filtros.';
      masProgramas.hidden = !enOtroEstado;
      var otros = selEstado.value === 'vigente' ? 'terminado' : 'vigente';
      masProgramas.firstElementChild.textContent = 'Ver programas ' + otros + 's (' + enOtroEstado + ')';
      limpiarInst.hidden = listaInst.getAttribute('data-fondo') === 'todos' && !palabras.length && !selPrograma.value && selEstado.value === 'vigente';
    };
    nombreInst.addEventListener('input', filtrarInst);
    selPrograma.addEventListener('change', function () { // elegir un programa lo muestra aunque haya terminado
      if (selPrograma.value) selEstado.value = '';
      filtrarInst();
    });
    selEstado.addEventListener('change', function () {
      var elegido = programas.filter(function (p) { return p.getAttribute('data-programa') === selPrograma.value; })[0];
      if (elegido && selEstado.value && elegido.getAttribute('data-estado') !== selEstado.value) selPrograma.value = '';
      filtrarInst();
    });
    listaInst.addEventListener('filtrar', function () { llenarProgramas(); filtrarInst(); });
    masProgramas.firstElementChild.addEventListener('click', function () { selEstado.value = ''; filtrarInst(); selEstado.focus(); });
    limpiarInst.addEventListener('click', function () {
      nombreInst.value = selPrograma.value = '';
      selEstado.value = 'vigente';
      botonInst('todos').click();
      nombreInst.focus();
    });
    // Filtros desde la dirección: ?fondo=fogaes&estado=todos
    var pedidoInst = new URLSearchParams(location.search);
    if (pedidoInst.get('estado') === 'todos') selEstado.value = '';
    if (pedidoInst.get('buscar')) nombreInst.value = pedidoInst.get('buscar');
    if (/^(fogape|fogaes|fonavi)$/.test(pedidoInst.get('fondo'))) botonInst(pedidoInst.get('fondo')).click();
    else { llenarProgramas(); filtrarInst(); }
  }

  // Preguntas frecuentes: pestañas + fondo + texto
  var faq = document.getElementById('lista-faq');
  if (faq) {
    var tabs = document.querySelectorAll('.pestanas [role="tab"]');
    var buscador = document.getElementById('buscar-faq');
    var contador = document.getElementById('contador-faq');
    // Basta con que estén todas las palabras, en cualquier orden
    var calzaTodas = function (t, palabras) { return palabras.every(function (p) { return t.indexOf(p) !== -1; }); };
    var aplicar = function () {
      var grupo = document.querySelector('.pestanas [aria-selected="true"]').getAttribute('data-grupo');
      var fondo = faq.getAttribute('data-fondo') || 'todos';
      var texto = normalizar(buscador.value.trim());
      var palabras = texto.split(/\s+/).filter(function (p) { return p.length > 2; });
      if (!palabras.length) palabras = [texto];
      var n = 0, enOtra = 0;
      faq.querySelectorAll('details').forEach(function (d) {
        var coincide = (fondo === 'todos' || d.getAttribute('data-fondo') === fondo || d.getAttribute('data-fondo') === 'todos') &&
          (!texto || calzaTodas(normalizar(d.textContent + ' ' + (d.getAttribute('data-palabras') || '')), palabras));
        var ok = coincide && d.getAttribute('data-grupo') === grupo;
        d.hidden = !ok;
        if (ok) n++; else if (coincide) enOtra++;
      });
      var aviso = document.getElementById('sin-resultados');
      var otra = document.querySelector('.pestanas [aria-selected="false"]').textContent;
      contador.textContent = (n === 1 ? '1 pregunta' : n + ' preguntas') + (texto && n && enOtra ? ' aquí y ' + enOtra + ' más en «' + otra + '»' : '');
      aviso.hidden = n > 0;
      aviso.textContent = enOtra
        ? 'No hay resultados en esta pestaña, pero sí en «' + otra + '» (' + enOtra + ').'
        : 'No encontramos preguntas con esa palabra. ' + (fondo === 'todos' ? '' : 'Prueba otra, elige «Todos» o ');
      if (!n && !enOtra && texto) {
        var enlace = document.createElement('a');
        enlace.href = 'buscar.html?q=' + encodeURIComponent(buscador.value.trim());
        enlace.textContent = fondo === 'todos' ? 'Buscar en todo el sitio' : 'busca en todo el sitio';
        aviso.appendChild(enlace);
      }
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
    // Abrir una pregunta por su dirección (#p-...), aunque esté en la otra pestaña o filtrada
    var abrirPregunta = function () {
      if (location.hash === '#origen') {
        var origen = document.getElementById('origen');
        origen.open = true;
        origen.scrollIntoView({ behavior: 'instant' });
        return;
      }
      var d = location.hash.indexOf('#p-') === 0 && document.getElementById(location.hash.slice(1));
      if (!d) return;
      buscador.value = '';
      document.querySelector('.filtros[data-objetivo="lista-faq"] [data-fondo="todos"]').click();
      document.getElementById('tab-' + d.getAttribute('data-grupo')).click();
      d.open = true;
      d.scrollIntoView({ behavior: 'instant' }); // sin animación: al cargar la página, puede cortarse a medio camino
      d.querySelector('summary').focus({ preventScroll: true });
    };
    window.addEventListener('hashchange', abrirPregunta);
    // Filtrar por fondo si viene en la dirección (?fondo=fogape)
    var fondoUrl = new URLSearchParams(location.search).get('fondo');
    var botonFondo = fondoUrl && document.querySelector('.filtros[data-objetivo="lista-faq"] [data-fondo="' + fondoUrl + '"]');
    if (botonFondo) botonFondo.click();
    aplicar();
    abrirPregunta();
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
