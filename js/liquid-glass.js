// Lente do tema Líquido (mesma técnica do Studio e do ide.html):
// cada peça de vidro ganha um filtro SVG do tamanho dela; a borda puxa o fundo para dentro e o centro fica plano.
(function () {
  var ua = navigator.userAgent;
  if (!/Chrome\//.test(ua) || /Firefox|FxiOS/.test(ua)) return;
  if (matchMedia('(prefers-reduced-transparency: reduce)').matches) return;
  var NS = 'http://www.w3.org/2000/svg';
  var BORDA = 28, FORCA = 0.40;
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none';
  var defs = svg.appendChild(document.createElementNS(NS, 'defs'));
  document.body.appendChild(svg);
  var mapas = {}, contador = 0;

  function no(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    for (var k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }
  function suave(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }

  function gerarMapa(w, h, raio) {
    var chave = Math.round(w / 4) + ':' + Math.round(h / 4) + ':' + raio;
    if (mapas[chave]) return mapas[chave];
    var fator = Math.min(1, 512 / Math.max(w, h));
    var pw = Math.max(1, Math.ceil(w * fator)), ph = Math.max(1, Math.ceil(h * fator));
    var canvas = document.createElement('canvas'); canvas.width = pw; canvas.height = ph;
    var ctx = canvas.getContext('2d'), img = ctx.createImageData(pw, ph);
    var r = Math.min(raio, w / 2, h / 2), dx = new Float32Array(pw * ph), dy = new Float32Array(pw * ph), maior = 1e-6;
    for (var y = 0; y < ph; y++) for (var x = 0; x < pw; x++) {
      var px = (x + 0.5) / fator - w / 2, py = (y + 0.5) / fator - h / 2;
      var qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r);
      var dentro = -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r);
      var f = 1 - suave(0, BORDA, dentro), k = FORCA * f * f, i = y * pw + x;
      dx[i] = -px * k; dy[i] = -py * k;
      maior = Math.max(maior, Math.abs(dx[i]), Math.abs(dy[i]));
    }
    for (var j = 0; j < pw * ph; j++) {
      img.data[j * 4] = 128 + dx[j] / maior * 127; img.data[j * 4 + 1] = 128 + dy[j] / maior * 127;
      img.data[j * 4 + 2] = 128; img.data[j * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return (mapas[chave] = { url: canvas.toDataURL('image/png'), escala: maior * 2 });
  }

  function aplicar(el) {
    var w = el.offsetWidth, h = el.offsetHeight;
    if (!w || !h) return;
    var raio = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    var mapa = gerarMapa(w, h, raio);
    var id = el.dataset.lente || (el.dataset.lente = 'lente-' + (++contador));
    var filtro = no('filter', { id: id, filterUnits: 'userSpaceOnUse', x: 0, y: 0, width: w, height: h, 'color-interpolation-filters': 'sRGB' });
    filtro.append(
      no('feImage', { href: mapa.url, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'bruto' }),
      no('feGaussianBlur', { in: 'bruto', stdDeviation: 1.3, edgeMode: 'duplicate', result: 'mapa' }),
      no('feDisplacementMap', { in: 'SourceGraphic', in2: 'mapa', scale: mapa.escala.toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'desviado' }),
      no('feGaussianBlur', { in: 'desviado', stdDeviation: 0.55 })
    );
    var antigo = document.getElementById(id);
    if (antigo) antigo.replaceWith(filtro); else defs.appendChild(filtro);
    el.style.setProperty('--lente', 'url(#' + id + ')');
  }

  var seletor = document.currentScript.dataset.superficies;
  var observador = new ResizeObserver(function (lista) {
    lista.forEach(function (item) { try { aplicar(item.target); } catch (e) {} });
  });
  document.querySelectorAll(seletor).forEach(function (el) { observador.observe(el); });
})();
