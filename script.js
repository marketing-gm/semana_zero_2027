/* =========================================================
   SEMANA ZERO | página
   1. abertura de tela cheia (motor em abertura.js)
   2. dados.js -> totais, cadeiras, contagem e turma cheia
   3. carrosséis infinitos
   4. o que acontece quando a seção aparece ou a página rola
   5. formulário: valida, grava na planilha e leva ao grupo. NÃO emite Lead:
      quem emite é a regra do painel da PixelX, presa ao id do <form>.
   ========================================================= */
(function () {
  'use strict';
  var E = window.EVENTO, V = window.VAGAS, raiz = document.documentElement;
  var calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var todos = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var milhar = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var lim = function (x) { return Math.max(0, Math.min(1, x)); };

  /* ---------- 1. abertura ----------
     A classe .intro entra no <head>. Se um brasão não carregar a tempo, ou a
     pessoa pular, a página aparece do mesmo jeito. */
  (function () {
    if (!raiz.classList.contains('intro')) return;
    var caixa = $('abertura'), acabou = false, cena = null, t = 0, antes = 0;
    function revela() { raiz.classList.add('pronto'); caixa.style.background = 'none'; }
    function fim() {
      if (acabou) return;
      acabou = true; revela(); raiz.classList.remove('intro'); caixa.remove();
      document.removeEventListener('keydown', tecla); window.removeEventListener('resize', remede);
    }
    function tecla(ev) { if (ev.key === 'Escape') fim(); }
    function remede() { if (cena) cena.medir(); }
    function anda(agora) {
      if (acabou) return;
      if (!raiz.classList.contains('intro')) return fim();
      /* passo limitado: num aparelho lento a cena atrasa, mas não pula batida */
      t += Math.min(.05, (agora - antes) / 1000); antes = agora;
      if (t >= cena.fim) return fim();
      if (t >= cena.abre && !raiz.classList.contains('pronto')) revela();
      cena.desenhar(t); requestAnimationFrame(anda);
    }
    $('pularAbertura').addEventListener('click', fim);
    document.addEventListener('keydown', tecla);
    window.addEventListener('resize', remede);
    var img = {}, src = { pm: 'brasoes/pm.webp', pc: 'brasoes/pc.webp', prf: 'brasoes/prf.webp', pf: 'brasoes/pf.webp', pp: 'brasoes/pp.webp', leao: 'emblema-leao.webp' };
    var carga = Promise.all(Object.keys(src).map(function (k) {
      return new Promise(function (ok, erro) { var i = new Image(); i.onload = function () { img[k] = i; ok(); }; i.onerror = erro; i.src = 'public/' + src[k]; });
    }));
    /* o nome Semana Zero é desenhado com a fonte da marca */
    var fonte = document.fonts ? Promise.race([document.fonts.load('800 60px Oxanium', 'SEMANA ZERO'), new Promise(function (ok) { setTimeout(ok, 2500); })]).catch(function () {}) : null;
    carga = Promise.all([carga, fonte]);
    Promise.race([carga, new Promise(function (_, erro) { setTimeout(erro, 5000); })]).then(function () {
      if (acabou) return;
      cena = window.Abertura($('telaAbertura'), img);
      requestAnimationFrame(function (a) { antes = a; anda(a); });
    }).catch(fim);
  })();

  /* ---------- 2. dados ---------- */
  Object.keys(V).forEach(function (k) {
    var soma = window.somaVagas(V[k]);
    todos('[data-total="' + k + '"]').forEach(function (e) { e.textContent = milhar(soma.total); });
    todos('[data-estados="' + k + '"]').forEach(function (e) { e.textContent = soma.estados; });
    todos('[data-total="' + k + '"]').forEach(function (e) { e.dataset.conta = soma.total; e.dataset.fim = milhar(soma.total); });
    /* três destaques por carreira: Pernambuco primeiro, depois os maiores */
    todos('[data-fatos="' + k + '"]').forEach(function (ul) {
      V[k].filter(function (l) { return l.vagas; }).sort(function (a, b) { return (b.uf === 'PE') - (a.uf === 'PE') || b.vagas - a.vagas; }).slice(0, 3).forEach(function (l) {
        var li = document.createElement('li'), b = document.createElement('b');
        b.textContent = l.nome + ': ' + milhar(l.vagas) + ' vagas'; li.appendChild(b);
        li.appendChild(document.createTextNode(' (' + l.status.charAt(0).toLowerCase() + l.status.slice(1) + ')')); ul.appendChild(li);
      });
    });
  });

  /* um estado só: data-vagas="pc-PE" lê a linha de Pernambuco em dados.js */
  todos('[data-vagas]').forEach(function (e) {
    var p = e.dataset.vagas.split('-'), l = V[p[0]].filter(function (x) { return x.uf === p[1]; })[0];
    if (l && l.vagas) { e.dataset.conta = l.vagas; e.dataset.fim = e.textContent = milhar(l.vagas); }
  });

  var restam = typeof E.vagasRestantes === 'number' ? Math.max(0, Math.min(E.vagas, E.vagasRestantes)) : null;
  var caixa = $('cadeiras'), cadeiras = [], SUA = 60;
  for (var i = 0; i < E.vagas; i++) { var c = document.createElement('i'); if (i === SUA) c.className = 'sua'; caixa.appendChild(c); cadeiras.push(c); }
  /* a sua cadeira é sempre a última a acender */
  var ordem = cadeiras.filter(function (_, n) { return n !== SUA; }).concat(cadeiras[SUA]);
  if (restam !== null) {
    ordem.slice(0, E.vagas - restam).forEach(function (e) { e.classList.add('ocupada'); });
    $('escassez').textContent = restam === 1 ? 'Resta 1 vaga' : 'Restam ' + restam + ' vagas';
  }

  $('ano').textContent = new Date().getFullYear();
  todos('[data-grupo]').forEach(function (a) { a.href = E.grupo; });

  var ini = new Date(E.inicio);
  /* dias de calendário, não blocos de 24 h */
  var dias = Math.round((new Date(ini).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  /* tarja do topo: só fala em "restam" quando dados.js traz o número real */
  $('tarja').innerHTML = '<b></b> <span></span>';
  $('tarja').firstChild.textContent = !E.inscricoesAbertas || restam === 0 ? 'Vagas esgotadas' : restam === null ? 'Só ' + E.vagas + ' vagas' : restam === 1 ? 'Resta 1 vaga' : restam <= 40 ? 'Só restam ' + restam + ' vagas' : 'Restam ' + restam + ' vagas';
  $('fixo').querySelector('b').textContent = $('tarja').firstChild.textContent;
  $('tarja').lastChild.textContent = !E.inscricoesAbertas ? 'Entre no grupo de avisos' : ini <= Date.now() ? 'A turma já começou' : dias <= 0 ? 'Começa hoje, às 19h' : dias === 1 ? 'Começa amanhã, às 19h' : 'Começa em ' + dias + ' dias';
  $('contagem').textContent = ini <= Date.now() ? 'A Semana Zero já começou.' : dias <= 0 ? 'É hoje, às 19h.' : dias === 1 ? 'É amanhã, às 19h.' : 'Faltam ' + dias + ' dias.';
  (function relogio() {
    var f = Math.floor((ini - Date.now()) / 1000);
    if (f <= 0) { $('relogio').hidden = true; if (restam === null) $('escassez').textContent = 'A turma já começou'; return; }
    [['d', f / 86400], ['h', f / 3600 % 24], ['m', f / 60 % 60], ['s', f % 60]].forEach(function (p) {
      document.querySelector('[data-r="' + p[0] + '"]').textContent = String(Math.floor(p[1])).padStart(2, '0');
    });
    setTimeout(relogio, 1000);
  })();

  if (!E.inscricoesAbertas) {
    $('blocoForm').hidden = true; $('blocoCheio').hidden = false;
    /* turma cheia: nenhum botão continua prometendo vaga */
    todos('a[href="#inscricao"]').forEach(function (a) { a.href = E.grupo; a.textContent = 'Entrar no grupo'; });
    $('escassez').textContent = 'Turma cheia';
    $('escassezTexto').textContent = 'As ' + E.vagas + ' cadeiras já têm dono. No grupo você fica sabendo se abrir lugar.';
    $('fixo').querySelector('span').innerHTML = '<b>Turma cheia</b> Avisos no grupo';
  }

  /* ---------- 3. carrosséis ----------
     Anda sozinho, dá a volta sem emenda e pode ser arrastado com o dedo ou o
     mouse. Para com o ponteiro em cima e fora da tela. Com movimento reduzido
     vira uma faixa de rolagem comum. */
  function clone(g) { var n = g.cloneNode(true); n.setAttribute('aria-hidden', 'true'); todos('img', n).forEach(function (m) { m.alt = ''; }); return n; }
  function carrossel(el) {
    var trilho = el.firstElementChild, grupo = trilho.firstElementChild, vel = +el.dataset.vel, x = 0, larg = 0, visivel = false, sobre = false, arrasta = null, impulso = 0, antes = 0;
    if (calmo) return { ver: function () {} };
    trilho.appendChild(clone(grupo)); trilho.appendChild(clone(grupo));
    function mede() { larg = grupo.getBoundingClientRect().width; }
    function anda(a) {
      if (!visivel) return;
      var dt = Math.min(.05, (a - antes) / 1000); antes = a;
      if (arrasta === null) { x += ((sobre ? 0 : vel) + impulso) * dt; impulso *= Math.exp(-3.2 * dt); }
      if (larg) { x = x % larg; if (x > 0) x -= larg; }
      trilho.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      requestAnimationFrame(anda);
    }
    var ult = 0, tUlt = 0;
    el.addEventListener('pointerenter', function (ev) { if (ev.pointerType === 'mouse') sobre = true; });
    el.addEventListener('pointerleave', function () { sobre = false; });
    el.addEventListener('pointerdown', function (ev) { arrasta = ev.clientX - x; ult = ev.clientX; tUlt = ev.timeStamp; impulso = 0; el.setPointerCapture(ev.pointerId); });
    el.addEventListener('pointermove', function (ev) {
      if (arrasta === null) return;
      x = ev.clientX - arrasta; arrasta = ev.clientX - x;
      var d = ev.timeStamp - tUlt; if (d > 0) impulso = Math.max(-1600, Math.min(1600, (ev.clientX - ult) / d * 1000)); ult = ev.clientX; tUlt = ev.timeStamp;
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { el.addEventListener(n, function (ev) { if (ev.timeStamp - tUlt > 90) impulso = 0; arrasta = null; }); });
    el.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
    window.addEventListener('resize', mede); mede();
    return { ver: function (v) {
      if (v === visivel) return; visivel = v;
      if (v) { todos('img', el).forEach(function (m) { m.loading = 'eager'; }); mede(); antes = performance.now(); requestAnimationFrame(anda); }
    } };
  }
  todos('.letreiro__trilho').forEach(function (t) { var g = t.firstElementChild; t.appendChild(clone(g)); });

  /* ---------- 4. aparecer e rolar ---------- */
  var farda = $('farda');
  function conta(ms, passo) { var t0 = performance.now(); (function sobe(a) { var p = lim((a - t0) / ms); passo(p); if (p < 1) requestAnimationFrame(sobe); })(t0); }
  function quantas(p) { return Math.round((1 - Math.pow(1 - p, 2.2)) * E.vagas); }
  function cresce(p) { var n = quantas(p), el = $('contaCadeiras'); el.textContent = n; el.style.setProperty('--cresce', (.45 + .55 * n / E.vagas).toFixed(3)); }
  function acende(p) {
    var n = quantas(p);
    ordem.forEach(function (e, k) { e.classList.toggle('on', k < n); });
  }
  var temIO = 'IntersectionObserver' in window && !calmo;
  /* uma vez só, quando a seção entra. Durante a abertura nada disso dispara. */
  function quandoVer(el, parte, faz) {
    if (!temIO) return faz(false);
    var io = new IntersectionObserver(function (r) { if (r.some(function (x) { return x.isIntersecting; })) { io.disconnect(); faz(true); } }, { threshold: parte });
    io.observe(el);
  }
  if (temIO) raiz.classList.add('anima');
  todos('.revela').forEach(function (e) { quandoVer(e, .15, function () { e.classList.add('visto'); }); });
  if (temIO) { acende(0); cresce(0); }
  /* separados: no celular o número aparece bem antes das cadeiras */
  quandoVer($('contaCadeiras').parentNode, .5, function (anima) { if (anima) conta(2600, cresce); else cresce(1); });
  quandoVer($('cadeiras'), .2, function (anima) { if (anima) conta(2600, acende); else acende(1); });

  /* carreiras: clicou no brasão, troca o destaque. A sirene é da PMPE, PCPE e PRF (styles.css) */
  var abas = todos('[data-carreira]'), rodada = 0;
  function numero(painel) {
    var e = painel.querySelector('[data-conta]'), minha = ++rodada; if (!e || calmo) return;
    conta(1300, function (p) { if (minha === rodada || p === 1) e.textContent = p < 1 ? milhar(e.dataset.conta * (1 - Math.pow(1 - p, 4))) : e.dataset.fim; });
  }
  function escolhe(aba) {
    if (aba.getAttribute('aria-selected') === 'true') return;
    abas.forEach(function (a) { var on = a === aba; a.setAttribute('aria-selected', on); a.tabIndex = on ? 0 : -1; $('painel-' + a.dataset.carreira).classList.toggle('ativo', on); });
    farda.dataset.ativa = aba.dataset.carreira; farda.classList.add('trocou');
    numero($('painel-' + aba.dataset.carreira));
  }
  abas.forEach(function (a, n) {
    a.addEventListener('click', function () { escolhe(a); });
    a.addEventListener('keydown', function (ev) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
      ev.preventDefault(); var v = abas[(n + d + abas.length) % abas.length]; v.focus(); escolhe(v);
    });
  });
  todos('.carrossel').forEach(function (el) {
    var k = carrossel(el);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (r) { k.ver(r[r.length - 1].isIntersecting); }, { rootMargin: '300px 0px' }).observe(el); else k.ver(true);
  });
  /* a sirene e o letreiro só gastam bateria quando estão na tela */
  if ('IntersectionObserver' in window) { var vivo = new IntersectionObserver(function (r) { r.forEach(function (x) { x.target.classList.toggle('vivo', x.isIntersecting); }); }); todos('.farda, .letreiro').forEach(function (e) { vivo.observe(e); }); }
  else todos('.farda, .letreiro').forEach(function (e) { e.classList.add('vivo'); });

  var galeria = document.querySelector('.telas');
  var passos = todos('.telas__passos li', galeria);
  var janela = galeria.querySelector('.telas__janela');
  var rolagemDaGaleria = window.matchMedia('(min-width: 900px) and (min-height: 560px) and (prefers-reduced-motion: no-preference)');
  var telas = [];
  var passoAtivo = -1;
  var pedido = false, foto = $('heroFoto'), mira = $('miraFoto');

  function atualizaGaleria() {
    if (!rolagemDaGaleria.matches) return;
    if (!telas.length) {
      telas = passos.map(function (passo) {
        var imagem = passo.querySelector('img').cloneNode();
        imagem.alt = '';
        janela.appendChild(imagem);
        return imagem;
      });
      galeria.classList.add('telas--rolagem');
    }

    var centro = janela.getBoundingClientRect().top + janela.offsetHeight / 2;
    var maisProximo = 0;
    var distancia = Infinity;
    passos.forEach(function (passo, indice) {
      var posicao = passo.getBoundingClientRect();
      var diferenca = Math.abs(posicao.top + posicao.height / 2 - centro);
      if (diferenca < distancia) {
        distancia = diferenca;
        maisProximo = indice;
      }
    });
    if (maisProximo === passoAtivo) return;

    passos.forEach(function (passo, indice) {
      var ativo = indice === maisProximo;
      passo.classList.toggle('ativo', ativo);
      telas[indice].classList.toggle('ativa', ativo);
    });
    passoAtivo = maisProximo;
    $('telasEtapa').textContent = (passoAtivo + 1) + ' de ' + passos.length;
  }

  function rola() {
    pedido = false;
    var y = window.scrollY, vh = window.innerHeight, max = raiz.scrollHeight - vh;
    $('progresso').style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (!calmo) {
      if (y < vh * 1.3) foto.style.transform = 'translateY(' + y * .2 + 'px) scale(' + (1 + y / vh * .1) + ')';
      var q = farda.getBoundingClientRect();
      if (q.top < vh && q.bottom > 0) mira.style.transform = 'scale(' + (1.16 - .14 * lim((vh - q.top) / (vh + q.height))).toFixed(4) + ')';
    }
    atualizaGaleria();
    /* a barra do celular aparece sempre que o formulário está fora da tela, acima ou abaixo */
    var f = $('inscricao').getBoundingClientRect();
    $('fixo').classList.toggle('ver', f.bottom < 60 || f.top > vh - 60);
  }
  function pede() { if (!pedido) { pedido = true; requestAnimationFrame(rola); } }
  window.addEventListener('scroll', pede, { passive: true });
  window.addEventListener('resize', pede);
  if (rolagemDaGaleria.addEventListener) rolagemDaGaleria.addEventListener('change', pede);
  rola();

  /* todo botão de inscrição leva ao formulário já com o cursor no nome */
  todos('a[href="#inscricao"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var alvo = $('inscricao');
      alvo.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' });
      var campo = E.inscricoesAbertas && !$('blocoForm').hidden ? $('lead_name') : alvo;
      campo.focus({ preventScroll: true });
      alvo.classList.remove('chama'); void alvo.offsetWidth; alvo.classList.add('chama');
    });
  });

  /* ---------- 5. formulário ---------- */
  var form = $(E.pixelxId);
  if (!form) { console.error('[inscrição] O id do <form> precisa ser igual a EVENTO.pixelxId.'); return; }
  var campos = { name: $('lead_name'), email: $('lead_email'), phone: $('lead_phone'), concurso: $('concurso') }, botao = $('lead_submit'), enviado = false;

  /* conta só os dígitos nacionais: a máscara da PixelX escreve "+55" como texto */
  function digitos(v) { return String(v).trim().replace(/^\+\s*55\s*/, '').replace(/\D/g, ''); }
  function checa(k) {
    var v = campos[k].value.trim(), msg = '';
    if (k === 'name' && !/^\S{2,}(\s+\S+)+$/.test(v)) msg = 'Escreva nome e sobrenome.';
    if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v)) msg = 'Confira o e-mail. Exemplo: nome@gmail.com';
    if (k === 'phone') { var d = digitos(v); if (d.length !== 11 || d[2] !== '9') msg = 'Escreva o celular com DDD. Exemplo: (81)\u00a090000\u20110000'; }
    if (k === 'concurso' && !v) msg = 'Escolha o concurso.';
    form.querySelector('[data-error-for="' + k + '"]').textContent = msg;
    campos[k].classList.toggle('is-invalid', !!msg);
    campos[k].setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }
  function validate() { return Object.keys(campos).map(checa).every(Boolean); }
  Object.keys(campos).forEach(function (k) { campos[k].addEventListener('input', function () { if (campos[k].classList.contains('is-invalid')) checa(k); }); });
  function focaErro() { var r = form.querySelector('.is-invalid'); if (r) r.focus(); }

  /* lista do concurso: o foco fica sempre no botão e aria-activedescendant
     aponta a opção da vez. A escolha mora no value do botão. */
  (function () {
    var bt = campos.concurso, lista = $('lista_concurso'), ops = todos('[role="option"]', lista), vez = -1;
    function aponta(n) {
      vez = n;
      ops.forEach(function (o, i) { o.classList.toggle('ativa', i === n); });
      if (n < 0) return bt.removeAttribute('aria-activedescendant');
      bt.setAttribute('aria-activedescendant', ops[n].id);
      /* lista mais baixa que as opções: a da vez fica sempre à vista */
      var o = ops[n], fim = o.offsetTop + o.offsetHeight + 4;
      if (o.offsetTop - 4 < lista.scrollTop) lista.scrollTop = o.offsetTop - 4; else if (fim > lista.scrollTop + lista.clientHeight) lista.scrollTop = fim - lista.clientHeight;
    }
    /* abre para baixo; sem espaço, para o lado maior. Se não couber em nenhum, rola por dentro */
    function encaixa() {
      if (lista.hidden) return;
      lista.classList.remove('para-cima'); lista.style.removeProperty('--cabe');
      var r = bt.getBoundingClientRect(), alt = lista.offsetHeight;
      var baixo = window.innerHeight - r.bottom - 12, cima = r.top - $('topo').getBoundingClientRect().bottom - 12, sobe = baixo < alt && cima > baixo;
      lista.classList.toggle('para-cima', sobe);
      lista.style.setProperty('--cabe', Math.max(110, Math.floor(sobe ? cima : baixo)) + 'px');
    }
    window.addEventListener('resize', encaixa);
    function abre(n) {
      lista.hidden = false; bt.setAttribute('aria-expanded', 'true'); bt.focus({ preventScroll: true });
      /* botão meio escondido na borda da tela: traz para dentro antes de medir */
      var q = bt.getBoundingClientRect(), teto = $('topo').getBoundingClientRect().bottom;
      if (q.top < teto + 4) window.scrollBy({ top: q.top - teto - 12, behavior: 'instant' }); else if (q.bottom > window.innerHeight - 4) window.scrollBy({ top: q.bottom - window.innerHeight + 12, behavior: 'instant' });
      encaixa(); lista.scrollTop = 0;
      var atual = ops.findIndex(function (o) { return o.dataset.valor === bt.value; });
      aponta(atual < 0 ? n : atual);
    }
    function fecha() { if (lista.hidden) return; lista.hidden = true; bt.setAttribute('aria-expanded', 'false'); aponta(-1); }
    function marca(o) {
      bt.value = o.dataset.valor; bt.querySelector('.escolha__valor').innerHTML = o.innerHTML;
      ops.forEach(function (x) { x.setAttribute('aria-selected', x === o); });
      fecha(); checa('concurso');
    }
    /* com mouse ou dedo nada começa destacado, para não parecer já escolhido */
    bt.addEventListener('click', function () { if (lista.hidden) abre(-1); else fecha(); });
    bt.addEventListener('keydown', function (ev) {
      var t = ev.key, fim = ops.length - 1;
      if (t === 'Tab') return fecha();
      if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].indexOf(t) < 0) return;
      if (t === 'Escape' && lista.hidden) return;
      ev.preventDefault();
      if (lista.hidden) return abre(t === 'End' || t === 'ArrowUp' ? fim : 0);
      if (t === 'Escape') fecha();
      else if (t === 'Home') aponta(0);
      else if (t === 'End') aponta(fim);
      else if (t === 'ArrowDown') aponta(Math.min(fim, vez + 1));
      else if (t === 'ArrowUp') aponta(vez < 0 ? fim : Math.max(0, vez - 1));
      else if (vez >= 0) marca(ops[vez]);
    });
    /* no Firefox o espaço ainda vira clique ao soltar a tecla */
    bt.addEventListener('keyup', function (ev) { if (ev.key === ' ') ev.preventDefault(); });
    bt.addEventListener('blur', fecha);
    lista.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    ops.forEach(function (o, n) {
      o.addEventListener('click', function () { marca(o); });
      o.addEventListener('pointermove', function (ev) { if (ev.pointerType === 'mouse' && vez !== n) aponta(n); });
    });
    document.addEventListener('pointerdown', function (ev) { if (!$('escolhaConcurso').contains(ev.target)) fecha(); });
  })();

  function envia() {
    if (enviado) return;
    enviado = true;
    botao.disabled = true; botao.querySelector('.botao__texto').textContent = 'Enviando...';
    var q = new URLSearchParams(location.search);
    var corpo = JSON.stringify({
      aba: E.aba, origem: E.aba, produto: E.produto, pagina: location.href,
      nome: campos.name.value.trim(), email: campos.email.value.trim(), telefone: campos.phone.value.trim(), concurso: campos.concurso.value,
      utm_source: q.get('utm_source') || '', utm_campaign: q.get('utm_campaign') || '', data: new Date().toLocaleString('pt-BR')
    });
    /* text/plain + JSON é contrato com o doPost: urlencoded faz o lead sumir sem erro */
    fetch(E.endpoint + '?aba=' + encodeURIComponent(E.aba), {
      method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: corpo
    }).then(function () {
      /* cópia no Notion e liberação da plataforma (api/inscricao.js). Se falhar, a inscrição
         já está na planilha. A resposta traz a frase pronta sobre os 7 dias. */
      fetch('/api/inscricao', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: corpo })
        .then(function (r) { return r.json(); })
        .then(function (r) { $('avisoPlataforma').textContent = r.plataforma.mensagem; })
        .catch(function () { $('avisoPlataforma').textContent = 'Sua inscrição está confirmada. O acesso à plataforma será liberado depois.'; });
      /* 300 ms: a PixelX ainda precisa ler o formulário visível. O <form> fica no DOM. */
      setTimeout(function () { $('blocoForm').hidden = true; $('blocoOk').hidden = false; }, 300);
      /* abaixo de ~1 s a conversão não sai antes da navegação */
      setTimeout(function () { location.href = E.grupo; }, 2200);
    }, function () {
      enviado = false; botao.disabled = false; botao.querySelector('.botao__texto').textContent = 'Quero minha vaga';
      form.querySelector('[data-error-for="phone"]').textContent = 'Sem conexão. Sua inscrição não foi enviada, tente de novo.';
    });
  }
  /* Duas barreiras em fase de captura. Inválido morre antes da PixelX; válido
     PROPAGA, porque é a propagação que registra o Lead no painel. */
  botao.addEventListener('click', function (ev) { if (!validate()) { ev.preventDefault(); focaErro(); } }, true);
  document.addEventListener('submit', function (ev) {
    if (ev.target !== form) return;
    ev.preventDefault();
    if (!validate()) { ev.stopImmediatePropagation(); focaErro(); return; }
    envia();
  }, true);
})();
