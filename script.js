(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pista = $('#pista');
  const slides = $$('.slide', pista);
  const trilha = $('#trilha');
  const btnVoltar = $('#voltar');
  const btnAvancar = $('#avancar');
  const toast = $('#toast');
  const dica = $('.nav-dica');
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const temGsap = () => typeof window.gsap !== 'undefined' && !reduzir;
  const CHAVE = 'fju-nfp:v1';
  const VIDEO_ID = 'O8CChduIA6A';

  $('#total').textContent = slides.length;

  // ---------- estado salvo ----------
  let salvo = { feitos: [], checks: [], visto: 0 };
  try { const b = localStorage.getItem(CHAVE); if (b) salvo = { ...salvo, ...JSON.parse(b) }; } catch (_) {}
  const feitos = new Set(salvo.feitos);
  const checks = new Set(salvo.checks);
  let maisLonge = salvo.visto || 0;
  const gravar = () => {
    try { localStorage.setItem(CHAVE, JSON.stringify({ feitos: [...feitos], checks: [...checks], visto: maisLonge })); } catch (_) {}
  };

  // ---------- trilha ----------
  const itens = slides.map((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ir para: ${s.dataset.titulo}`);
    b.addEventListener('click', () => irPara(i));
    li.appendChild(b); trilha.appendChild(li);
    return li;
  });

  let atual = 0;
  const animarEntrada = (s) => {
    if (!temGsap()) return;
    const alvo = s.querySelector('.cupom') ? [...s.querySelector('.cupom').children].filter((c) => !c.classList.contains('carimbo')) : $$('.capa__texto > *', s);
    gsap.fromTo(alvo, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .05, ease: 'power2.out', overwrite: true });
  };

  function pintar() {
    $('#atual').textContent = atual + 1;
    btnVoltar.disabled = atual === 0;
    btnAvancar.disabled = atual === slides.length - 1;
    itens.forEach((li, i) => {
      li.classList.toggle('atual', i === atual);
      li.classList.toggle('feito', feitos.has(i));
      li.classList.toggle('visto', i <= maisLonge);
      li.firstChild.setAttribute('aria-current', i === atual ? 'step' : 'false');
    });
    slides.forEach((s, i) => { s.classList.toggle('ativo', i === atual); s.inert = i !== atual; });
    if (atual > 0) dica.classList.add('sumir');
    if (atual === slides.length - 1) { montarResumo(); festa(); }
    pararFala();
    capa3d.ativo(atual === 0);
  }

  function irPara(i) {
    const alvo = Math.max(0, Math.min(slides.length - 1, i));
    pista.scrollTo({ left: alvo * pista.clientWidth });
  }

  let raf = false;
  pista.addEventListener('scroll', () => {
    if (raf) return; raf = true;
    requestAnimationFrame(() => {
      raf = false;
      const i = Math.round(pista.scrollLeft / pista.clientWidth);
      if (i !== atual) {
        atual = i;
        if (i > maisLonge) { maisLonge = i; gravar(); }
        pintar(); animarEntrada(slides[i]);
      }
    });
  }, { passive: true });

  addEventListener('resize', () => {
    pista.style.scrollBehavior = 'auto';
    pista.scrollLeft = atual * pista.clientWidth;
    pista.style.scrollBehavior = '';
  }, { passive: true });

  btnVoltar.addEventListener('click', () => irPara(atual - 1));
  btnAvancar.addEventListener('click', () => irPara(atual + 1));
  document.addEventListener('keydown', (e) => {
    if (!$('#video').hidden) { if (e.key === 'Escape') fecharVideo(); return; }
    if (e.target.closest('input, textarea, summary')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); irPara(atual + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(atual - 1); }
  });
  document.addEventListener('click', (e) => {
    const ir = e.target.closest('[data-ir]');
    if (!ir) return;
    e.preventDefault();
    const d = ir.dataset.ir;
    if (d === 'proximo') return irPara(atual + 1);
    if (d === 'inicio') return irPara(0);
    const alvo = slides.findIndex((s) => s.dataset.id === d);
    if (alvo >= 0) irPara(alvo);
  });

  // ---------- passos feitos + carimbo ----------
  slides.forEach((s, i) => {
    const b = s.querySelector('[data-feito]');
    if (!b) return;
    const cupom = s.querySelector('.cupom');
    const carimbo = s.querySelector('.carimbo');
    if (feitos.has(i)) cupom.classList.add('carimbado');
    b.addEventListener('click', () => {
      const novo = !feitos.has(i);
      feitos.add(i); gravar(); pintar();
      if (navigator.vibrate) navigator.vibrate(20);
      cupom.classList.add('carimbado');
      if (novo && temGsap()) {
        gsap.fromTo(carimbo, { scale: 2.4, opacity: 0 }, { scale: 1, opacity: .85, duration: .35, ease: 'back.out(2.5)' });
        gsap.fromTo(cupom, { x: 0 }, { x: 3, duration: .05, repeat: 3, yoyo: true, delay: .3, clearProps: 'x' });
      }
      setTimeout(() => irPara(i + 1), novo ? 750 : 150);
    });
  });

  $$('[data-check]').forEach((cb) => {
    cb.checked = checks.has(cb.dataset.check);
    cb.addEventListener('change', () => { cb.checked ? checks.add(cb.dataset.check) : checks.delete(cb.dataset.check); gravar(); });
  });

  $$('.problema').forEach((d) => d.addEventListener('toggle', () => {
    if (!d.open) return;
    $$('.problema').forEach((o) => { if (o !== d) o.open = false; });
    setTimeout(() => d.scrollIntoView({ block: 'nearest', behavior: reduzir ? 'auto' : 'smooth' }), 60);
  }));

  // ---------- copiar CNPJ ----------
  let tTimer;
  const avisar = (m) => { toast.textContent = m; toast.classList.add('visivel'); clearTimeout(tTimer); tTimer = setTimeout(() => toast.classList.remove('visivel'), 2400); };
  const btnCopiar = $('#copiar');
  btnCopiar.addEventListener('click', async () => {
    const cnpj = $('#cnpj').textContent.trim();
    try { await navigator.clipboard.writeText(cnpj); }
    catch (_) {
      const r = document.createRange(); r.selectNodeContents($('#cnpj'));
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand('copy'); } catch (__) {}
    }
    btnCopiar.classList.add('btn--copiar-ok');
    btnCopiar.querySelector('span').textContent = 'CNPJ copiado';
    avisar('CNPJ copiado. Agora é só colar no campo.');
  });

  // ---------- resumo e compartilhar ----------
  const passos = slides.map((s, i) => (s.querySelector('[data-feito]') ? i : -1)).filter((i) => i >= 0);
  function montarResumo() {
    const n = passos.filter((i) => feitos.has(i)).length;
    $('#resumo').textContent = n === passos.length
      ? 'Você marcou os 5 passos. Sua doação está configurada.'
      : `Você marcou ${n} de ${passos.length} passos. Se pulou algum, toque na barra lá em cima para voltar nele.`;
  }
  const msg = `Descobri que dá pra doar os créditos da Nota Fiscal Paulista pro Instituto Mão Dupla, parceiro da FJU. Custo zero e é uma vez só. Olha o passo a passo: ${location.origin}${location.pathname}`;
  $('#compartilhar').href = `https://wa.me/?text=${encodeURIComponent(msg)}`;

  // ---------- ouvir: só com voz em português do Brasil ----------
  const btnOuvir = $('#ouvir');
  const fala = window.speechSynthesis;
  let vozBR = null;
  const ehBR = (v) => /^pt[-_]br$/i.test(v.lang || '');
  const acharVoz = () => {
    if (!fala) return;
    const vozes = fala.getVoices().filter(ehBR);
    vozBR = vozes.find((v) => v.localService) || vozes[0] || null;
    btnOuvir.hidden = !vozBR;
  };
  if (fala) {
    acharVoz();
    fala.addEventListener?.('voiceschanged', acharVoz);
    let tent = 0; const poll = setInterval(() => { acharVoz(); if (vozBR || ++tent > 10) clearInterval(poll); }, 400);
  }
  const textoDoSlide = (s) => {
    const partes = [];
    $$('h1, h2, .cupom > p:not(.passo), .passo, .razoes li, .checklist label, .caminho li, .cnpj__numero, .balao, .problema summary, .problema[open] .problema__corpo', s).forEach((el) => {
      let t = el.textContent.replace(/\s+/g, ' ').trim();
      if (el.classList.contains('passo')) t = 'Passo ' + t;
      if (el.classList.contains('cnpj__numero')) t = 'CNPJ: ' + t.replace(/\D/g, '').split('').join(' ');
      if (t) partes.push(t);
    });
    return partes.join('. ').replace(/[›×·]/g, ' ');
  };
  function pararFala() { if (fala) fala.cancel(); btnOuvir.setAttribute('aria-pressed', 'false'); btnOuvir.querySelector('span').textContent = 'Ouvir'; }
  btnOuvir.addEventListener('click', () => {
    if (!vozBR) return;
    if (btnOuvir.getAttribute('aria-pressed') === 'true') return pararFala();
    fala.cancel();
    const u = new SpeechSynthesisUtterance(textoDoSlide(slides[atual]));
    u.voice = vozBR; u.lang = vozBR.lang; u.rate = .95;
    u.onend = u.onerror = () => pararFala();
    btnOuvir.setAttribute('aria-pressed', 'true'); btnOuvir.querySelector('span').textContent = 'Parar';
    fala.speak(u);
  });

  // ---------- vídeo com capítulos ----------
  const CAPITULOS = [
    [0, 'O que é o Instituto Mão Dupla'],
    [42, 'Quem participa conta como é'],
    [96, 'Por que o nome Mão Dupla'],
    [112, 'Como a Nota Fiscal Paulista ajuda'],
    [130, 'Passo 1: entrar no app ou no site'],
    [141, 'Passo 2: Entidades e doação automática'],
    [149, 'Passo 3: período e CNPJ'],
    [158, 'Daqui pra frente: CPF na nota'],
    [167, 'Atenção: conta prata ou ouro'],
    [187, 'Saiba mais sobre o instituto'],
  ];
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const listaCap = $('#capitulos');
  listaCap.innerHTML = CAPITULOS.map(([t, nome]) =>
    `<li><a href="https://youtu.be/${VIDEO_ID}?t=${t}" data-trecho="${t}" target="_blank" rel="noopener"><time>${mmss(t)}</time><span>${nome}</span></a></li>`).join('');
  const linksCap = $$('a', listaCap);

  const painel = $('#video');
  let player = null, playerPronto = false, inicioPendente = 0, relogio = null, focoAntes = null;

  function carregarApi() {
    if (window.YT || document.getElementById('yt-api')) return;
    const s = document.createElement('script');
    s.id = 'yt-api'; s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
    document.head.appendChild(s);
  }
  window.onYouTubeIframeAPIReady = () => {
    player = new YT.Player('player', {
      videoId: VIDEO_ID, host: 'https://www.youtube-nocookie.com',
      playerVars: { rel: 0, playsinline: 1, modestbranding: 1, hl: 'pt-BR', cc_lang_pref: 'pt', start: inicioPendente },
      events: {
        onReady: () => { playerPronto = true; painel.classList.add('pronto'); if (inicioPendente) { player.seekTo(inicioPendente, true); player.playVideo(); } },
      },
    });
  };

  function marcarCapitulo() {
    if (!playerPronto) return;
    const t = player.getCurrentTime?.() || 0;
    let idx = 0; CAPITULOS.forEach(([s], i) => { if (t >= s) idx = i; });
    linksCap.forEach((a, i) => a.classList.toggle('agora', i === idx));
  }

  function abrirVideo(seg) {
    pararFala();
    focoAntes = document.activeElement;
    painel.hidden = false;
    if (temGsap()) {
      gsap.fromTo('.video__painel', { yPercent: 100 }, { yPercent: 0, duration: .4, ease: 'power3.out' });
      gsap.fromTo('.video__fundo', { opacity: 0 }, { opacity: 1, duration: .3 });
    }
    $('.video__fechar').focus();
    if (typeof seg === 'number') inicioPendente = seg;
    if (playerPronto && typeof seg === 'number') { player.seekTo(seg, true); player.playVideo(); }
    carregarApi();
    clearInterval(relogio); relogio = setInterval(marcarCapitulo, 700);
  }
  function fecharVideo() {
    if (playerPronto) player.pauseVideo();
    clearInterval(relogio);
    const fim = () => { painel.hidden = true; focoAntes?.focus?.(); };
    if (temGsap()) gsap.to('.video__painel', { yPercent: 100, duration: .3, ease: 'power2.in', onComplete: fim });
    else fim();
  }
  $('#abrir-video').addEventListener('click', () => abrirVideo(slides[atual].dataset.t ? +slides[atual].dataset.t : undefined));
  $$('[data-fechar]').forEach((b) => b.addEventListener('click', fecharVideo));
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-trecho]');
    if (!a) return;
    e.preventDefault();
    abrirVideo(+a.dataset.trecho);
  });

  // ---------- comemoração ----------
  let festejou = false;
  function festa() {
    if (festejou || reduzir) return; festejou = true;
    const c = $('#festa'), ctx = c.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const cores = ['#E8141A', '#FFFFFF', '#FAF6EE', '#203760'];
    const p = Array.from({ length: 90 }, () => ({ x: innerWidth / 2, y: innerHeight * .3, vx: (Math.random() - .5) * 13, vy: -Math.random() * 11 - 3, w: Math.random() * 10 + 6, g: Math.random() * 6, c: cores[(Math.random() * 4) | 0] }));
    const t0 = performance.now();
    (function q(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const k of p) { k.vy += .3; k.vx *= .99; k.x += k.vx; k.y += k.vy; k.g += .12; ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.g); ctx.fillStyle = k.c; ctx.fillRect(-k.w / 2, -2, k.w, 4); ctx.restore(); }
      if (t - t0 < 2800) requestAnimationFrame(q); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(t0);
  }

  // ---------- capa: cupom fiscal em 3D ----------
  const capa3d = (() => {
    let ligado = false, renderer, cena, cam, cupom, geo, base, alvoRot = { x: 0, y: 0 }, t = 0, loopId = 0;
    const palco = $('#palco');

    function desenharTextura() {
      const W = 512, H = 1180, c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.fillStyle = '#FFFDF8'; g.fillRect(0, 0, W, H - 24);
      // serrilhado
      g.beginPath(); g.moveTo(0, H - 24);
      for (let x = 0; x <= W; x += 32) { g.lineTo(x + 16, H); g.lineTo(x + 32, H - 24); }
      g.lineTo(W, H - 24); g.closePath(); g.fill();
      g.fillStyle = '#E8141A'; g.fillRect(0, 0, W, 18);
      // logo
      g.save(); g.translate(W / 2, 112);
      g.fillStyle = '#E8141A';
      g.beginPath(); g.moveTo(-90, -50); g.lineTo(110, -50); g.lineTo(90, 46); g.lineTo(-110, 46); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.font = '86px Anton'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.setTransform(g.getTransform().multiply(new DOMMatrix([1, 0, -0.18, 1, 0, 0])));
      g.fillText('FJU', 0, 2); g.restore();
      const linha = (y) => { g.strokeStyle = '#0D1C39'; g.setLineDash([10, 8]); g.lineWidth = 3; g.beginPath(); g.moveTo(36, y); g.lineTo(W - 36, y); g.stroke(); g.setLineDash([]); };
      g.fillStyle = '#0D1C39'; g.textAlign = 'center';
      g.font = '44px Anton'; g.fillText('CUPOM FISCAL', W / 2, 222);
      g.font = '600 22px Montserrat, sans-serif'; g.fillText('Nota Fiscal Paulista', W / 2, 258);
      linha(292);
      const item = (y, a, b, cor) => { g.textAlign = 'left'; g.fillStyle = '#4B5878'; g.font = '600 24px Montserrat, sans-serif'; g.fillText(a, 40, y); g.textAlign = 'right'; g.fillStyle = cor || '#0D1C39'; g.font = '30px Anton'; g.fillText(b, W - 40, y); };
      item(346, 'CPF na nota', 'SIM');
      item(398, 'Entidade', 'MÃO DUPLA');
      item(450, 'Doação', 'AUTOMÁTICA');
      item(502, 'Cadastro', '1 VEZ');
      linha(540);
      g.textAlign = 'left'; g.fillStyle = '#0D1C39'; g.font = '40px Anton'; g.fillText('VOCÊ PAGA', 40, 604);
      g.textAlign = 'right'; g.fillText('R$ 0,00', W - 40, 604);
      g.textAlign = 'left'; g.fillStyle = '#E8141A'; g.font = '40px Anton'; g.fillText('VIRA', 40, 664);
      g.textAlign = 'right'; g.fillText('AULA GRÁTIS', W - 40, 664);
      linha(704);
      g.textAlign = 'center'; g.fillStyle = '#0D1C39'; g.font = '600 22px Montserrat, sans-serif';
      g.fillText('Instituto Mão Dupla · Brás, SP', W / 2, 752);
      g.fillText('CNPJ 12.591.779/0001-46', W / 2, 786);
      // código de barras
      let x = 60; let s = 7;
      while (x < W - 60) { s = (s * 9301 + 49297) % 233280; const w = 2 + (s % 5); g.fillRect(x, 830, w, 120); x += w + 3 + (s % 4); }
      g.font = '600 20px Montserrat, sans-serif'; g.fillText('Sim, CPF na nota.', W / 2, 1000);
      g.font = '34px Anton'; g.fillStyle = '#E8141A'; g.fillText('OBRIGADO!', W / 2, 1060);
      return c;
    }

    function montar() {
      if (typeof THREE === 'undefined') return false;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch (_) { return false; }
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      palco.appendChild(renderer.domElement);
      cena = new THREE.Scene();
      cam = new THREE.PerspectiveCamera(32, 1, .1, 50);
      cam.position.set(0, 0, 7.2);
      cena.add(new THREE.AmbientLight(0xffffff, .75));
      const sol = new THREE.DirectionalLight(0xffffff, .65); sol.position.set(-3, 4, 5); cena.add(sol);
      const rim = new THREE.PointLight(0xE8141A, 1.2, 12); rim.position.set(3, -2, 2); cena.add(rim);

      const tex = new THREE.CanvasTexture(desenharTextura());
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      geo = new THREE.PlaneGeometry(1.7, 3.9, 1, 90);
      base = Float32Array.from(geo.attributes.position.array);
      const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .85, metalness: 0, transparent: true, alphaTest: .5 });
      cupom = new THREE.Mesh(geo, mat);
      cupom.rotation.z = -.14;
      cena.add(cupom);

      const ajustar = () => {
        const w = palco.clientWidth, h = palco.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false); cam.aspect = w / h;
        cam.position.z = w / h < .9 ? 7 : 7.6;
        cam.updateProjectionMatrix();
      };
      new ResizeObserver(ajustar).observe(palco); ajustar();

      palco.closest('.capa').addEventListener('pointermove', (e) => {
        const r = palco.getBoundingClientRect();
        alvoRot.y = ((e.clientX - r.left) / r.width - .5) * .7;
        alvoRot.x = ((e.clientY - r.top) / r.height - .5) * .35;
      }, { passive: true });

      palco.closest('.capa').classList.add('tem-3d');
      if (temGsap()) {
        cupom.position.y = -4.5;
        gsap.to(cupom.position, { y: 0, duration: 1.6, ease: 'power3.out', delay: .2 });
        gsap.from(cupom.rotation, { y: -1.2, duration: 1.8, ease: 'power3.out', delay: .2 });
      }
      return true;
    }

    function quadro() {
      loopId = requestAnimationFrame(quadro);
      t += .016;
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = base[i * 3 + 1];
        p.array[i * 3 + 2] = Math.sin(y * 1.3 + t * 1.1) * .12 + (y < -1.2 ? (y + 1.2) ** 2 * .35 : 0);
      }
      p.needsUpdate = true; geo.computeVertexNormals();
      cupom.rotation.y += (alvoRot.y + Math.sin(t * .5) * .25 - cupom.rotation.y) * .05;
      cupom.rotation.x += (alvoRot.x - cupom.rotation.x) * .05;
      cupom.position.x = Math.sin(t * .4) * .05;
      renderer.render(cena, cam);
    }

    return {
      ativo(sim) {
        if (reduzir) return;
        if (sim && !ligado) {
          if (!renderer) {
            const ok = () => { if (!montar()) { ligado = false; return; } if (atual === 0 && !document.hidden) quadro(); else ligado = false; };
            const fontes = document.fonts ? Promise.race([document.fonts.load('40px Anton'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}) : Promise.resolve();
            fontes.then(() => { if (typeof THREE !== 'undefined') ok(); else addEventListener('load', ok, { once: true }); });
            ligado = true; return;
          }
          ligado = true; quadro();
        } else if (!sim && ligado) {
          ligado = false; cancelAnimationFrame(loopId);
        }
      },
    };
  })();

  document.addEventListener('visibilitychange', () => capa3d.ativo(!document.hidden && atual === 0));

  // empurrãozinho mostrando que dá para arrastar
  if (!reduzir && maisLonge === 0) setTimeout(() => {
    if (atual !== 0 || !$('#video').hidden) return;
    pista.style.scrollSnapType = 'none'; pista.scrollTo({ left: 70 });
    setTimeout(() => { pista.scrollTo({ left: 0 }); setTimeout(() => (pista.style.scrollSnapType = ''), 500); }, 450);
  }, 4500);

  // aviso de sistema fora do ar (data informada na tela de login da NFP)
  const agora = Date.now();
  if (agora >= Date.parse('2026-12-14T23:00:00-03:00') && agora < Date.parse('2027-01-04T13:00:00-03:00')) $('#aviso-fora').hidden = false;

  pintar();
  animarEntrada(slides[0]);
})();
