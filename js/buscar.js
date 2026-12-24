// Buscador del sitio: compara lo escrito con js/indice.js, dentro del navegador. No envía nada.
(function () {
  'use strict';
  var campo = document.getElementById('q');
  var lista = document.getElementById('hallazgos');
  var contador = document.getElementById('contador-buscar');
  var sugerencias = document.getElementById('sugerencias');
  var MAXIMO = 30;
  var VACIAS = ' a al como con cual cuales cuando de del donde el en es hacer la las lo los me mi necesito para por puedo que quien quiero se si su tengo un una y ';

  // Sin tildes ni mayúsculas, y sin plural: "créditos" y "credito" son lo mismo
  var raices = function (s) {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d)[.](?=\d)/g, '$1').split(/[^a-z0-9]+/).filter(Boolean)
      .map(function (p) { return p.length > 4 ? p.replace(/(on|or|al|ad|el)es$/, '$1').replace(/s$/, '') : p; });
  };
  var datos = window.INDICE.map(function (x) {
    return { x: x, t: raices(x.t), d: raices(x.d), k: raices(x.k + ' ' + x.f + ' ' + x.c), x2: raices(x.x || '') };
  });
  var calza = function (palabras, p) { // 2: igual, 1: empieza así, 0: no está
    if (palabras.indexOf(p) !== -1) return 2;
    return p.length > 2 && palabras.some(function (w) { return w.indexOf(p) === 0; }) ? 1 : 0;
  };
  var PESO = { 'Página': 5, 'Institución': 2, 'Pregunta': 2, 'Documento': 1, 'Noticia': 0 };

  function buscar(texto) {
    var todas = raices(texto);
    var utiles = todas.filter(function (p) { return VACIAS.indexOf(' ' + p + ' ') === -1; });
    var palabras = utiles.length ? utiles : todas;
    var exigir = function (minimo) { return datos.map(function (e) {
      var puntos = 0;
      var van = 0;
      var enTitulo = 0;
      for (var i = 0; i < palabras.length; i++) {
        var n = calza(e.t, palabras[i]) * 10 + calza(e.k, palabras[i]) * 3 + calza(e.d, palabras[i]) * 2 +
          (e.x2.indexOf(palabras[i]) !== -1 ? 1 : 0); // texto de la página: solo la palabra completa
        if (n) van++;
        if (calza(e.t, palabras[i])) enTitulo++;
        puntos += n;
      }
      if (van < minimo) return null;
      return { x: e.x, n: puntos + PESO[e.x.c] + 15 * enTitulo / e.t.length };
    }).filter(Boolean).sort(function (a, b) { return b.n - a.n; }); };
    // Primero, lo que tiene todas las palabras; si no hay, lo que tenga más de ellas
    for (var m = palabras.length; m > 0; m--) { var r = exigir(m); if (r.length) return r; }
    return [];
  }

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  }
  function pintar() {
    var texto = campo.value.trim();
    var r = texto ? buscar(texto) : [];
    lista.textContent = '';
    r.slice(0, MAXIMO).forEach(function (h) {
      var li = crear('li');
      var meta = crear('div', 'meta');
      meta.appendChild(crear('span', '', h.x.c));
      h.x.f.split(' ').filter(Boolean).forEach(function (f) { meta.appendChild(crear('span', 'chip ' + f, f.toUpperCase())); });
      var a = crear('a', '', h.x.t);
      a.href = h.x.u;
      if (/^https?:/.test(h.x.u)) {
        a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.appendChild(crear('span', 'visualmente-oculto', ' (se abre en otra pestaña)'));
        var flecha = crear('span', 'flecha', '↗'); flecha.setAttribute('aria-hidden', 'true'); a.appendChild(flecha);
      }
      li.appendChild(meta); li.appendChild(a); li.appendChild(crear('p', '', h.x.d));
      lista.appendChild(li);
    });
    contador.textContent = !texto ? 'Escribe qué necesitas'
      : !r.length ? 'No encontramos nada para «' + texto + '»'
      : r.length > MAXIMO ? 'Los ' + MAXIMO + ' resultados más cercanos'
      : r.length === 1 ? '1 resultado' : r.length + ' resultados';
    sugerencias.hidden = r.length > 0;
  }

  campo.value = new URLSearchParams(location.search).get('q') || '';
  campo.addEventListener('input', pintar);
  document.getElementById('form-buscar').addEventListener('submit', function (e) {
    e.preventDefault();
    history.replaceState(null, '', 'buscar.html' + (campo.value.trim() ? '?q=' + encodeURIComponent(campo.value.trim()) : ''));
    pintar();
    campo.blur(); // cierra el teclado del celular
  });
  pintar();
})();
