(() => {
  const pista = document.getElementById('pista');
  const slides = [...pista.querySelectorAll('.slide')];
  const trilha = document.getElementById('trilha');
  const elAtual = document.getElementById('atual');
  const btnVoltar = document.getElementById('voltar');
  const btnAvancar = document.getElementById('avancar');
  const toast = document.getElementById('toast');
  const CHAVE = 'fju-nfp:v1';

  document.getElementById('total').textContent = slides.length;

  // ---- estado salvo (leve, por aparelho) ----
  let salvo = { feitos: [], checks: [], visto: 0 };
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) salvo = { ...salvo, ...JSON.parse(bruto) };
  } catch (_) { /* storage indisponível: segue sem lembrar */ }
  const feitos = new Set(salvo.feitos);
  const checks = new Set(salvo.checks);
  let maisLonge = salvo.visto || 0;

  const gravar = () => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ feitos: [...feitos], checks: [...checks], visto: maisLonge }));
    } catch (_) {}
  };

  // ---- trilha de progresso ----
  const itens = slides.map((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ir para: ${s.dataset.titulo}`);
    b.addEventListener('click', () => irPara(i));
    li.appendChild(b);
    trilha.appendChild(li);
    return li;
  });

  let atual = 0;

  let pintar = () => {
    elAtual.textContent = atual + 1;
    btnVoltar.disabled = atual === 0;
    const ultimo = atual === slides.length - 1;
    btnAvancar.disabled = ultimo;
    btnAvancar.textContent = atual === 0 ? 'Começar →' : 'Próximo →';
    itens.forEach((li, i) => {
      li.classList.toggle('atual', i === atual);
      li.classList.toggle('feito', feitos.has(i));
      li.classList.toggle('visto', i <= maisLonge);
      li.firstChild.setAttribute('aria-current', i === atual ? 'step' : 'false');
    });
    slides.forEach((s, i) => {
      s.classList.toggle('ativo', i === atual);
      s.inert = i !== atual;
    });
    if (ultimo) montarResumo();
  };

  function irPara(i) {
    const alvo = Math.max(0, Math.min(slides.length - 1, i));
    pista.scrollTo({ left: alvo * pista.clientWidth });
  }

  // ---- qual slide está na tela (um só listener, passivo) ----
  let rafPendente = false;
  pista.addEventListener('scroll', () => {
    if (rafPendente) return;
    rafPendente = true;
    requestAnimationFrame(() => {
      rafPendente = false;
      const i = Math.round(pista.scrollLeft / pista.clientWidth);
      if (i !== atual) {
        atual = i;
        if (i > maisLonge) { maisLonge = i; gravar(); }
        pintar();
      }
    });
  }, { passive: true });

  window.addEventListener('resize', () => {
    pista.style.scrollBehavior = 'auto';
    pista.scrollLeft = atual * pista.clientWidth;
    pista.style.scrollBehavior = '';
  }, { passive: true });

  btnVoltar.addEventListener('click', () => irPara(atual - 1));
  btnAvancar.addEventListener('click', () => irPara(atual + 1));

  document.addEventListener('keydown', (e) => {
    if (e.target.closest('input, textarea, summary')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); irPara(atual + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); irPara(atual - 1); }
  });

  document.addEventListener('click', (e) => {
    const ir = e.target.closest('[data-ir]');
    if (!ir) return;
    if (ir.dataset.ir === 'proximo') irPara(atual + 1);
    if (ir.dataset.ir === 'inicio') irPara(0);
    const alvo = slides.findIndex((sl) => sl.dataset.id === ir.dataset.ir);
    if (alvo >= 0) irPara(alvo);
  });

  // ---- botões "feito" ----
  slides.forEach((s, i) => {
    const b = s.querySelector('[data-feito]');
    if (!b) return;
    b.setAttribute('aria-pressed', feitos.has(i) ? 'true' : 'false');
    b.addEventListener('click', () => {
      feitos.add(i);
      b.setAttribute('aria-pressed', 'true');
      gravar();
      pintar();
      setTimeout(() => irPara(i + 1), 250);
    });
  });

  // ---- checklist de preparo ----
  document.querySelectorAll('[data-check]').forEach((cb) => {
    cb.checked = checks.has(cb.dataset.check);
    cb.addEventListener('change', () => {
      cb.checked ? checks.add(cb.dataset.check) : checks.delete(cb.dataset.check);
      gravar();
    });
  });

  // ---- copiar CNPJ ----
  const btnCopiar = document.getElementById('copiar');
  const CNPJ = document.getElementById('cnpj').textContent.trim();
  let toastTimer;
  const avisar = (msg) => {
    toast.textContent = msg;
    toast.classList.add('visivel');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visivel'), 2200);
  };
  btnCopiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(CNPJ);
    } catch (_) {
      const sel = window.getSelection();
      const r = document.createRange();
      r.selectNodeContents(document.getElementById('cnpj'));
      sel.removeAllRanges(); sel.addRange(r);
      try { document.execCommand('copy'); } catch (__) {}
    }
    btnCopiar.classList.add('copiado');
    btnCopiar.textContent = 'CNPJ copiado ✓';
    avisar('CNPJ copiado. Agora é só colar no campo.');
  });

  // ---- resumo + compartilhar ----
  const passos = slides.map((s, i) => (s.querySelector('[data-feito]') ? i : -1)).filter((i) => i >= 0);
  function montarResumo() {
    const n = passos.filter((i) => feitos.has(i)).length;
    document.getElementById('resumo').textContent =
      n === passos.length
        ? 'Você marcou todos os 5 passos. Sua doação está configurada.'
        : `Você marcou ${n} de ${passos.length} passos. Se pulou algum, toque na barra lá em cima para voltar nele.`;
  }
  const msg = `Descobri que dá pra doar os créditos da Nota Fiscal Paulista pro Instituto Mão Dupla, parceiro da FJU. Custo zero e é só uma vez. Olha o passo a passo: ${location.origin}${location.pathname}`;
  document.getElementById('compartilhar').href = `https://wa.me/?text=${encodeURIComponent(msg)}`;


  // ---- só uma dúvida aberta por vez ----
  document.querySelectorAll('.problema').forEach((d) => {
    d.addEventListener('toggle', () => {
      if (!d.open) return;
      document.querySelectorAll('.problema').forEach((o) => { if (o !== d) o.open = false; });
      setTimeout(() => d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
    });
  });

  // ---- vibração leve ao marcar "feito" ----
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-feito]') && navigator.vibrate) navigator.vibrate(15);
  });

  // ---- dica de arrastar: empurrãozinho na capa ----
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dica = document.querySelector('.nav-dica');
  if (!reduzir && maisLonge === 0) {
    setTimeout(() => {
      if (atual !== 0) return;
      pista.style.scrollSnapType = 'none';
      pista.scrollTo({ left: 70 });
      setTimeout(() => { pista.scrollTo({ left: 0 }); setTimeout(() => (pista.style.scrollSnapType = ''), 500); }, 450);
    }, 3500);
  }

  // ---- ouvir a tela (voz do aparelho) ----
  const btnOuvir = document.getElementById('ouvir');
  const fala = window.speechSynthesis;
  let vozPt = null;
  const acharVoz = () => { vozPt = (fala?.getVoices() || []).find((v) => v.lang && v.lang.toLowerCase().startsWith('pt')) || null; };
  if (!fala) btnOuvir.hidden = true;
  else { acharVoz(); fala.addEventListener?.('voiceschanged', acharVoz); }
  const textoDoSlide = (s) => {
    const partes = [];
    s.querySelectorAll('h1, h2, .cupom > p, .lista-razoes li, .checklist label, .caminho li, .cnpj__numero, .balao, .problema[open] .problema__corpo, .problema summary')
      .forEach((el) => {
        if (el.matches('.problema summary') && el.parentElement.open) return;
        let t = el.textContent.replace(/\s+/g, ' ').trim();
        if (el.classList.contains('cnpj__numero')) t = 'CNPJ: ' + t.replace(/\D/g, '').split('').join(' ');
        if (t) partes.push(t);
      });
    return partes.join('. ').replace(/[→↗✓↺▶×]/g, '');
  };
  const pararFala = () => { fala?.cancel(); btnOuvir.setAttribute('aria-pressed', 'false'); };
  btnOuvir.addEventListener('click', () => {
    if (btnOuvir.getAttribute('aria-pressed') === 'true') return pararFala();
    fala.cancel();
    const u = new SpeechSynthesisUtterance(textoDoSlide(slides[atual]));
    u.lang = 'pt-BR'; u.rate = 0.95; if (vozPt) u.voice = vozPt;
    u.onend = u.onerror = () => btnOuvir.setAttribute('aria-pressed', 'false');
    btnOuvir.setAttribute('aria-pressed', 'true');
    fala.speak(u);
  });

  // ---- comemoração no fim ----
  const canvas = document.getElementById('festa');
  let festejou = false;
  function festa() {
    if (festejou || reduzir) return;
    festejou = true;
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const cores = ['#FFD23F', '#1FA971', '#E5484D', '#FFFFFF', '#4C8DFF'];
    const pecas = Array.from({ length: 110 }, () => ({
      x: innerWidth / 2, y: innerHeight * 0.35,
      vx: (Math.random() - 0.5) * 12, vy: Math.random() * -11 - 3,
      r: Math.random() * 6 + 4, g: Math.random() * Math.PI, c: cores[(Math.random() * cores.length) | 0],
    }));
    const inicio = performance.now();
    (function quadro(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of pecas) {
        p.vy += 0.32; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.g += 0.15;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.g);
        ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore();
      }
      if (t - inicio < 2800) requestAnimationFrame(quadro);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(inicio);
  }

  const pintarBase = pintar;
  pintar = () => {
    pintarBase();
    pararFala();
    if (atual > 0) dica.classList.add('sumir');
    if (atual === slides.length - 1) festa();
  };

  pintar();
})();
