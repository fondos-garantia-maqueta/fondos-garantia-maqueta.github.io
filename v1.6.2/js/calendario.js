// Calendario mensual. Fuente única de datos: la lista #lista-eventos (también es la versión accesible).
(function () {
  'use strict';
  var lista = document.getElementById('lista-eventos');
  var cuerpo = document.getElementById('cal-cuerpo');
  if (!lista || !cuerpo) return;

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var eventos = Array.prototype.map.call(lista.querySelectorAll('li[data-fecha]'), function (li) {
    var p = li.getAttribute('data-fecha').split('-').map(Number);
    return { li: li, anio: p[0], mes: p[1] - 1, dia: p[2], fondos: li.getAttribute('data-fondos').split(' '),
             titulo: li.getAttribute('data-titulo'), corto: li.getAttribute('data-corto') || li.getAttribute('data-titulo') };
  });
  var claves = eventos.map(function (e) { return e.anio * 12 + e.mes; });
  var minimo = Math.min.apply(null, claves), maximo = Math.max.apply(null, claves);
  var hoy = new Date();
  var actual = Math.min(Math.max(hoy.getFullYear() * 12 + hoy.getMonth(), minimo), maximo);

  var titulo = document.getElementById('cal-titulo');
  var antes = document.getElementById('cal-anterior');
  var despues = document.getElementById('cal-siguiente');

  function pintar() {
    var anio = Math.floor(actual / 12), mes = actual % 12;
    titulo.textContent = MESES[mes] + ' ' + anio;
    antes.disabled = actual <= minimo;
    despues.disabled = actual >= maximo;
    var filtro = lista.getAttribute('data-fondo') || 'todos';
    var primero = new Date(anio, mes, 1);
    var desfase = (primero.getDay() + 6) % 7; // semana parte el lunes
    var inicio = new Date(anio, mes, 1 - desfase);
    var diasMes = new Date(anio, mes + 1, 0).getDate();
    var semanas = Math.ceil((desfase + diasMes) / 7);
    var html = '';
    for (var semana = 0; semana < semanas; semana++) {
      var fila = '';
      for (var d = 0; d < 7; d++) {
        var f = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + semana * 7 + d);
        var fuera = f.getMonth() !== mes;
        var esHoy = f.toDateString() === hoy.toDateString();
        var delDia = eventos.filter(function (e) {
          return e.anio === f.getFullYear() && e.mes === f.getMonth() && e.dia === f.getDate() &&
            (filtro === 'todos' || e.fondos.indexOf(filtro) !== -1);
        });
        var pastillas = delDia.map(function (e) {
          return '<span class="evento-pastilla ' + e.fondos.join(' ') + '"><b>' + e.fondos.join(' · ').toUpperCase() + '</b>' + e.corto + '</span>';
        }).join('');
        fila += '<td class="' + (fuera ? 'fuera' : '') + (esHoy ? ' hoy' : '') + '"' + (esHoy ? ' aria-current="date"' : '') + '>' +
          '<span class="num">' + f.getDate() + '</span>' + pastillas + '</td>';
      }
      html += '<tr>' + fila + '</tr>';
    }
    cuerpo.innerHTML = html;
  }

  antes.addEventListener('click', function () { if (actual > minimo) { actual--; pintar(); } });
  despues.addEventListener('click', function () { if (actual < maximo) { actual++; pintar(); } });
  lista.addEventListener('filtrar', pintar);
  pintar();

  // "Agregar a mi agenda": crea un archivo .ics en el navegador (no se envía nada)
  lista.addEventListener('click', function (ev) {
    var b = ev.target.closest('.agregar-agenda');
    if (!b) return;
    var li = b.closest('li');
    var fecha = li.getAttribute('data-fecha').replace(/-/g, '');
    var sig = new Date(li.getAttribute('data-fecha') + 'T12:00:00');
    sig.setDate(sig.getDate() + 1);
    var fin = sig.toISOString().slice(0, 10).replace(/-/g, '');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maqueta Fondos de Garantia//ES', 'BEGIN:VEVENT',
      'UID:' + fecha + '-' + Math.random().toString(36).slice(2) + '@maqueta', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
      'DTSTART;VALUE=DATE:' + fecha, 'DTEND;VALUE=DATE:' + fin,
      'SUMMARY:' + li.getAttribute('data-titulo') + (li.querySelector('.ejemplo') ? ' (ejemplo)' : ''), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'evento-' + fecha + '.ics';
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
