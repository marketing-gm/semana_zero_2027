/* =========================================================
   SEMANA ZERO | abertura de tela cheia
   Os brasões vêm do lado de quem assiste, enormes, e batem na tela: PF e PP
   juntas, menores, depois PCPE e PRF racham o vidro aos poucos. Com a PMPE ele desaba, os brasões caem inteiros e
   atrás aparece o leão com o nome Semana Zero. Depois a página abre.

   desenhar(t) depende só do tempo: o mesmo t dá sempre o mesmo quadro.
   Tempos em segundos, todos aqui em cima.
   ========================================================= */
window.Abertura = function (tela, img) {
  'use strict';
  /* PF e PP batem no mesmo instante: contam como um clarão só */
  var BATE = { pf: .55, pp: .55, pc: 1.17, prf: 1.79, pm: 2.65 }, VOO = { pf: .42, pp: .42, pc: .42, prf: .42, pm: .56 };
  var QUEBRA = 2.76, LOGO = 3.38, ABRE = 4.75, FIM = 5.45;
  var ORDEM = ['pf', 'pp', 'pc', 'prf', 'pm'], ANTES = ORDEM.slice(0, 4), APOIO = { pf: .62, pp: .62 }, TREME = { pf: 7, pp: 7, pc: 13, prf: 17, pm: 30 };
  var c = tela.getContext('2d'), W, H, D, R, dpr, pos, rachas, sombra = {}, marca, faiscas, cacos;

  /* sorteio com semente: as rachaduras são sempre as mesmas */
  var s = 7;
  function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
  function entre(a, b) { return a + (b - a) * rnd(); }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function faixa(t, a, b) { return lim((t - a) / (b - a)); }
  function sai(x) { return 1 - Math.pow(1 - x, 3); }

  function medir() {
    s = 7; W = tela.clientWidth; H = tela.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (W * H)));
    tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr);
    R = Math.hypot(W, H) / 2;
    var pe = W < H, h = pe ? Math.min(W * .6, H * .32) : Math.min(W * .3, H * .52);
    pos = pe
      ? { pc: [.3, .23, -.12], prf: [.69, .43, .1], pf: [.27, .64, -.07], pp: [.7, .77, .06] }
      : { pc: [.19, .47, -.12], prf: [.81, .45, .1], pf: [.4, .33, -.05], pp: [.6, .35, .06] };
    pos.pm = [.5, .5, 0];
    ORDEM.forEach(function (k) { var p = pos[k]; pos[k] = { x: p[0] * W, y: p[1] * H, giro: p[2], h: h * (APOIO[k] || 1) }; });
    pos.pm.h = pe ? Math.min(W * 1.02, H * .6) : Math.min(H * .8, W * .5);
    D = Math.max(W, H);
    rachas = {}; faiscas = {};
    ORDEM.forEach(function (k) { rachas[k] = racha(pos[k], k === 'pm'); faiscas[k] = faisca(k === 'pm' ? 90 : 26); });
    ORDEM.forEach(function (k) { if (!sombra[k]) sombra[k] = silhueta(img[k]); });
    marca = assinatura();
    estilhacar();
  }

  /* ---------- rachadura: raios tortos, galhos e anéis que ligam os raios ---------- */
  function racha(o, grande) {
    var n = grande ? 17 : 12, raios = [], aneis = [], alcance = grande ? R * 1.25 : R * .92, i, k;
    for (i = 0; i < n; i++) {
      var a = (i + entre(-.32, .32)) / n * Math.PI * 2, L = alcance * entre(.55, 1), r = 0, pts = [[0, 0, 0]], x = 0, y = 0;
      while (r < L) {
        var passo = L * entre(.05, .12), g = a + entre(-.42, .42);
        x += Math.cos(g) * passo; y += Math.sin(g) * passo; r += passo;
        pts.push([x, y, r / alcance]);
      }
      raios.push(pts);
      if (rnd() < .75) {
        var ini = pts[Math.floor(entre(2, pts.length - 3))] || pts[1], gx = ini[0], gy = ini[1], gr = ini[2], b = a + (rnd() < .5 ? -1 : 1) * entre(.4, .9), galho = [ini];
        for (k = 0; k < 4; k++) { var q = L * entre(.03, .08); gx += Math.cos(b + entre(-.3, .3)) * q; gy += Math.sin(b + entre(-.3, .3)) * q; gr += q / alcance; galho.push([gx, gy, gr]); }
        raios.push(galho);
      }
    }
    var pr = raios.filter(function (p) { return !p[0][2]; });
    [2, 4, 6].forEach(function (nivel, f) {
      for (i = 0; i < pr.length; i++) {
        var A = pr[i][nivel - (i % 2 && nivel > 2 ? 1 : 0)], B = pr[(i + 1) % pr.length][nivel];
        if (A && B && rnd() < [.95, .7, .45][f]) aneis.push({ a: A, b: B, r: Math.max(A[2], B[2]), luz: f < 2 ? entre(.02, .13) : 0 });
      }
    });
    return { o: o, raios: raios, aneis: aneis };
  }
  /* a rachadura cresce na própria batida e de novo a cada batida seguinte */
  function alcanceDe(k, t) {
    if (k === 'pm') return faixa(t, BATE.pm, BATE.pm + .09) * 1.1;
    var v = 0, n = 0;
    ORDEM.forEach(function (j) {
      if (BATE[j] < BATE[k]) return;
      v += (n === 0 ? .48 : j === 'pm' ? .5 : .16) * sai(faixa(t, BATE[j], BATE[j] + .16)); n++;
    });
    return Math.min(1.1, v);
  }
  function desenhaRacha(g, k, t) {
    var q = alcanceDe(k, t); if (!q) return;
    var rc = rachas[k];
    g.save(); g.translate(rc.o.x, rc.o.y);
    rc.aneis.forEach(function (a) {
      if (a.r > q || !a.luz) return;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(a.a[0], a.a[1]); g.lineTo(a.b[0], a.b[1]); g.closePath();
      g.fillStyle = 'rgba(255,250,235,' + a.luz + ')'; g.fill();
    });
    g.beginPath();
    rc.raios.forEach(function (p) {
      if (p[0][2] > q) return;
      g.moveTo(p[0][0], p[0][1]);
      for (var i = 1; i < p.length; i++) {
        var A = p[i - 1], B = p[i];
        if (B[2] <= q) { g.lineTo(B[0], B[1]); continue; }
        var f = (q - A[2]) / (B[2] - A[2]); g.lineTo(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f); break;
      }
    });
    rc.aneis.forEach(function (a) { if (a.r <= q) { g.moveTo(a.a[0], a.a[1]); g.lineTo(a.b[0], a.b[1]); } });
    g.lineJoin = 'round';
    g.translate(1.4, 1.8); g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 2.6; g.stroke();
    g.translate(-1.4, -1.8); g.strokeStyle = 'rgba(255,248,228,.86)'; g.lineWidth = 1.25; g.stroke();
    g.restore();
  }

  /* sombra borrada do brasão: é ela que mostra a distância até o vidro */
  function silhueta(im) {
    var k = document.createElement('canvas'), g = k.getContext('2d'), h = 160, w = h * im.width / im.height, b = 40;
    k.width = w + b * 2; k.height = h + b * 2;
    g.shadowColor = '#000'; g.shadowBlur = 26; g.shadowOffsetX = 2000; g.drawImage(im, b - 2000, b, w, h);
    return { k: k, fx: k.width / w, fy: k.height / h };
  }
  /* ---------- brasão: vem de perto de quem assiste e bate na tela ---------- */
  function desenhaBrasao(g, k, t) {
    var im = img[k], o = pos[k], p = (t - (BATE[k] - VOO[k])) / VOO[k], lado = o.giro > 0 ? 1 : -1;
    if (p <= 0) return;
    function um(q, alfa, comSombra) {
      if (q <= 0) return;
      var e = Math.min(1, q), z = 1 - Math.pow(e, 2.3), dt = t - BATE[k];
      var esc = 1 + (k === 'pm' ? 3.4 : 4.2) * z, x = o.x + lado * W * .16 * z, y = o.y + H * .3 * z;
      /* na batida amassa um pouco e volta */
      if (dt > 0) esc = 1 - .1 * Math.exp(-dt * 12) * Math.cos(dt * 36);
      var h = o.h * esc, w = h * im.width / im.height, gi = o.giro + lado * .55 * z;
      if (comSombra) {
        var s = sombra[k], sh = o.h * (1 + z * .5), sw = sh * im.width / im.height;
        g.save(); g.globalAlpha *= .75 * lim(q * 2) * (1 - z * .6); g.translate(o.x + z * W * .02 + 4, o.y + z * H * .1 + 10); g.rotate(o.giro);
        g.drawImage(s.k, -sw * s.fx / 2, -sh * s.fy / 2, sw * s.fx, sh * s.fy); g.restore();
      }
      g.save(); g.globalAlpha *= alfa * lim(q * 2.4); g.translate(x, y); g.rotate(gi);
      g.drawImage(im, -w / 2, -h / 2, w, h); g.restore();
    }
    if (p < 1) { um(p - .12, .12); um(p - .07, .2); }
    um(p, 1, true);
  }

  /* ---------- o vidro inteiro, antes de quebrar ---------- */
  function luz(g, x, y, r, cor, a) {
    var d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(' + cor + ',' + a + ')'); d.addColorStop(1, 'rgba(' + cor + ',0)');
    g.fillStyle = d; g.fillRect(-60, -60, W + 120, H + 120);
  }
  function vidro(g, t, soVidro) {
    g.fillStyle = '#0c0c0f'; g.fillRect(-60, -60, W + 120, H + 120);
    luz(g, W / 2, H * .5, D * .62, '175,146,86', .2);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-.42);
    [[-.62, .16, .035], [-.4, .05, .05], [.12, .24, .028], [.5, .06, .045]].forEach(function (f) { g.fillStyle = 'rgba(255,255,255,' + f[2] + ')'; g.fillRect(f[0] * D, -D * 1.2, f[1] * D, D * 2.4); });
    g.restore();
    /* sirene chegando junto com a PMPE: um pulso de cada cor */
    var v = Math.sin(Math.PI * faixa(t, 1.9, 2.3)), a = Math.sin(Math.PI * faixa(t, 2.22, 2.62)), f = faixa(t, BATE.pm - .02, BATE.pm + .06) * .3;
    if (v + f > 0) luz(g, -W * .05, H * .1, D * .62, '229,50,45', (v * .6 + f).toFixed(3));
    if (a + f > 0) luz(g, W * 1.05, H * .1, D * .62, '47,123,255', (a * .6 + f).toFixed(3));

    /* o brasão bate pela frente: toda rachadura fica atrás de todo brasão */
    ORDEM.forEach(function (k) { desenhaRacha(g, k, t); });
    if (soVidro) return;
    ANTES.forEach(function (k) { if (t >= BATE[k]) desenhaBrasao(g, k, t); });
    ANTES.forEach(function (k) { if (t < BATE[k]) desenhaBrasao(g, k, t); });
    /* tudo escurece para a PMPE entrar e reacende na batida */
    var esc = faixa(t, BATE.pm - VOO.pm, BATE.pm), some = 1 - faixa(t, BATE.pm, QUEBRA);
    if (esc * some > 0) { g.fillStyle = 'rgba(8,8,10,' + (esc * some * .62).toFixed(3) + ')'; g.fillRect(-60, -60, W + 120, H + 120); }
    if (esc) { luz(g, W / 2, H / 2, D * .5, '240,220,176', (.3 * esc * esc * some).toFixed(3)); desenhaBrasao(g, 'pm', t); }
  }

  /* ---------- faíscas e pó de vidro ---------- */
  function faisca(n) {
    var l = [];
    for (var i = 0; i < n; i++) { var a = rnd() * 6.283, v = entre(.25, 1) * D * (n > 50 ? 1.5 : .7); l.push({ x: Math.cos(a) * v, y: Math.sin(a) * v, r: entre(1, n > 50 ? 4.4 : 3), vida: entre(.35, .95), ouro: rnd() < .55 }); }
    return l;
  }
  function desenhaFaiscas(k, t) {
    var dt = t - BATE[k]; if (dt <= 0 || dt > 1) return;
    faiscas[k].forEach(function (f) {
      if (dt > f.vida) return;
      var m = (1 - Math.exp(-2.6 * dt)) / 2.6;
      c.globalAlpha = 1 - dt / f.vida; c.fillStyle = f.ouro ? '#f0dcb0' : '#fff';
      c.fillRect(pos[k].x + f.x * m, pos[k].y + f.y * m + H * .55 * dt * dt, f.r, f.r);
    });
    c.globalAlpha = 1;
  }

  /* ---------- cacos: o quadro da quebra recortado em polígonos, que desabam ---------- */
  function estilhacar() {
    var o = document.createElement('canvas'); o.width = tela.width; o.height = tela.height;
    var g = o.getContext('2d'); g.scale(dpr, dpr); vidro(g, QUEBRA, true);
    var n = W < 700 ? 13 : 17, raios = [0, .09, .2, .36, .58, .86, 1.25], malha = [], i, j, m = [W / 2, H / 2];
    for (j = 1; j < raios.length; j++) {
      malha[j] = [];
      for (i = 0; i < n; i++) { var a = (i + entre(-.3, .3) + j * .13) / n * 6.283, r = raios[j] * R * (j === raios.length - 1 ? 1 : entre(.84, 1.16)); malha[j].push([m[0] + Math.cos(a) * r, m[1] + Math.sin(a) * r]); }
    }
    cacos = [];
    function caco(p) {
      var xs = p.map(function (q) { return q[0]; }), ys = p.map(function (q) { return q[1]; });
      var x0 = Math.max(0, Math.min.apply(0, xs)), y0 = Math.max(0, Math.min.apply(0, ys)), x1 = Math.min(W, Math.max.apply(0, xs)), y1 = Math.min(H, Math.max.apply(0, ys));
      if (x1 - x0 < 2 || y1 - y0 < 2) return;
      var k = document.createElement('canvas'), q = k.getContext('2d'); k.width = Math.ceil((x1 - x0) * dpr); k.height = Math.ceil((y1 - y0) * dpr);
      q.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
      q.beginPath(); p.forEach(function (v, z) { if (z) q.lineTo(v[0], v[1]); else q.moveTo(v[0], v[1]); }); q.closePath();
      q.save(); q.clip(); q.drawImage(o, 0, 0, W, H); q.fillStyle = 'rgba(255,255,255,' + entre(0, .13).toFixed(3) + ')'; q.fillRect(x0, y0, x1 - x0, y1 - y0); q.restore();
      q.strokeStyle = 'rgba(255,248,228,.8)'; q.lineWidth = 1.6; q.stroke();
      var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, d = Math.hypot(cx - m[0], cy - m[1]) || 1, vel = D * entre(.05, .34);
      cacos.push({ k: k, w: x1 - x0, h: y1 - y0, x: cx, y: cy, vx: (cx - m[0]) / d * vel, vy: (cy - m[1]) / d * vel, z: entre(0, .5), giro: entre(-1.5, 1.5), eixo: rnd() * 3.14, vira: entre(.4, 3.4), atraso: d / R * .16 + rnd() * .12, d: d });
    }
    for (i = 0; i < n; i++) {
      var i2 = (i + 1) % n;
      caco([m, malha[1][i], malha[1][i2]]);
      for (j = 1; j < raios.length - 1; j++) {
        var A = malha[j][i], B = malha[j][i2], C = malha[j + 1][i2], E = malha[j + 1][i];
        if (rnd() < .6) { caco([A, B, C]); caco([A, C, E]); } else caco([A, B, C, E]);
      }
    }
    /* os do centro voam na frente */
    cacos.sort(function (a, b) { return b.d - a.d; });
  }
  function desenhaCacos(t) {
    if (t > QUEBRA + 1.6) return;
    cacos.forEach(function (q) {
      var dt = Math.max(0, t - QUEBRA - q.atraso), a = 1 - faixa(dt, .95, 1.2); if (a <= 0) return;
      var m = (1 - Math.exp(-1.5 * dt)) / 1.5, e = 1 + q.z * dt;
      c.save(); c.globalAlpha = a; c.translate(q.x + q.vx * m, q.y + q.vy * m * .5 + H * 1.25 * dt * dt);
      c.rotate(q.giro * dt); c.rotate(q.eixo); c.scale(Math.cos(q.vira * dt) * e, e); c.rotate(-q.eixo);
      c.drawImage(q.k, -q.w / 2, -q.h / 2, q.w, q.h); c.restore();
    });
  }

  /* sem vidro para segurar, os brasões despencam inteiros, na frente dos cacos */
  var QUEDA = { pc: [.02, -.9, -.05], prf: [.13, .8, .05], pf: [.06, -.5, -.02], pp: [.09, .6, .02], pm: [.1, .75, .03] };
  function cair(k, t) {
    var f = QUEDA[k], dt = t - QUEBRA, q = Math.max(0, dt - f[0]), o = pos[k], y = o.y + H * 1.35 * q * q; if (y > H + o.h) return;
    var esc = 1 + (k === 'pm' ? .05 * Math.sin(Math.min(1, dt / .2) * Math.PI / 2) : 0) + .25 * q, h = o.h * esc, w = h * img[k].width / img[k].height;
    c.save(); c.translate(o.x + W * f[2] * q, y); c.rotate(o.giro + f[1] * q * q); c.drawImage(img[k], -w / 2, -h / 2, w, h); c.restore();
  }

  /* ---------- leão + nome, montados uma vez só ---------- */
  function assinatura() {
    var pe = W < H, k = document.createElement('canvas'), g = k.getContext('2d'), alvo = pe ? W * .8 : Math.min(W * .5, H * .95, 760), e = dpr;
    g.font = '800 100px Oxanium, sans-serif';
    var a = 'SEMANA ', b = 'ZERO', la = g.measureText(a).width, lb = g.measureText(b).width, tam = 100 * alvo / (la + lb), f = tam / 100;
    var hl = Math.min(H * .4, alvo * .62), wl = hl * img.leao.width / img.leao.height, vao = tam * .5, w = alvo + 8, h = hl + vao + tam * .8;
    k.width = Math.ceil(w * e); k.height = Math.ceil(h * e); g.scale(e, e);
    g.drawImage(img.leao, (w - wl) / 2, 0, wl, hl);
    g.font = '800 ' + tam + 'px Oxanium, sans-serif'; g.textBaseline = 'alphabetic';
    var x = (w - alvo) / 2, y = hl + vao + tam * .72, d = g.createLinearGradient(x + la * f, y - tam * .7, x + alvo, y);
    d.addColorStop(0, '#fff3d6'); d.addColorStop(.45, '#f0dcb0'); d.addColorStop(1, '#af9256');
    g.fillStyle = '#e8e4d9'; g.fillText(a, x, y); g.fillStyle = d; g.fillText(b, x + la * f, y);
    return { k: k, w: w, h: h };
  }
  function desenhaLogo(t) {
    var p = faixa(t, LOGO, LOGO + .5); if (!p) return;
    var u = p - 1, e = 1 + 2.3 * u * u * u + 1.3 * u * u, some = faixa(t, ABRE, ABRE + .4), im = marca.k;
    var w = marca.w * Math.max(0, e) * (1 + some * .5), h = w * marca.h / marca.w, on = faixa(t, LOGO, LOGO + .6);
    c.save(); c.globalAlpha = 1 - some;
    luz(c, W / 2, H / 2, Math.min(D * .5, 760) * (.4 + .6 * e), '201,174,122', (.42 * (1 - .45 * on)).toFixed(3));
    c.globalAlpha = (1 - some) * lim(p * 3);
    c.drawImage(im, W / 2 - w / 2, H / 2 - h / 2, w, h);
    c.globalAlpha = 1 - on; c.strokeStyle = '#f0dcb0'; c.lineWidth = 5 * (1 - on) + .5; c.beginPath(); c.arc(W / 2, H / 2, sai(on) * R * .9, 0, 6.283); c.stroke();
    c.restore();
  }

  function desenhar(t) {
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H);
    if (t < QUEBRA) {
      var x = 0, y = 0;
      ORDEM.forEach(function (k, i) { var dt = t - BATE[k]; if (dt < 0) return; var f = TREME[k] * Math.exp(-dt * 9); x += f * Math.sin(dt * 92 + i); y += f * Math.cos(dt * 78 + i * 2); });
      c.save(); c.translate(x, y); vidro(c, t); c.restore();
      ORDEM.forEach(function (k) {
        var dt = t - BATE[k]; if (dt < 0 || dt > .5) return;
        luz(c, pos[k].x, pos[k].y, D * (k === 'pm' ? .8 : APOIO[k] ? .22 : .34), '255,246,222', (.62 * Math.exp(-dt * 13)).toFixed(3));
        c.strokeStyle = 'rgba(240,220,176,' + (1 - dt * 2).toFixed(3) + ')'; c.lineWidth = 6 * (1 - dt * 2) + .5; c.beginPath(); c.arc(pos[k].x, pos[k].y, pos[k].h * (.35 + sai(dt * 2) * .9), 0, 6.283); c.stroke();
      });
    } else {
      var ab = faixa(t, ABRE, FIM), raio = ab * ab * (3 - 2 * ab) * R * 1.15;
      c.fillStyle = '#060607'; c.beginPath(); c.rect(0, 0, W, H); if (raio) c.arc(W / 2, H / 2, raio, 0, 6.283, true); c.fill();
      if (raio) { c.strokeStyle = 'rgba(240,220,176,' + (1 - ab).toFixed(3) + ')'; c.lineWidth = 5; c.beginPath(); c.arc(W / 2, H / 2, raio, 0, 6.283); c.stroke(); }
      if (t < QUEBRA + .4) luz(c, W / 2, H / 2, D * .8, '255,246,222', (.6 * Math.exp(-(t - QUEBRA) * 9)).toFixed(3));
      desenhaLogo(t); desenhaCacos(t); ORDEM.forEach(function (k) { cair(k, t); });
    }
    ORDEM.forEach(function (k) { desenhaFaiscas(k, t); });
  }

  medir();
  return { medir: medir, desenhar: desenhar, abre: ABRE, fim: FIM };
};
